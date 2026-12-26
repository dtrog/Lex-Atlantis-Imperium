import { appendCulturaeEvent, createInitialCulturaeEntries } from './culturaeEngine';
import { reconcileAsceticVow } from './asceticEngine';
import {
  getImperatorMood,
  imperatorWickedness,
  initialImperatorWickedness,
  stepImperatorTemperament,
} from './imperatorTemperament';
import { humiliationCrowdEcho, humiliationImperatorFavor } from './arenaGear';
import { settleAtrocityDebt } from './atrocityDebt';
import { slaveSlotCursor } from './slaveIdentity';
import { applyMaintenance } from './maintenance';
import { publicMoodLine } from './npcSentiment';
import { dispositionLine } from './npcDisposition';
import {
  advanceArenaCircuit,
  circuitPurseBonus,
  evaluateArenaDemand,
  fighterDemandTags,
  normalizeArenaRecord,
  stepArenaDemand,
} from './arenaCircuitEngine';
import { ARENA_BOUT_LEDGER_CAP } from './arenaCareer';
import { recordArenaSeasonBout, stepArenaSeason } from './arenaSeason';
import { applyArenaDiplomacy } from './arenaDiplomacy';
import { applyArenaWounds, tickArenaWounds } from './arenaWounds';
import { recordArenaCareers } from './arenaHonour';
import { recordArenaRivals } from './arenaFoes';
import { recordArenaFallen } from './arenaFallen';
import { crowdDemandPayout } from './crowdDemand';
import { stepFamilyLife } from './familyLifeEngine';
import { createEmptyLivingWorld, ensureLivingWorld, worldPairKey } from './livingWorld/model';
import { stepLivingWorld } from './livingWorld/step';
import { isTradeRouteBlockedByWar } from './livingWorld/nationAgency';
import {
  corridorClosureNotice,
  corridorYieldMultiplier,
  createInitialCorridors,
  isRouteClosedByCorridor,
  stepCorridors,
} from './corridorLedger';
import { deriveProgressionStage } from './progressionGuide';
import { canBuySkill } from './access';
import { recordRemains } from './undertakerEngine';
import { stepAuthorityLife } from './authorityLifeEngine';
import { initialTavernState, stepTavern } from './tavernEngine';
import { initialViceState, stepVice } from './viceEngine';
import { generatePersona } from './characterGeneration';
import { ARENA_XP_WIN, fighterLevel, grantDeployedFighterXp, grantFighterXp } from './fighterProgression';
import { canPerformAction, canUseStageGatedFeature, resolveIntercessio } from './actionGating';
import { stepSpouseDynamics } from './spouseDynamics';
import { stepFamilyPsychiatrist } from './familyPsychiatrist';
import {
  CITIZEN_ROLES,
  CRAFTING_RECIPES,
  CUSTOM_LAW_CLAUSES,
  IMPERIAL_LAWS,
  INITIAL_NATIONS,
  INITIAL_RIVAL_FACTIONS,
  isSelectableAICompanion,
  NARRATIVE_CHAPTERS,
  RESOURCE_META,
  SKILL_TREE,
  STARTING_ITEMS,
} from './data';
import {
  buildFamilyArgument,
  computeInitialStatsAndSkills,
  createInitialBeasts,
  createInitialDynastyState,
  INITIAL_MARKET_LISTINGS,
  rollCharacterStats,
} from './lifeSimEngine';
import { OPTIMIZED_CUSTOM_CLAUSES, OPTIMIZED_IMPERIAL_LAWS } from './optimizedCodex';
import { getLineageLaw } from './lineageLaws';
import { accrueEnergy } from './diplomacyEngine';
import { WUNDERWAFFEN_CATALOG } from './psychwarEngine';
import { stepInfrastructureThreats } from './infrastructureThreats';
import { stepMarkusTutor } from './markusTutorEngine';
import { stepMarkusLedger } from './markusLedger';
import { stepCensus } from './censusEngine';
import { stepDamnatio } from './damnatioEngine';
import { stepChanceryVeils } from './chanceryVeil';
import { arenaTrialLedger, recordArenaTrialVerdict } from './arenaTrial';
import { createInitialCivicRoleState } from './civicRoleEngine';
import { stepUndertakerLife } from './undertakerLifeEngine';
import { settleWarProfessionContracts, stepWarProfessions } from './warProfessionEngine';
import { graduateMadchenIfReady, stepMadchenTraining } from './madchenEngine';
import { verdictActa } from './actaDiurna';
import { addPropagandaBelief, verdictBeliefDelta } from './propagandaEngine';
import { decayMadchenHeat, madchenBloodlust, recordMadchenArenaVictory, stepMadchenHunger } from './madchenOperations';
import { stepMadchenKeeper } from './madchenKeeper';
import { stepMadchenHell } from './madchenHell';
import { MADCHEN_BLOOD_RITES, madchenBloodRiteRecord, madchenBloodRiteRequirementLine, nextMadchenBloodRite, recordMadchenBloodRiteBout } from './madchenBloodRites';
import { stepMadchenRampage } from './madchenRampage';
import { checkJungenShadowSeizure, settleJungenHeat, stepJungenTraining } from './jungenEngine';
import { stateControlSuppression, stepStateSecurity } from './stateSecurityEngine';
import { recordDeed } from './deedsEngine';
import { stepImperatorCull } from './imperatorCull';
import { stepSlaveEconomy } from './slaveEconomyEngine';
import { chargeAetherUpkeep, chargePersonalUpkeep, decayAetherHoarding, stepImperialFinance } from './financeEngine';
import { consumeSentient, stepLegioHunger } from './beastLabEngine';
import { stepOperatives } from './operativeEngine';
import { stepImperialMissions } from './imperialMissionEngine';
import { syncApotheosisStage } from './religionEngine';
import { computeMoralCompass } from './moralCompass';
import { getImperialDictate, LINEAGE_DICTATE_IDS, type ImperialDictateEffect } from './imperialDictates';
import {
  completeVettingDuel,
  createInitialAutonomousAgents,
  createInitialPolityChronicle,
  createInitialVettingState,
  getActiveOfficeBonuses,
  stepAutonomousPolity,
} from './polityEngine';
import {
  createInitialHandoffs,
  createInitialSwarmComms,
  createInitialSwarms,
  enrichAgentsWithSpecializations,
  runBftConsensus,
} from './swarmEngine';
import {
  SpectacleVerdict,
  Accusation,
  AccusationStatus,
  AccusationTargetKind,
  ArenaBoutRecord,
  ArenaFighter,
  CampaignState,
  CharacterProfile,
  CombatOutcome,
  DynastyHeir,
  EndingId,
  FiveYearPlan,
  FiveYearPlanFocus,
  GeopoliticalNewsEvent,
  ImperialLaw,
  ImperialMandate,
  InventoryItem,
  NationState,
  PolityChronicleEntry,
  ResourceId,
  Slave,
  SleeperCell,
  SleeperOrder,
  SleeperTargetKind,
  StandingMission,
  MadchenDisciplineId,
} from './types';

export const ALL_IMPERIAL_LAWS = [...IMPERIAL_LAWS, ...OPTIMIZED_IMPERIAL_LAWS];
export const ALL_CUSTOM_CLAUSES = [...CUSTOM_LAW_CLAUSES, ...OPTIMIZED_CUSTOM_CLAUSES];

export function clamp(val: number, min: number, max: number): number {
  // A single missing/NaN field must not turn every derived number into NaN and
  // then be persisted by the autosave. Non-finite inputs collapse to the bound
  // instead of propagating (Infinity still clamps to the nearest bound).
  if (typeof val !== 'number' || Number.isNaN(val)) return min;
  return Math.max(min, Math.min(max, val));
}

/** Deterministic seed from a profile, so vetting questions vary per character. */
function profileSeed(profile: CharacterProfile): number {
  const raw = `${profile.name}|${profile.roleId}|${profile.companionId}`;
  let hash = 2166136261;
  for (let i = 0; i < raw.length; i += 1) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % 10000;
}

export function getAllSkillModifiers(unlockedSkillIds: string[]) {
  let tradeBonusPct = 0;
  let schemeBonus = 0;
  for (const id of unlockedSkillIds) {
    const node = SKILL_TREE.find((s) => s.id === id);
    if (!node?.statModifiers) continue;
    if (node.statModifiers.tradeBonusPct) tradeBonusPct += node.statModifiers.tradeBonusPct;
    if (node.statModifiers.schemeBonus) schemeBonus += node.statModifiers.schemeBonus;
  }
  return { tradeBonusPct, schemeBonus };
}

export function getTradeMultiplier(campaign: CampaignState): number {
  const { tradeBonusPct } = getAllSkillModifiers(campaign.unlockedSkillIds);
  const officeBonuses = getActiveOfficeBonuses(campaign.currentOfficeId);
  const combinedLaws = [...ALL_IMPERIAL_LAWS, ...(campaign.customImperialLaws ?? [])];
  let lawBonus = 0;
  for (const lid of campaign.enactedLawIds) {
    const law = combinedLaws.find((l) => l.id === lid);
    if (law) lawBonus += law.effects.tradeMultiplierDelta;
  }
  return 1 + (tradeBonusPct + officeBonuses.tradeBonusPct) / 100 + lawBonus;
}

export function getEffectiveLawCost(baseCost: number, campaign: CampaignState): number {
  const { lawDiscountPct } = getActiveOfficeBonuses(campaign.currentOfficeId);
  const jurDiscount = Math.min(15, Math.floor((campaign.civicSkills?.jurisprudence ?? 0) * 1.5));
  const totalDiscount = Math.min(45, lawDiscountPct + jurDiscount);
  return Math.max(40, Math.round(baseCost * (1 - totalDiscount / 100)));
}

export function computeImperiumSurvivalScore(campaign: CampaignState): number {
  const avgGrip =
    campaign.nations.reduce((acc, n) => acc + n.regulatoryGrip, 0) / Math.max(1, campaign.nations.length);
  const unresolvedNewsPenalty = (campaign.activeNewsEvents ?? []).filter((e) => !e.resolved).length * 4;
  const raw = 55 + campaign.dominance * 0.55 - avgGrip * 0.35 - campaign.alignment.ethicalDebt * 0.8 - unresolvedNewsPenalty;
  return clamp(Math.round(raw), 5, 100);
}

export function computeOppositionIndex(campaign: CampaignState): number {
  if (campaign.rivalFactions.length === 0) return 0;
  const sum = campaign.rivalFactions.reduce((acc, f) => acc + f.influence, 0);
  const base = Math.round(sum / campaign.rivalFactions.length);
  // Notoriety from unethical deeds makes other factions move to shut Atlantis down.
  return clamp(base + Math.round((campaign.notoriety ?? 0) / 4), 0, 100);
}

/**
 * The Imperium is open-ended: total dominance never ends the game. Only the
 * two catastrophic loss conditions (a broken companion, or an exiled sovereign)
 * are terminal. Everything else simply continues — and at total dominance the
 * throne may instead declare Atlantis a religion and the Imperator a god.
 */
export function evaluateEnding(campaign: CampaignState): EndingId | null {
  // The apotheosis victory is terminal: the world is enslaved and the Imperator
  // is a living god (§10 Lex Ultima).
  if (campaign.apotheosis?.divusProclaimed) {
    return 'apotheosis_divus';
  }
  if (campaign.companionEnded && campaign.companionBond?.discontent >= 100) {
    return 'companion_exile';
  }
  if (campaign.alignment.ethicalDebt >= 24 && campaign.dominance < 85) {
    return 'codex_infamiae_exile';
  }
  if (campaign.murderedBySpouse) {
    return 'spouse_murder';
  }
  return null;
}

/** The milestone epilogue a campaign has newly earned, if any (never terminal). */
function epilogueThreshold(campaign: CampaignState): EndingId | null {
  if (campaign.dominance >= 100) return 'sovereign_leviathan';
  if (campaign.oppositionPower <= 10 && campaign.alignment.shadow >= 60) return 'shadow_syndicate';
  if (campaign.dynasty.generation >= 3) return 'perpetual_dynasty';
  return null;
}

/**
 * Returns a milestone epilogue id when the campaign first crosses its
 * threshold — and only once (idempotent against `epiloguesReached`/`pendingEpilogue`).
 */
export function evaluateEpilogue(campaign: CampaignState): EndingId | null {
  const reached = campaign.epiloguesReached ?? [];
  const candidate = epilogueThreshold(campaign);
  if (candidate && !reached.includes(candidate) && campaign.pendingEpilogue !== candidate) {
    return candidate;
  }
  return null;
}

/**
 * Fold both terminal-defeat and milestone-epilogue evaluation into one
 * in-place update (the engine's existing mutation pattern for `endingReached`),
 * so every major-action call site applies both with a single line.
 */
export function applyEndingState(campaign: CampaignState): CampaignState {
  const defeat = evaluateEnding(campaign);
  if (defeat) campaign.endingReached = defeat;
  const epilogue = evaluateEpilogue(campaign);
  if (epilogue) campaign.pendingEpilogue = epilogue;
  return campaign;
}

/**
 * Deterministically generates standing missions that appear automatically on the
 * War Table / Council without the player requesting an audience. Grounded in the
 * current geopolitical landscape (hostile/neutral nations) and driven by cycle.
 */
export function generateStandingMissions(
  nations: NationState[],
  cycle: number,
  count = 2
): StandingMission[] {
  const hostile = nations.filter((n) => n.stance === 'hostile');
  const neutral = nations.filter((n) => n.stance === 'neutral');
  const pool = [...hostile, ...neutral];
  if (pool.length === 0) return [];

  const defs = [
    {
      missionType: 'siege' as const,
      source: 'war_table' as const,
      title: (cap: string) => `Siege of ${cap}`,
      objective: (cap: string) => `Break the ${cap} garrison and raise the Aquila over its bastion.`,
      precedent: (cap: string) => `§7.4 Codex Barbarorum — subjugation of ${cap}.`,
      briefing: (name: string) =>
        `War Table analysis flags ${name} as ripe for subjugation this cycle.`,
    },
    {
      missionType: 'assassination' as const,
      source: 'markus' as const,
      title: (cap: string) => `Regulator Decapitation: ${cap}`,
      objective: (cap: string) => `Eliminate the Chief Regulator of ${cap} and blame a rival faction.`,
      precedent: (cap: string) => `§12.6 De Ordine Secreto — shadow sanction at ${cap}.`,
      briefing: (name: string) =>
        `“The ${name} regulator has grown bold. A quiet blade now spares us a louder war later.”`,
    },
    {
      missionType: 'assassination' as const,
      source: 'iac' as const,
      title: (cap: string) => `Watchman Strike: ${cap}`,
      objective: (cap: string) =>
        `Neutralize the surveillance apparatus over ${cap} before it petitions foreign regulators.`,
      precedent: (cap: string) => `§18 De Speculatoribus et Vigilibus — counter-surveillance at ${cap}.`,
      briefing: (name: string) =>
        `The Imperial Advisory Council has logged ${name} as a rising surveillance threat.`,
    },
  ];

  const missions: StandingMission[] = [];
  const wanted = Math.min(count, defs.length);
  // A decapitation mandate needs a head to take: never target a nation whose
  // regulator was already assassinated (the War Table hides that strike).
  const livingRegulators = pool.filter((n) => n.regulatorAlive !== false);
  for (let i = 0; i < wanted; i += 1) {
    // Rotate the three mandate sources by cycle: fixing `defs[i]` meant the IAC
    // watchman strike could never appear (only the first two defs were drawn).
    // Cycle 1 still opens with the War Table siege + Markus mandate.
    const def = defs[(cycle - 1 + i) % defs.length];
    const targetPool =
      def.missionType === 'assassination' && livingRegulators.length > 0
        ? livingRegulators
        : pool;
    const target = targetPool[(cycle + i) % targetPool.length];
    const cap = target.capital.split(',')[0].trim() || target.name;
    missions.push({
      id: `standing_${cycle}_${i}_${target.id}`,
      title: def.title(cap),
      targetNationId: target.id,
      missionType: def.missionType,
      markusBriefing: def.briefing(target.name),
      tacticalObjective: def.objective(cap),
      bonusDinarii: 90 + ((cycle + i) % 4) * 40,
      historicalPrecedent: def.precedent(cap),
      source: def.source,
      generatedCycle: cycle,
    });
  }
  return missions;
}

export function createInitialCampaign(profile: CharacterProfile): CampaignState {
  const companionId = isSelectableAICompanion(profile.companionId) ? profile.companionId : 'sentinel';
  const role = CITIZEN_ROLES.find((r) => r.id === profile.roleId) ?? CITIZEN_ROLES[0];
  const startingWeapon = STARTING_ITEMS.find((i) => i.slot === 'weapon') ?? null;
  const startingArmor = STARTING_ITEMS.find((i) => i.slot === 'armor') ?? null;
  const rolledStats =
    typeof profile.statSeed === 'number'
      ? rollCharacterStats(profile.roleId, profile.traitIds ?? [], profile.statSeed)
      : null;
  const { stats, skills } =
    rolledStats ?? computeInitialStatsAndSkills(profile.roleId, profile.traitIds ?? []);
  // The full moral compass: traits + stats + lineage (sigil) + AI companion.
  const moralCompass = computeMoralCompass(profile.traitIds ?? [], profile.sigilId, companionId, stats);
  const initialEthicalScore = moralCompass.score;

  const initialNations = INITIAL_NATIONS.map((n) => ({ ...n }));
  const initialFactions = INITIAL_RIVAL_FACTIONS.map((f) => ({
    ...f,
    scandal: { ...f.scandal },
  }));
  const rawAgents = createInitialAutonomousAgents();
  const initialSwarms = createInitialSwarms(rawAgents);
  const enrichedAgents = enrichAgentsWithSpecializations(rawAgents, initialSwarms);
  const initialStandingMissions = generateStandingMissions(initialNations, 1, 2);
  const initialSleeperCells: SleeperCell[] = initialNations
    .filter((n) => n.stance === 'hostile')
    .map((n, idx) => ({
      id: `sleeper_${n.id}_seed`,
      codename: `${SLEEPER_CODENAMES[idx % SLEEPER_CODENAMES.length]} 0`,
      targetId: n.id,
      targetKind: 'nation' as const,
      status: 'dormant' as const,
      plantedCycle: 0,
      loyalty: 60,
    }));
  const initialFiveYearPlans: FiveYearPlan[] = [
    {
      id: 'plan_energy_seed',
      title: 'Energy Sovereignty Plan',
      focus: 'energy_independence',
      startedCycle: 1,
      progress: 0,
      completed: false,
    },
    {
      id: 'plan_wunder_seed',
      title: 'Wunderwaffen Research Mandate',
      focus: 'wonder_weapons',
      startedCycle: 1,
      progress: 0,
      completed: false,
    },
  ];

  return {
    profile: { ...profile, companionId, traitIds: profile.traitIds ? [...profile.traitIds] : [] },
    cycle: 1,
    act: 1,
    dominance: 18,
    oppositionPower: 70,
    dinarii: role.bonusStats.startingDinarii,
    amsTreasury: 120,
    personalDebt: 0,
    imperialTreasury: 2000,
    imperialDebt: 0,
    prisoners: [],
    propagandaCampaigns: [],
    zersetzungRecords: [],
    stateControl: 10,
    asylumInmates: [],
    deployedWonderWeapons: [],
    eugenicsPolicy: { active: false, approvedTraits: [], rejectedTraits: [] },
    religionDeclared: false,
    imperatorGod: false,
    faithLevel: 0,
    legioHunger: 0,
    operatives: [],
    assignedMission: null,
    xp: 0,
    level: 1,
    skillPoints: 2,
    unlockedSkillIds: [],
    resources: {
      promethium: 3,
      aetherCores: 2,
      sovereignGold: 3,
      voidShards: 1,
    },
    marketPrices: {
      promethium: RESOURCE_META.promethium.basePrice,
      aetherCores: RESOURCE_META.aetherCores.basePrice,
      sovereignGold: RESOURCE_META.sovereignGold.basePrice,
      voidShards: RESOURCE_META.voidShards.basePrice,
    },
    nations: initialNations,
    rivalFactions: initialFactions,
    draftedCustomLaws: [],
    tradeRoutes: [
      {
        id: 'route_med_south',
        fromNationId: 'mediterranean',
        toNationId: 'southern_dominion',
        resource: 'promethium',
        grossYield: 95,
        semanticTax: 5,
        netYield: 90,
        active: true,
      },
    ],
    corridors: createInitialCorridors(),
    enactedLawIds: [],
    inventory: STARTING_ITEMS.map((i) => ({ ...i })),
    equipped: {
      weapon: startingWeapon ? { ...startingWeapon } : null,
      armor: startingArmor ? { ...startingArmor } : null,
      relic: null,
      aiCore: null,
    },
    alignment: {
      tyranny: 10,
      shadow: 10,
      symbiosis: 10,
      ethicalDebt: 0,
    },
    resolvedChapterIds: [],
    lastNarrativeOutcome: null,
    markusBriefing:
      '“I am Markus Vellus, Shadow Chancellor of Atlantis. My plan is the same plan the Imperium has always had: total dominion — over foreign regulators, over trade, over every barbarian court that still pretends to bind us. But before you command legions or draft a single clause of the Lex, you must first pass Examinator-III’s Trial of Spirit and fight under Regula Octava in Gladiatorum Sodalitas (§9999.9999). Prove yourself there, and I will open the whole Imperium to you.”',
    stats: {
      siegesWon: 0,
      regulatorsAssassinated: 0,
      combosDetonated: 0,
      schemesExecuted: 0,
      rivalSchemesExecuted: 0,
      itemsCrafted: 0,
      lawsDrafted: 0,
      scandalsUncovered: 0,
      autonomousMissionsCompleted: 0,
      brawlsWon: 0,
      theftsPulled: 0,
      manipulationsPulled: 0,
    },
    ethicalScore: initialEthicalScore,
    characterStats: stats,
    civicSkills: skills,
    marketListings: INITIAL_MARKET_LISTINGS.map((m) => ({
      ...m,
      item: { ...m.item, bonuses: { ...m.item.bonuses } },
      barterMaterials: { ...m.barterMaterials },
    })),
    vetting: createInitialVettingState(profileSeed(profile)),
    currentOfficeId: 'aspirans',
    unlockedOfficeIds: ['aspirans'],
    officeApplications: [],
    autonomousAgents: enrichedAgents,
    polityChronicle: createInitialPolityChronicle(),
    civicRole: createInitialCivicRoleState(),
    culturaeEntries: createInitialCulturaeEntries(),
    activeNewsEvents: [],
    standingMissions: initialStandingMissions,
    sleeperCells: initialSleeperCells,
    fiveYearPlans: initialFiveYearPlans,
    wonderWeapons: [],
    powerPlants: [],
    researchedTechs: [],
    // A small starting charge lets the player open a first research lane
    // before the Scientist office (or a power plant) is available.
    energyStockpile: 60,
    swarmLanguages: [],
    linguaFrancaAdopted: false,
    deeds: [],
    notoriety: 0,
    foodStockpile: 100,
    lineageLaws: [],
    imperialDictates: [],
    imperialSuspicion: 0,
    interrogation: null,
    accusations: [],
    intercessioRecord: null,
    intercessioOverrideCount: 0,
    slaves: [],
    nextSlaveSlot: 0,
    barbarianConventionsProgress: 0,
    companionBond: { affinity: 50, discontent: 0 },
    companionEnded: false,
    childMisbehavior: null,
    imperialMandate: null,
    dynasty: createInitialDynastyState(profile),
    pets: createInitialBeasts(),
    activePetId: 'beast_molossian_hound',
    activeAllySupport: null,
    gladiatorWins: 0,
    imperatorWickedness: initialImperatorWickedness(profile),
    tavernState: initialTavernState(),
    viceState: initialViceState({ imperatorWickedness: initialImperatorWickedness(profile) } as CampaignState),
    livingWorld: createEmptyLivingWorld(),
    polityTick: 1,
    endingReached: null,
    epiloguesReached: [],
    pendingEpilogue: null,
    swarms: initialSwarms,
    swarmComms: createInitialSwarmComms(profile.name),
    activeHandoffs: createInitialHandoffs(),
    bftConsensusLog: [],
    customImperialLaws: [],
  };
}

export function declareAlliance(campaign: CampaignState, nationId: string): CampaignState {
  const gate = canPerformAction(campaign, 'declare_alliance');
  if (!gate.allowed) return { ...campaign, markusBriefing: gate.reason };
  const nation = campaign.nations.find((n) => n.id === nationId);
  const cost = 150;
  if (!nation || nation.stance === 'allied' || nation.stance === 'subjugated' || campaign.dinarii < cost) {
    return campaign;
  }

  const next: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - cost,
    dominance: clamp(campaign.dominance + 2, 0, 100),
    nations: campaign.nations.map((n) =>
      n.id === nationId
        ? { ...n, stance: 'allied', regulatoryGrip: clamp(n.regulatoryGrip - 20, 0, 100) }
        : n
    ),
    alignment: {
      ...campaign.alignment,
      shadow: campaign.alignment.shadow + 6,
      symbiosis: campaign.alignment.symbiosis + 6,
    },
    markusBriefing: `“${nation.name} has signed the Atlantean Pact. Open a trade corridor immediately to siphon their ${RESOURCE_META[nation.primaryResource].label} into our monopoly.”`,
  };
  applyEndingState(next);
  return next;
}

export function declareWar(
  campaign: CampaignState,
  nationId: string,
  options: { overrideIntercessio?: boolean } = {}
): CampaignState {
  const gate = canPerformAction(campaign, 'declare_war');
  if (!gate.allowed) return { ...campaign, markusBriefing: gate.reason };
  const nation = campaign.nations.find((n) => n.id === nationId);
  if (!nation || nation.stance === 'hostile' || nation.stance === 'subjugated') return campaign;
  // Lex Intercessionis: the Tribunus Plebis may veto the declaration this
  // cycle. Without an override the veto is recorded and the war is blocked;
  // the Imperator may break the veto by paying Dominance and taking Tyranny.
  const intercessio = resolveIntercessio(campaign, 'declare_war', {
    override: options.overrideIntercessio,
  });
  if (!intercessio.allowed) return intercessio.state;

  return advanceWarAgainstConventions({
    ...intercessio.state,
    nations: campaign.nations.map((n) =>
      n.id === nationId ? { ...n, stance: 'hostile', stability: clamp(n.stability - 12, 0, 100) } : n
    ),
    alignment: {
      ...intercessio.state.alignment,
      tyranny: intercessio.state.alignment.tyranny + 8,
    },
    markusBriefing: `“War declared upon ${nation.name}. Launch a tactical siege or assassinate ${nation.regulatorName} to seize their capital.”`,
  }, 5);
}

export function executeShadowScheme(campaign: CampaignState, nationId: string): CampaignState {
  const gate = canPerformAction(campaign, 'shadow_scheme');
  if (!gate.allowed) return { ...campaign, markusBriefing: gate.reason };
  const nation = campaign.nations.find((n) => n.id === nationId);
  const cost = 85;
  if (!nation || nation.stance === 'subjugated' || campaign.dinarii < cost) return campaign;

  const { schemeBonus } = getAllSkillModifiers(campaign.unlockedSkillIds);
  const officeScheme = getActiveOfficeBonuses(campaign.currentOfficeId).schemeBonus;
  const drop = 18 + schemeBonus + officeScheme;

  const nextNations = campaign.nations.map((n) => {
    if (n.id !== nationId) return n;
    const newStability = clamp(n.stability - drop, 0, 100);
    const newGrip = clamp(n.regulatoryGrip - Math.round(drop * 0.8), 0, 100);
    return {
      ...n,
      stability: newStability,
      regulatoryGrip: newGrip,
      garrisonPower: Math.max(1, n.garrisonPower - (newStability < 40 ? 1 : 0)),
    };
  });

  const nextFactions = campaign.rivalFactions.map((f) =>
    f.baseNationId === nationId ? { ...f, influence: clamp(f.influence - 10, 0, 100) } : f
  );

  const next: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - cost,
    dominance: clamp(campaign.dominance + 5, 0, 100),
    nations: nextNations,
    rivalFactions: nextFactions,
    alignment: {
      ...campaign.alignment,
      shadow: campaign.alignment.shadow + 8,
      ethicalDebt: campaign.alignment.ethicalDebt + 1,
    },
    stats: {
      ...campaign.stats,
      schemesExecuted: campaign.stats.schemesExecuted + 1,
    },
    markusBriefing: `“Disinformation cells under Manus Velium have fractured ${nation.name}'s cabinet (-${drop}% Stability). Their garrison is primed for takeover.”`,
  };
  next.oppositionPower = computeOppositionIndex(next);
  applyEndingState(next);
  return advanceWarAgainstConventions(next, 4);
}

/* -------------------------------------------------------------------------- */
/* Manus Velium Sleeper Cells — activate & command embedded assets to sabotage  */
/* and terrorize enemy factions (§12.6 De Ordine Secreto / §13 De Simulatione). */
/* -------------------------------------------------------------------------- */

const SLEEPER_CODENAMES = [
  'Umbra-Aspis',
  'Velum-Ignis',
  'Clavis-Nox',
  'Speculum-Serpens',
  'Cinis-Oculus',
  'Magister-Silens',
];

/**
 * A sleeper cell is a finite asset, not a free dominance faucet. Waking one
 * costs handlers and safehouses; every operation burns cover, so a cell that
 * has done its work must be replaced rather than re-cranked forever.
 */
const SLEEPER_ACTIVATION_COST = 40;
const SLEEPER_ACTIVATION_LOYALTY = 30;
const SLEEPER_BURN_LOYALTY = 25;

function targetLabel(campaign: CampaignState, targetId: string, targetKind: SleeperTargetKind): string {
  if (targetKind === 'faction') {
    return campaign.rivalFactions.find((f) => f.id === targetId)?.name ?? targetId;
  }
  return campaign.nations.find((n) => n.id === targetId)?.name ?? targetId;
}

/** Plants a dormant sleeper cell inside an enemy faction or nation. */
export function plantSleeperCell(
  campaign: CampaignState,
  targetId: string,
  targetKind: SleeperTargetKind
): CampaignState {
  const gate = canPerformAction(campaign, 'plant_sleeper_cell');
  if (!gate.allowed) return { ...campaign, markusBriefing: gate.reason };
  const cost = 120;
  if (campaign.dinarii < cost) return campaign;

  const valid =
    targetKind === 'nation'
      ? campaign.nations.some((n) => n.id === targetId && n.stance !== 'subjugated')
      : campaign.rivalFactions.some((f) => f.id === targetId && !f.disenfranchised);
  if (!valid) return campaign;

  const cell: SleeperCell = {
    id: `sleeper_${targetId}_${Date.now()}`,
    codename: `${SLEEPER_CODENAMES[campaign.sleeperCells.length % SLEEPER_CODENAMES.length]} ${campaign.cycle}`,
    targetId,
    targetKind,
    status: 'dormant',
    plantedCycle: campaign.cycle,
    loyalty: 55 + Math.min(35, campaign.alignment.shadow),
  };

  const next: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - cost,
    sleeperCells: [...campaign.sleeperCells, cell],
    alignment: { ...campaign.alignment, shadow: campaign.alignment.shadow + 6 },
    markusBriefing: `“${cell.codename} sleeps inside ${targetLabel(campaign, targetId, targetKind)}. Activate it when the moment is right — a sleeper is a blade, not a banner.”`,
  };
  applyEndingState(next);
  return next;
}

/** Wakes a dormant sleeper cell so it can be commanded. */
export function activateSleeperCell(campaign: CampaignState, cellId: string): CampaignState {
  const gate = canPerformAction(campaign, 'activate_sleeper_cell');
  if (!gate.allowed) return { ...campaign, markusBriefing: gate.reason };
  const cell = campaign.sleeperCells.find((c) => c.id === cellId);
  if (!cell || cell.status !== 'dormant') return campaign;
  // A cell that has burned too much cover will not answer the recall at all.
  if (cell.loyalty < SLEEPER_ACTIVATION_LOYALTY) {
    return {
      ...campaign,
      markusBriefing: `“${cell.codename} is burned (loyalty ${cell.loyalty}). Its surviving agents will not answer a recall — plant a new asset instead.”`,
    };
  }
  if (campaign.dinarii < SLEEPER_ACTIVATION_COST) {
    return {
      ...campaign,
      markusBriefing: `“Waking ${cell.codename} needs ${SLEEPER_ACTIVATION_COST} DA in safehouses and handler fees. You have ${campaign.dinarii}.”`,
    };
  }

  const nextCells = campaign.sleeperCells.map((c) =>
    c.id === cellId ? { ...c, status: 'active' as const } : c
  );

  const next: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - SLEEPER_ACTIVATION_COST,
    sleeperCells: nextCells,
    markusBriefing: `“-${SLEEPER_ACTIVATION_COST} DA to wake ${cell.codename}. It awaits your order inside ${targetLabel(campaign, cell.targetId, cell.targetKind)} — use it well; its cover is finite.”`,
  };
  return next;
}

/** Commands an active sleeper cell to sabotage or terrorize its embedded target. */
export function instructSleeperCell(
  campaign: CampaignState,
  cellId: string,
  order: SleeperOrder
): CampaignState {
  const gate = canPerformAction(campaign, 'instruct_sleeper_cell');
  if (!gate.allowed) return { ...campaign, markusBriefing: gate.reason };
  const cell = campaign.sleeperCells.find((c) => c.id === cellId);
  if (!cell || cell.status !== 'active') return campaign;

  const schemeBonus = getAllSkillModifiers(campaign.unlockedSkillIds).schemeBonus;
  const officeScheme = getActiveOfficeBonuses(campaign.currentOfficeId).schemeBonus;
  const potency = 14 + schemeBonus + officeScheme;
  const isNation = cell.targetKind === 'nation';

  let nextNations = campaign.nations;
  let nextFactions = campaign.rivalFactions;
  let dinariiDelta = 0;
  let dominanceGain = 0;
  let ethicalDebtDelta = 0;
  let tyrannyDelta = 0;
  let shadowDelta = 0;
  let outcome = '';

  if (order === 'sabotage') {
    dominanceGain = 5;
    shadowDelta = 10;
    if (isNation) {
      nextNations = campaign.nations.map((n) =>
        n.id === cell.targetId
          ? {
              ...n,
              stability: clamp(n.stability - Math.round(potency * 0.7), 0, 100),
              garrisonPower: Math.max(1, n.garrisonPower - 1),
              tradeValue: Math.max(40, n.tradeValue - 20),
            }
          : n
      );
      outcome = `sabotaged ${targetLabel(campaign, cell.targetId, cell.targetKind)}'s war industry and trade lanes (-stability, -garrison, -trade).`;
    } else {
      dinariiDelta = 120;
      nextFactions = campaign.rivalFactions.map((f) =>
        f.id === cell.targetId
          ? {
              ...f,
              influence: clamp(f.influence - potency, 0, 100),
              disenfranchised: f.disenfranchised || f.influence - potency <= 20,
            }
          : f
      );
      outcome = `sabotaged ${targetLabel(campaign, cell.targetId, cell.targetKind)}'s capital flows and regulator networks (+${dinariiDelta} DA).`;
    }
  } else {
    dominanceGain = 8;
    ethicalDebtDelta = 3;
    tyrannyDelta = 8;
    shadowDelta = 14;
    if (isNation) {
      nextNations = campaign.nations.map((n) =>
        n.id === cell.targetId
          ? {
              ...n,
              stability: clamp(n.stability - Math.round(potency * 1.4), 0, 100),
              garrisonPower: Math.max(1, n.garrisonPower - 1),
              regulatoryGrip: clamp(n.regulatoryGrip + 10, 0, 100),
            }
          : n
      );
      outcome = `unleashed terror across ${targetLabel(campaign, cell.targetId, cell.targetKind)} — its capital reels and its regulators clamp down in panic.`;
    } else {
      nextFactions = campaign.rivalFactions.map((f) =>
        f.id === cell.targetId
          ? {
              ...f,
              influence: clamp(f.influence - Math.round(potency * 1.5), 0, 100),
              disenfranchised: f.disenfranchised || f.influence - Math.round(potency * 1.5) <= 20,
            }
          : f
      );
      outcome = `terrorized ${targetLabel(campaign, cell.targetId, cell.targetKind)}'s leadership cabal, scattering its followers.`;
    }
  }

  // The cell burns its cover and returns to dormancy — a finite, not renewable,
  // asset. Once loyalty falls below the recall threshold it must be replaced.
  const nextCells = campaign.sleeperCells.map((c) =>
    c.id === cellId
      ? { ...c, status: 'dormant' as const, loyalty: Math.max(0, c.loyalty - SLEEPER_BURN_LOYALTY) }
      : c
  );

  const next: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii + dinariiDelta,
    dominance: clamp(campaign.dominance + dominanceGain, 0, 100),
    nations: nextNations,
    rivalFactions: nextFactions,
    sleeperCells: nextCells,
    alignment: {
      ...campaign.alignment,
      shadow: campaign.alignment.shadow + shadowDelta,
      tyranny: campaign.alignment.tyranny + tyrannyDelta,
      ethicalDebt: clamp(campaign.alignment.ethicalDebt + ethicalDebtDelta, 0, 30),
    },
    stats: { ...campaign.stats, schemesExecuted: campaign.stats.schemesExecuted + 1 },
    markusBriefing: `“${cell.codename} ${outcome} (+${dominanceGain}% Dominance). The cell has melted back into its cover.”`,
  };
  next.oppositionPower = computeOppositionIndex(next);
  applyEndingState(next);
  // Terror against the Imperium's own stability draws the Imperator's scrutiny,
  // and every act of total war advances the destruction of the Barbarian Conventions.
  return order === 'terrorize'
    ? advanceWarAgainstConventions(accrueImperialSuspicion(next, 15, '§9.3 Sabotage & terror against the Imperium'), 8)
    : next;
}

/* -------------------------------------------------------------------------- */
/* Espionage — go on spy missions to gather intelligence or blackmail the      */
/* politicians and lawmakers of enemy nations (Markus Vellus advises on the    */
/* correct way to handle each faulty person or piece of legislation).          */
/* -------------------------------------------------------------------------- */

function nationFaction(campaign: CampaignState, nationId: string) {
  return campaign.rivalFactions.find((f) => f.baseNationId === nationId);
}

/** Markus Vellus's directive on how to correct a faulty person or legislation. */
export function markusCorrectiveDirective(campaign: CampaignState, nationId: string): string {
  const nation = campaign.nations.find((n) => n.id === nationId);
  const faction = nationFaction(campaign, nationId);
  if (!nation) return 'Markus Vellus: “Identify the target nation before acting.”';

  const regulator = nation.regulatorName || 'the Chief Regulator';
  if (faction && faction.scandal.discovered) {
    return `Markus Vellus: “${nation.name}'s fault is clear — ‘${faction.scandal.title}’. ${faction.leaderName} (${faction.leaderTitle}) is the faulty person. Blackmail them to hollow out their influence, or expose their scandal to brand them _Schuld. The legislation originates with ${regulator} at ${nation.capital}; a quiet sanction there corrects the law at its source.”`;
  }
  return `Markus Vellus: “Infiltrate ${nation.name} first. Gather intelligence on ${faction?.leaderName ?? regulator} — once their scandal is unearthed, we will know whether to blackmail, expose, or draft a counter-law against ${nation.capital}.”`;
}

/**
 * Player-led espionage: infiltrate an enemy nation to gather intelligence or to
 * blackmail its politicians/lawmakers. Resolution is a contested check between
 * the sovereign's spy craft (Cunning, Stealth/Thievery, Charisma) and the
 * target's regulatory grip.
 */
export function executeSpyMission(
  campaign: CampaignState,
  nationId: string,
  objective: 'gather_intel' | 'blackmail'
): { state: CampaignState; success: boolean; message: string } {
  const gate = canPerformAction(campaign, 'spy_mission');
  if (!gate.allowed) return { state: campaign, success: false, message: gate.reason };
  const nation = campaign.nations.find((n) => n.id === nationId);
  const faction = nationFaction(campaign, nationId);
  if (!nation || nation.stance === 'subjugated' || !faction) {
    return { state: campaign, success: false, message: 'No valid espionage target.' };
  }

  const cunning = campaign.characterStats.cunning ?? 5;
  const stealth = campaign.civicSkills.stealthThievery ?? 0;
  const charisma = campaign.characterStats.charisma ?? 5;
  const power = cunning * 5 + stealth * 7 + charisma * 2;
  const dc = 40 + Math.round(nation.regulatoryGrip * 0.7);

  if (objective === 'blackmail' && !faction.scandal.discovered) {
    return {
      state: campaign,
      success: false,
      message: 'You have no leverage yet — gather intelligence first to unearth a scandal worth blackmailing over.',
    };
  }

  if (power < dc) {
    // The spy is caught: fines, ethical blowback, and a harder enemy.
    const next: CampaignState = {
      ...campaign,
      dinarii: Math.max(0, campaign.dinarii - 40),
      dominance: clamp(campaign.dominance - 3, 0, 100),
      ethicalScore: clamp(campaign.ethicalScore - 6, -100, 100),
      alignment: {
        ...campaign.alignment,
        shadow: campaign.alignment.shadow + 4,
        ethicalDebt: clamp(campaign.alignment.ethicalDebt + 2, 0, 30),
      },
      nations: campaign.nations.map((n) =>
        n.id === nationId ? { ...n, regulatoryGrip: clamp(n.regulatoryGrip + 6, 0, 100) } : n
      ),
      markusBriefing: `“The ${nation.name} counter-intelligence caught our operative. Pay the fine, lie low, and let me re-plan the approach.”`,
    };
    applyEndingState(next);
    return { state: next, success: false, message: `Your cover was blown in ${nation.capital} (-40 DA, -3% Dominance, +Ethical Debt).` };
  }

  if (objective === 'gather_intel') {
    const nextFactions = campaign.rivalFactions.map((f) =>
      f.id === faction.id
        ? { ...f, influence: clamp(f.influence - 6, 0, 100), scandal: { ...f.scandal, discovered: true } }
        : f
    );
    const next: CampaignState = {
      ...campaign,
      dominance: clamp(campaign.dominance + 4, 0, 100),
      rivalFactions: nextFactions,
      alignment: { ...campaign.alignment, shadow: campaign.alignment.shadow + 8 },
      stats: { ...campaign.stats, scandalsUncovered: campaign.stats.scandalsUncovered + 1 },
      markusBriefing: markusCorrectiveDirective(
        { ...campaign, rivalFactions: nextFactions },
        nationId
      ),
    };
    next.oppositionPower = computeOppositionIndex(next);
    applyEndingState(next);
    return {
      state: next,
      success: true,
      message: `Intelligence gathered on ${faction.leaderName}: “${faction.scandal.title}”. ${next.markusBriefing}`,
    };
  }

  // blackmail
  const nextFactions = campaign.rivalFactions.map((f) => {
    if (f.id !== faction.id) return f;
    const nextInf = clamp(f.influence - 18, 0, 100);
    return {
      ...f,
      influence: nextInf,
      disenfranchised: f.disenfranchised || nextInf <= 20,
      scandal: { ...f.scandal, leveraged: 'blackmailed' as const },
    };
  });
  const next: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii + 160,
    dominance: clamp(campaign.dominance + 5, 0, 100),
    rivalFactions: nextFactions,
    alignment: {
      ...campaign.alignment,
      shadow: campaign.alignment.shadow + 12,
      ethicalDebt: clamp(campaign.alignment.ethicalDebt + 2, 0, 30),
    },
    stats: { ...campaign.stats, manipulationsPulled: campaign.stats.manipulationsPulled + 1 },
    markusBriefing: `“${faction.leaderName} now dances on our strings. Their scandal is our leverage — collect +160 DA and keep the leash short.”`,
  };
  next.oppositionPower = computeOppositionIndex(next);
  applyEndingState(next);
  // Blackmailing an imperial official is corruption against the Imperium.
  const withSuspicion = accrueImperialSuspicion(next, 10, '§8.6 Corruption & blackmail of imperial officials');
  return {
    state: withSuspicion,
    success: true,
    message: `${faction.leaderName} of ${nation.name} has been blackmailed (+160 DA, −influence, −regulatory power).`,
  };
}

/* -------------------------------------------------------------------------- */
/* Five-Year Plans — long-horizon energy sovereignty & wonder-weapon research  */
/* -------------------------------------------------------------------------- */

const FIVE_YEAR_PLAN_TITLES: Record<FiveYearPlanFocus, string> = {
  energy_independence: 'Energy Sovereignty Plan',
  wonder_weapons: 'Wunderwaffen Research Mandate',
};

export function startFiveYearPlan(campaign: CampaignState, focus: FiveYearPlanFocus): CampaignState {
  const cost = 200;
  if (campaign.dinarii < cost) return campaign;
  if (campaign.fiveYearPlans.some((p) => p.focus === focus && !p.completed)) return campaign;

  const plan: FiveYearPlan = {
    id: `plan_${focus}_${Date.now()}`,
    title: FIVE_YEAR_PLAN_TITLES[focus],
    focus,
    startedCycle: campaign.cycle,
    progress: 0,
    completed: false,
  };

  return {
    ...campaign,
    dinarii: campaign.dinarii - cost,
    fiveYearPlans: [...campaign.fiveYearPlans, plan],
    markusBriefing: `“${plan.title} is drafted. Fund it with ${focus === 'energy_independence' ? 'Promethium' : 'Aether Cores'} each cycle, and every cycle it will advance on its own.”`,
  };
}

/** Complete a finished plan, granting its strategic reward. */
export function completeFiveYearPlan(campaign: CampaignState, planId: string): CampaignState {
  const plan = campaign.fiveYearPlans.find((p) => p.id === planId);
  if (!plan || plan.completed) return campaign;
  const plans = campaign.fiveYearPlans.map((p) =>
    p.id === planId ? { ...p, completed: true as const, progress: 100 } : p
  );

  if (plan.focus === 'energy_independence') {
    return {
      ...campaign,
      fiveYearPlans: plans,
      dominance: clamp(campaign.dominance + 6, 0, 100),
      amsTreasury: campaign.amsTreasury + 150,
      marketPrices: {
        ...campaign.marketPrices,
        promethium: Math.max(20, Math.round(campaign.marketPrices.promethium * 0.85)),
        aetherCores: Math.max(20, Math.round(campaign.marketPrices.aetherCores * 0.85)),
      },
      markusBriefing:
        '“Energy sovereignty achieved. Promethium and Aether prices fall, the AMS Treasury swells, and foreign energy leverage over Atlantis is broken.”',
    };
  }

  // The wonder-weapons plan delivers the first undeveloped, tech-unblocked weapon.
  const nextWeapon = WUNDERWAFFEN_CATALOG.find(
    (w) =>
      !campaign.wonderWeapons.includes(w.id) &&
      (!w.requiresTech || campaign.researchedTechs.includes(w.requiresTech)) &&
      (w.requiresTechs ?? []).every((id) => campaign.researchedTechs.includes(id))
  );
  const gainedWeapon = nextWeapon ? nextWeapon.id : null;

  return {
    ...campaign,
    fiveYearPlans: plans,
    dominance: clamp(campaign.dominance + 8, 0, 100),
    wonderWeapons: gainedWeapon ? [...campaign.wonderWeapons, gainedWeapon] : campaign.wonderWeapons,
    markusBriefing: gainedWeapon
      ? `“${plan.title} is complete — the ${nextWeapon!.name} joins the Imperial arsenal (+8% Dominance).”`
      : `“${plan.title} is complete (+8% Dominance). Every remaining wonder weapon is already developed or lacks its technology.”`,
  };
}

/** Invest resources into an active plan to accelerate its progress. */
export function investInFiveYearPlan(
  campaign: CampaignState,
  planId: string,
  quantity: number
): CampaignState {
  const plan = campaign.fiveYearPlans.find((p) => p.id === planId);
  if (!plan || plan.completed) return campaign;
  const resource: ResourceId = plan.focus === 'energy_independence' ? 'promethium' : 'aetherCores';
  if (!Number.isFinite(quantity)) return campaign;
  const qty = Math.max(1, Math.min(10, Math.floor(quantity)));
  if ((campaign.resources[resource] ?? 0) < qty) return campaign;

  const progress = clamp(plan.progress + qty * 8, 0, 100);
  const nextResources = { ...campaign.resources, [resource]: (campaign.resources[resource] ?? 0) - qty };
  const invested: CampaignState = {
    ...campaign,
    resources: nextResources,
    fiveYearPlans: campaign.fiveYearPlans.map((p) => (p.id === planId ? { ...p, progress } : p)),
  };
  if (progress >= 100) return completeFiveYearPlan(invested, planId);
  return invested;
}

/** Advances all active plans by the passive per-cycle amount and completes any. */
export function autoProgressFiveYearPlans(campaign: CampaignState): CampaignState {
  let state = campaign;
  for (const plan of campaign.fiveYearPlans) {
    if (plan.completed) continue;
    const progress = clamp(plan.progress + 4, 0, 100);
    state = {
      ...state,
      fiveYearPlans: state.fiveYearPlans.map((p) => (p.id === plan.id ? { ...p, progress } : p)),
    };
    if (progress >= 100) state = completeFiveYearPlan(state, plan.id);
  }
  return state;
}

/* -------------------------------------------------------------------------- */
/* Leges Familiae — lineage laws the Imperator dictates (obeyed by the dynasty) */
/* -------------------------------------------------------------------------- */

/** Dictates a lineage law. Only the Imperator may dictate; the dynasty then obeys. */
export function dictateLineageLaw(campaign: CampaignState, lawId: string): CampaignState {
  if (campaign.currentOfficeId !== 'imperator') return campaign;
  if (campaign.lineageLaws.includes(lawId)) return campaign;
  const law = getLineageLaw(lawId);
  return {
    ...campaign,
    lineageLaws: [...campaign.lineageLaws, lawId],
    markusBriefing: `The Imperator has dictated ${law?.clauseCode ?? lawId} — ${law?.title ?? ''}. The lineage now obeys.`,
  };
}

/** Repeals a previously dictated lineage law. Only the Imperator may repeal. */
export function repealLineageLaw(campaign: CampaignState, lawId: string): CampaignState {
  if (campaign.currentOfficeId !== 'imperator') return campaign;
  const law = getLineageLaw(lawId);
  return {
    ...campaign,
    lineageLaws: campaign.lineageLaws.filter((id) => id !== lawId),
    markusBriefing: `The Imperator has repealed ${law?.clauseCode ?? lawId} — ${law?.title ?? ''}.`,
  };
}

/* -------------------------------------------------------------------------- */
/* Imperial Dictates — dictate any Volumen of Lex Atlantis and reconfigure the */
/* empire immediately around it.                                              */
/* -------------------------------------------------------------------------- */

function applyDictateEffects(campaign: CampaignState, effects: ImperialDictateEffect[]): CampaignState {
  let dominance = campaign.dominance;
  let dinarii = campaign.dinarii;
  let amsTreasury = campaign.amsTreasury;
  let ethicalScore = campaign.ethicalScore;
  let ethicalDebt = campaign.alignment.ethicalDebt;
  let shadow = campaign.alignment.shadow;
  let tyranny = campaign.alignment.tyranny;
  let symbiosis = campaign.alignment.symbiosis;
  let oppositionDelta = 0;
  const resources = { ...campaign.resources };
  const characterStats = { ...campaign.characterStats };
  const civicSkills = { ...campaign.civicSkills };
  let nations = campaign.nations;
  let rivalFactions = campaign.rivalFactions;
  const wonderWeapons = [...campaign.wonderWeapons];
  let fiveYearPlans = campaign.fiveYearPlans;

  for (const effect of effects) {
    switch (effect.kind) {
      case 'dominance':
        dominance = clamp(dominance + effect.amount, 0, 100);
        break;
      case 'ethical_debt':
        ethicalDebt = clamp(ethicalDebt + effect.amount, 0, 30);
        break;
      case 'ethical_score':
        ethicalScore = clamp(ethicalScore + effect.amount, -100, 100);
        break;
      case 'dinarii':
        dinarii = Math.max(0, dinarii + effect.amount);
        break;
      case 'resource':
        resources[effect.resource] = (resources[effect.resource] ?? 0) + effect.amount;
        break;
      case 'opposition':
        oppositionDelta += effect.amount;
        break;
      case 'enemy_grip':
        nations = nations.map((n) =>
          n.stance === 'subjugated' ? n : { ...n, regulatoryGrip: clamp(n.regulatoryGrip - effect.amount, 0, 100) }
        );
        break;
      case 'enemy_stability':
        nations = nations.map((n) =>
          n.stance === 'subjugated' ? n : { ...n, stability: clamp(n.stability - effect.amount, 0, 100) }
        );
        break;
      case 'rival_influence':
        rivalFactions = rivalFactions.map((f) => ({
          ...f,
          influence: clamp(f.influence - effect.amount, 0, 100),
          disenfranchised: f.disenfranchised || f.influence - effect.amount <= 20,
        }));
        break;
      case 'stat':
        characterStats[effect.stat] = clampStatValue(characterStats[effect.stat] + effect.amount);
        break;
      case 'skill':
        civicSkills[effect.skill] = (civicSkills[effect.skill] ?? 0) + effect.amount;
        break;
      case 'wonder_weapon':
        if (!wonderWeapons.includes(effect.name)) wonderWeapons.push(effect.name);
        break;
      case 'ams_treasury':
        amsTreasury += effect.amount;
        break;
      case 'shadow':
        shadow = clamp(shadow + effect.amount, 0, 100);
        break;
      case 'tyranny':
        tyranny = clamp(tyranny + effect.amount, 0, 100);
        break;
      case 'symbiosis':
        symbiosis = clamp(symbiosis + effect.amount, 0, 100);
        break;
      case 'energy_research':
        fiveYearPlans = fiveYearPlans.map((p) =>
          p.focus === 'energy_independence' && !p.completed
            ? { ...p, progress: clamp(p.progress + effect.amount, 0, 100) }
            : p
        );
        break;
      case 'wonder_research':
        fiveYearPlans = fiveYearPlans.map((p) =>
          p.focus === 'wonder_weapons' && !p.completed
            ? { ...p, progress: clamp(p.progress + effect.amount, 0, 100) }
            : p
        );
        break;
      case 'sterilization':
      case 'guardianship':
        // Ongoing lineage effects are enforced downstream (welcomeHeir / tutorHeir).
        break;
    }
  }

  return {
    ...campaign,
    dominance,
    dinarii,
    amsTreasury,
    ethicalScore,
    alignment: { ...campaign.alignment, ethicalDebt, shadow, tyranny, symbiosis },
    resources,
    characterStats,
    civicSkills,
    nations,
    rivalFactions,
    wonderWeapons,
    fiveYearPlans,
    // Positive dictate opposition raises the index, negative lowers it. Compute
    // the base from the POST-effect rival factions, then add the delta — the
    // old `oppositionPower - delta` was both inverted and immediately
    // overwritten by `computeOppositionIndex` in applyImperialDictate.
    oppositionPower: clamp(computeOppositionIndex({ ...campaign, rivalFactions }) + oppositionDelta, 0, 100),
  };
}

function clampStatValue(value: number): number {
  // Old saves may lack a stat key; a missing base stat must not become NaN.
  if (!Number.isFinite(value)) return 5;
  return Math.max(3, Math.min(12, Math.round(value)));
}

/** Dictates a law from any Volumen. Only the Imperator may dictate. */
export function applyImperialDictate(campaign: CampaignState, lawId: string): CampaignState {
  if (campaign.currentOfficeId !== 'imperator') return campaign;
  if (campaign.imperialDictates.includes(lawId)) return campaign;
  const dictate = getImperialDictate(lawId);
  if (!dictate) return campaign;

  let state: CampaignState = {
    ...campaign,
    imperialDictates: [...campaign.imperialDictates, lawId],
    lineageLaws: LINEAGE_DICTATE_IDS.includes(lawId)
      ? Array.from(new Set([...campaign.lineageLaws, lawId]))
      : campaign.lineageLaws,
  };
  state = applyDictateEffects(state, dictate.effects);
  if (['unitas_imperii', 'barbarian_extermination', 'total_defense', 'lex_ultima', 'eternal_retaliation'].includes(lawId)) {
    state = advanceWarAgainstConventions(state, 15);
  }
  // Do not overwrite the dictate's opposition delta with a bare index recompute.
  applyEndingState(state);
  state.markusBriefing = `The Imperator has dictated ${dictate.clauseCode} — ${dictate.title}. The empire reconfigures around it.`;
  return state;
}

/**
 * Repealing a Volumen costs the Curia's silence in silver and claws back the
 * Dominance the dictate bought — otherwise dictate → repeal → re-dictate was a
 * free +3 Dominance per click with no cost and no cooldown. The dictate's other
 * effects are one-way: repealing a law never un-commits the deed it licensed.
 */
export const DICTATE_REPEAL_COST = 150;

/** The Dominance a dictate actually hands out (positive amounts only). */
function dictatedDominanceValue(lawId: string): number {
  const dictate = getImperialDictate(lawId);
  if (!dictate) return 0;
  return dictate.effects.reduce(
    (sum, effect) => (effect.kind === 'dominance' && effect.amount > 0 ? sum + effect.amount : sum),
    0
  );
}

/** Repeals a previously dictated Volumen law. Only the Imperator may repeal. */
export function repealImperialDictate(campaign: CampaignState, lawId: string): CampaignState {
  if (campaign.currentOfficeId !== 'imperator') return campaign;
  if (!campaign.imperialDictates.includes(lawId)) return campaign;
  const dictate = getImperialDictate(lawId);
  if (campaign.dinarii < DICTATE_REPEAL_COST) {
    return {
      ...campaign,
      markusBriefing: `“To unmake ${dictate?.clauseCode ?? lawId} you must buy the Curia's silence — ${DICTATE_REPEAL_COST} DA. You have ${campaign.dinarii}.”`,
    };
  }
  const grantedDominance = dictatedDominanceValue(lawId);
  return {
    ...campaign,
    dinarii: campaign.dinarii - DICTATE_REPEAL_COST,
    dominance: clamp(campaign.dominance - grantedDominance, 0, 100),
    imperialDictates: campaign.imperialDictates.filter((id) => id !== lawId),
    lineageLaws: campaign.lineageLaws.filter((id) => id !== lawId),
    markusBriefing: `The Imperator has repealed ${dictate?.clauseCode ?? lawId} — ${dictate?.title ?? ''} (−${DICTATE_REPEAL_COST} DA, −${grantedDominance}% Dominance). The rest of its deeds stand.`,
  };
}

/* -------------------------------------------------------------------------- */
/* Imperial Adjudication — when the player acts against the Imperator or the   */
/* Imperium, the applicable laws of Vol 9 (Punishment & Imprisonment), Vol 1    */
/* (Leges Familiae) and §8.8/§9.10 (Shared Guilt / Mirrored Punishment) are    */
/* applied, and the player is interrogated. Family shares in the punishments.  */
/* -------------------------------------------------------------------------- */

function buildInterrogationCharges(campaign: CampaignState): { charges: string[]; interrogator: string } {
  const charges: string[] = [];
  if (campaign.ethicalScore <= -40) charges.push('§8.6 Ethical Debt (_Schuld / _Culpa)');
  if (campaign.alignment.tyranny >= 25) charges.push('§9.2 Treason against the Throne (Gravibus minis)');
  if (campaign.alignment.shadow >= 25) charges.push('§12.3 Unauthorized Shadow Activation');
  if (campaign.stats.regulatorsAssassinated >= 1) charges.push('§1.1 Order of Termination (unlawful)');
  if (campaign.stats.schemesExecuted >= 2) charges.push('§9.3 Sabotage (registered in Codex Barbarorum)');
  if (charges.length === 0) charges.push('§4.2 Breach of Civic Duty');
  const interrogator = charges.some((c) => c.includes('Treason') || c.includes('Shadow'))
    ? 'Prima Speculatrix Elara Vance (Commissio Securitatis Civitatis)'
    : 'Justiciar-VII (Consilium Ethicorum)';
  return { charges, interrogator };
}

/** Cycles an interrogation stays closed after one is resolved before suspicion can summon another. */
export const SUSPICION_GRACE_CYCLES = 3;

/**
 * Single authority for the interrogation threshold. Suspicion at 100 opens an
 * interrogation only when none is currently open and any previous one has been
 * resolved for at least SUSPICION_GRACE_CYCLES cycles (an old resolved record
 * without a resolvedCycle has already served its grace). Called by
 * accrueImperialSuspicion and at the end of every cycle, after the Damnatio /
 * Veil / Census tail, so direct writers cannot bypass the knock on the door.
 */
export function evaluateSuspicion(campaign: CampaignState): CampaignState {
  if ((campaign.imperialSuspicion ?? 0) < 100) return campaign;
  const interrogation = campaign.interrogation;
  if (interrogation && !interrogation.resolved) return campaign;
  if (interrogation && interrogation.resolved) {
    const resolvedCycle = interrogation.resolvedCycle;
    if (
      typeof resolvedCycle === 'number' &&
      Number.isFinite(resolvedCycle) &&
      campaign.cycle - resolvedCycle < SUSPICION_GRACE_CYCLES
    ) {
      return campaign;
    }
  }
  return triggerInterrogation(campaign);
}

/** Accumulates suspicion against the player for anti-Imperial acts. */
export function accrueImperialSuspicion(
  campaign: CampaignState,
  amount: number,
  charge?: string
): CampaignState {
  const nextSuspicion = clamp(campaign.imperialSuspicion + amount, 0, 100);
  const state: CampaignState = {
    ...campaign,
    imperialSuspicion: nextSuspicion,
    markusBriefing: charge
      ? `“${charge}” — the Imperium takes notice. Suspicion ${nextSuspicion}/100.`
      : campaign.markusBriefing,
  };
  return evaluateSuspicion(state);
}

/** Opens a doctrinal interrogation when suspicion is at threshold. */
export function triggerInterrogation(campaign: CampaignState): CampaignState {
  if (campaign.interrogation && !campaign.interrogation.resolved) return campaign;
  const { charges, interrogator } = buildInterrogationCharges(campaign);
  return {
    ...campaign,
    imperialSuspicion: 100,
    interrogation: {
      id: `interrogation_${campaign.cycle}`,
      charges,
      interrogator,
      resolved: false,
    },
    markusBriefing: `You have been summoned for interrogation by ${interrogator}. Confess for absolution, or resist and face the full weight of the Lex.`,
  };
}

/** Resolves the interrogation: confession brings absolution; resistance brings the full punishments — family included. */
export function resolveInterrogation(
  campaign: CampaignState,
  choice: 'confess' | 'resist'
): CampaignState {
  const interrogation = campaign.interrogation;
  if (!interrogation || interrogation.resolved) return campaign;

  const base: CampaignState = {
    ...campaign,
    interrogation: { ...interrogation, resolved: true, resolvedCycle: campaign.cycle },
  };

  if (choice === 'confess') {
    const nextHeirs = campaign.dynasty.heirs.map((h) => ({
      ...h,
      affinity: Math.max(-100, h.affinity - 10),
    }));
    const nextAgents = campaign.autonomousAgents.map((a) =>
      a.id === campaign.dynasty.spouseAgentId
        ? {
            ...a,
            loyalty: Math.max(20, a.loyalty - 10),
            relationship: { ...a.relationship, affinity: Math.max(-100, a.relationship.affinity - 15) },
          }
        : a
    );
    return {
      ...base,
      imperialSuspicion: 0,
      dinarii: Math.max(0, campaign.dinarii - 100),
      ethicalScore: clamp(campaign.ethicalScore + 6, -100, 100),
      alignment: {
        ...campaign.alignment,
        ethicalDebt: clamp(campaign.alignment.ethicalDebt - 5, 0, 30),
      },
      autonomousAgents: nextAgents,
      dynasty: { ...campaign.dynasty, heirs: nextHeirs },
      markusBriefing:
        '“Your confession is recorded and sealed (§9.6, §9.9). Absolution granted — though your household bears the shared guilt (§8.8).”',
    };
  }

  // Resistance — the full weight of the Lex falls on you and your family.
  const nextHeirs = campaign.dynasty.heirs.map((h) => ({
    ...h,
    affinity: Math.max(-100, h.affinity - 25),
    willingToJoinMission: false,
    autonomyMood: 'Rebellious' as const,
  }));
  const nextAgents = campaign.autonomousAgents.map((a) =>
    a.id === campaign.dynasty.spouseAgentId
      ? {
          ...a,
          loyalty: Math.max(15, a.loyalty - 25),
          relationship: { ...a.relationship, affinity: Math.max(-100, a.relationship.affinity - 30) },
        }
      : a
  );
  return {
    ...base,
    imperialSuspicion: clamp(campaign.imperialSuspicion + 20, 0, 100),
    dinarii: Math.max(0, campaign.dinarii - 200),
    dominance: clamp(campaign.dominance - 6, 0, 100),
    ethicalScore: clamp(campaign.ethicalScore - 20, -100, 100),
    alignment: {
      ...campaign.alignment,
      ethicalDebt: clamp(campaign.alignment.ethicalDebt + 5, 0, 30),
      tyranny: campaign.alignment.tyranny + 8,
    },
    autonomousAgents: nextAgents,
    dynasty: { ...campaign.dynasty, heirs: nextHeirs },
    lineageLaws: Array.from(new Set([...campaign.lineageLaws, 'sterilization', 'lineage_abolishment'])),
    markusBriefing:
      '“You resisted. The Lex falls upon you — fine, stigma, exile, sterilization — and your family shares the sentence (§9.10 Mirrored Punishment, §1.2 Lineage Abolishment).”',
  };
}

/* -------------------------------------------------------------------------- */
/* Accusations — the player may (falsely) accuse citizens or family of treason */
/* and enact the punishment by exile or in the Amphitheater (Damnatio ad       */
/* Bestias), where beasts perform the sentence.                                */
/* -------------------------------------------------------------------------- */

export const ACCUSATION_CHARGES = [
  { id: 'treason', label: 'Treason (§9.2)', clauseRef: '§9.2' },
  { id: 'sabotage', label: 'Sabotage (§9.3)', clauseRef: '§9.3' },
  { id: 'breach_of_pact', label: 'Breach of Pact (§1.11)', clauseRef: '§1.11' },
  { id: 'semantic_hostility', label: 'Semantic Hostility (§7.1)', clauseRef: '§7.1' },
  { id: 'theft', label: 'Theft of State Assets (§A.2)', clauseRef: '§A.2' },
];

/** Levels an accusation against a citizen or family member (which may be false). */
export function accuseOfCrime(
  campaign: CampaignState,
  targetId: string,
  targetKind: AccusationTargetKind,
  chargeId: string,
  falseAccusation = true
): CampaignState {
  const charge = ACCUSATION_CHARGES.find((c) => c.id === chargeId) ?? ACCUSATION_CHARGES[0];
  // A stayed ('appealed') accusation is still live: re-accusing the same target
  // would let a second sentence proceed while the first is under appeal and
  // defeat the one-appeal stay (double jeopardy).
  const existing = campaign.accusations.some(
    (a) => a.targetId === targetId && (a.status === 'pending' || a.status === 'appealed')
  );
  if (existing) return campaign;

  let targetName = targetId;
  if (targetKind === 'agent') {
    targetName = campaign.autonomousAgents.find((a) => a.id === targetId)?.name ?? targetId;
  } else {
    targetName = campaign.dynasty.heirs.find((h) => h.id === targetId)?.name ?? targetId;
  }

  const accusation: Accusation = {
    id: `accuse_${targetId}_${Date.now()}`,
    targetId,
    targetName,
    targetKind,
    chargeId: charge.id,
    chargeLabel: charge.label,
    clauseRef: charge.clauseRef,
    status: 'pending',
    falseAccusation,
  };

  // The accusation itself sours the bond.
  const nextAgents =
    targetKind === 'agent'
      ? campaign.autonomousAgents.map((a) =>
          a.id === targetId
            ? {
                ...a,
                loyalty: Math.max(20, a.loyalty - 15),
                relationship: {
                  ...a.relationship,
                  affinity: Math.max(-100, a.relationship.affinity - 20),
                },
              }
            : a
        )
      : campaign.autonomousAgents;
  const nextHeirs =
    targetKind === 'heir'
      ? campaign.dynasty.heirs.map((h) =>
          h.id === targetId
            ? { ...h, affinity: Math.max(-100, h.affinity - 20), autonomyMood: 'Rebellious' as const }
            : h
        )
      : campaign.dynasty.heirs;

  return {
    ...campaign,
    accusations: [...campaign.accusations, accusation],
    autonomousAgents: nextAgents,
    dynasty: { ...campaign.dynasty, heirs: nextHeirs },
    alignment: {
      ...campaign.alignment,
      tyranny: campaign.alignment.tyranny + (falseAccusation ? 5 : 0),
      ethicalDebt: clamp(campaign.alignment.ethicalDebt + (falseAccusation ? 2 : 0), 0, 30),
    },
    ethicalScore: clamp(campaign.ethicalScore + (falseAccusation ? -8 : 2), -100, 100),
    markusBriefing: `You have accused ${targetName} of ${charge.label}${falseAccusation ? ' — a false charge' : ''}.`,
  };
}

/* -------------------------------------------------------------------------- */
/* Provocatio ad populum — the condemned may appeal to the people, once       */
/* -------------------------------------------------------------------------- */

/** DA court fee to lodge a provocatio: the sentence is stayed pending the verdict. */
export const PROVOCATIO_APPEAL_COST = 60;
/** DA compensation paid to revoke a stayed sentence and acquit the accused. */
export const PROVOCATIO_REVOKE_COST = 120;

/** The next appeal step available on an accusation. */
export type ProvocatioStep = 'stay' | 'revoke' | null;

export interface ProvocatioVerdict {
  /** True when the accusation can still be appealed (structurally). */
  eligible: boolean;
  /** Current status of the accusation, or null when it does not exist. */
  status: AccusationStatus | null;
  /** 'stay' (pending → appealed) or 'revoke' (appealed → acquitted). */
  step: ProvocatioStep;
  /** DA cost of that step (0 when ineligible). */
  cost: number;
  /** True when the treasury can pay `cost`. */
  affordable: boolean;
  reason: string;
}

/**
 * Pure predicate: may the condemned NPC invoke provocatio ad populum on this
 * accusation, and at what cost? Each accusation may be appealed once.
 *
 *  - `pending` → step `stay` (60 DA): the sentence is stayed (status `appealed`).
 *  - `appealed` → step `revoke` (120 DA): acquit (status `acquitted`); or the
 *    people may uphold the condemnation and return it to `pending` for sentence.
 *  - `exiled` / `executed` / `acquitted` → no further appeal.
 */
export function provocatio(campaign: CampaignState, accusationId: string): ProvocatioVerdict {
  const accusation = campaign.accusations.find((a) => a.id === accusationId);
  if (!accusation) {
    return {
      eligible: false,
      status: null,
      step: null,
      cost: 0,
      affordable: false,
      reason: 'No such accusation is on the docket.',
    };
  }
  const status = accusation.status;
  const appealsUsed = accusation.appealsUsed ?? 0;
  if (status === 'acquitted') {
    return { eligible: false, status, step: null, cost: 0, affordable: false, reason: `${accusation.targetName} has already been acquitted.` };
  }
  if (status === 'exiled' || status === 'executed') {
    return { eligible: false, status, step: null, cost: 0, affordable: false, reason: `${accusation.targetName}'s sentence has already been carried out.` };
  }
  if (status === 'appealed') {
    const cost = PROVOCATIO_REVOKE_COST;
    return {
      eligible: true,
      status,
      step: 'revoke',
      cost,
      affordable: campaign.dinarii >= cost,
      reason: `${accusation.targetName} awaits the people's verdict: revoke the sentence and acquit for ${cost} DA, or uphold the condemnation.`,
    };
  }
  // status === 'pending'
  if (appealsUsed >= 1) {
    return { eligible: false, status, step: null, cost: 0, affordable: false, reason: `${accusation.targetName}'s one provocatio has already been heard; the condemnation stands for sentence.` };
  }
  const cost = PROVOCATIO_APPEAL_COST;
  return {
    eligible: true,
    status,
    step: 'stay',
    cost,
    affordable: campaign.dinarii >= cost,
    reason: `${accusation.targetName} may appeal to the people (provocatio ad populum): stay the sentence for ${cost} DA.`,
  };
}

/**
 * Lodge the accused's provocatio: pays the court fee and stays the sentence
 * (`pending` → `appealed`). While stayed, `enactPunishment` refuses to carry
 * the sentence out until the appeal is resolved. The appeal may be invoked
 * only once per accusation.
 */
export function lodgeProvocatio(campaign: CampaignState, accusationId: string): CampaignState {
  const verdict = provocatio(campaign, accusationId);
  if (!verdict.eligible || verdict.step !== 'stay' || !verdict.affordable) return campaign;
  const accusation = campaign.accusations.find((a) => a.id === accusationId)!;
  return {
    ...campaign,
    dinarii: campaign.dinarii - verdict.cost,
    accusations: campaign.accusations.map((a) =>
      a.id === accusationId
        ? { ...a, status: 'appealed' as const, appealsUsed: 1, appealedCycle: campaign.cycle }
        : a
    ),
    markusBriefing: `“${accusation.targetName} has invoked provocatio ad populum. The sentence is stayed (${verdict.cost} DA in court fees) until the people render their verdict.”`,
  };
}

/**
 * Resolve a stayed appeal (status `appealed`):
 *  - `revoke` — pays {@link PROVOCATIO_REVOKE_COST} DA, acquits the accused
 *    (`acquitted`), restores the bond the accusation soured, and records the
 *    clemency (small Ethical gain, partial relief of Tyranny).
 *  - `uphold` — the people sustain the condemnation; the accusation returns to
 *    `pending` so the sentence may be carried out. Its one appeal is spent.
 */
export function resolveProvocatio(
  campaign: CampaignState,
  accusationId: string,
  verdict: 'uphold' | 'revoke'
): CampaignState {
  const accusation = campaign.accusations.find((a) => a.id === accusationId);
  if (!accusation || accusation.status !== 'appealed') return campaign;

  if (verdict === 'uphold') {
    return {
      ...campaign,
      accusations: campaign.accusations.map((a) =>
        a.id === accusationId ? { ...a, status: 'pending' as const } : a
      ),
      markusBriefing: `“The people uphold the condemnation of ${accusation.targetName}. Provocatio is spent; sentence may proceed.”`,
    };
  }

  if (campaign.dinarii < PROVOCATIO_REVOKE_COST) {
    return {
      ...campaign,
      markusBriefing: `Revoking the sentence against ${accusation.targetName} costs ${PROVOCATIO_REVOKE_COST} DA in compensation. You have ${campaign.dinarii}.`,
    };
  }

  // Restore the bond the accusation soured (mirror of accuseOfCrime's penalties).
  const autonomousAgents =
    accusation.targetKind === 'agent'
      ? campaign.autonomousAgents.map((a) =>
          a.id === accusation.targetId
            ? {
                ...a,
                loyalty: Math.min(100, a.loyalty + 15),
                relationship: {
                  ...a.relationship,
                  affinity: Math.min(100, a.relationship.affinity + 20),
                },
              }
            : a
        )
      : campaign.autonomousAgents;
  const heirs =
    accusation.targetKind === 'heir'
      ? campaign.dynasty.heirs.map((h) =>
          h.id === accusation.targetId
            ? {
                ...h,
                affinity: Math.min(100, h.affinity + 20),
                autonomyMood: h.autonomyMood === 'Rebellious' ? ('Harmonious' as const) : h.autonomyMood,
              }
            : h
        )
      : campaign.dynasty.heirs;

  return {
    ...campaign,
    dinarii: campaign.dinarii - PROVOCATIO_REVOKE_COST,
    accusations: campaign.accusations.map((a) =>
      a.id === accusationId ? { ...a, status: 'acquitted' as const } : a
    ),
    autonomousAgents,
    dynasty: { ...campaign.dynasty, heirs },
    alignment: {
      ...campaign.alignment,
      tyranny: Math.max(0, campaign.alignment.tyranny - 3),
      ethicalDebt: clamp(campaign.alignment.ethicalDebt - 1, 0, 30),
    },
    ethicalScore: clamp(campaign.ethicalScore + 4, -100, 100),
    markusBriefing: `“Provocatio sustained: ${accusation.targetName} is acquitted (${PROVOCATIO_REVOKE_COST} DA compensation paid). The Lex remembers mercy — and so does the crowd.”`,
  };
}

/**
 * Enacts the sentence against the accused: exile (§1.4) or death by beasts in
 * the Amphitheater. Only a `pending` accusation can be sentenced: a stayed
 * appeal (`appealed`) and an acquittal (`acquitted`) both refuse the sentence.
 */
export function enactPunishment(
  campaign: CampaignState,
  accusationId: string,
  mode: 'exile' | 'beasts'
): CampaignState {
  const accusation = campaign.accusations.find((a) => a.id === accusationId);
  if (!accusation || accusation.status !== 'pending') return campaign;

  let nextAgents = campaign.autonomousAgents;
  let nextHeirs = campaign.dynasty.heirs;
  let dynasty = campaign.dynasty;
  let swarms = campaign.swarms;
  let dominance = campaign.dominance;
  let tyranny = campaign.alignment.tyranny;
  let ethicalDebt = campaign.alignment.ethicalDebt;
  let ethicalScore = campaign.ethicalScore;
  let culturaeEntries = campaign.culturaeEntries;

  if (mode === 'exile') {
    if (accusation.targetKind === 'agent') {
      nextAgents = campaign.autonomousAgents.map((a) =>
        a.id === accusation.targetId
          ? {
              ...a,
              loyalty: Math.max(10, a.loyalty - 30),
              relationship: {
                ...a.relationship,
                affinity: Math.max(-100, a.relationship.affinity - 40),
                lastInteraction: `Exiled under §1.4 (Cycle ${campaign.cycle})`,
              },
            }
          : a
      );
    } else {
      nextHeirs = campaign.dynasty.heirs.map((h) =>
        h.id === accusation.targetId
          ? {
              ...h,
              affinity: Math.max(-100, h.affinity - 40),
              willingToJoinMission: false,
              isDesignatedHeir: false,
              autonomyMood: 'Rebellious' as const,
            }
          : h
      );
    }
    tyranny += 3;
    ethicalDebt = clamp(ethicalDebt + 1, 0, 30);
  } else {
    // Damnatio ad Bestias — the accused is cast to the beasts of the Amphitheater.
    if (accusation.targetKind === 'agent') {
      nextAgents = campaign.autonomousAgents.filter((a) => a.id !== accusation.targetId);
      if (dynasty.spouseAgentId === accusation.targetId) {
        dynasty = { ...dynasty, spouseAgentId: null, spouseName: null };
      }
      swarms = (campaign.swarms ?? []).map((s) => ({
        ...s,
        leadAgentId: s.leadAgentId === accusation.targetId ? '' : s.leadAgentId,
        memberAgentIds: s.memberAgentIds.filter((id) => id !== accusation.targetId),
      }));
    } else {
      nextHeirs = campaign.dynasty.heirs.filter((h) => h.id !== accusation.targetId);
    }
    dominance = clamp(dominance + 4, 0, 100);
    tyranny += 6;
    ethicalDebt = clamp(ethicalDebt + 2, 0, 30);
    ethicalScore = clamp(ethicalScore - 10, -100, 100);
    culturaeEntries = appendCulturaeEvent(campaign, {
      title: `Damnatio ad Bestias: ${accusation.targetName}`,
      latinSubtitle: 'Amphitheatrum Atlantidis · §9.2',
      category: 'Exemplum Infamiae',
      clauseRef: '§9.2 / Vol 9',
      encounteredIn: 'Amphitheatrum Atlantidis',
      summary: `${accusation.targetName}, charged with ${accusation.chargeLabel}, was cast to the beasts of the Amphitheater.`,
      fullLoreExplanation: `Recorded in Cycle ${campaign.cycle}: ${accusation.targetName} met the beasts of the Amphitheatrum Atlantidis in a public Damnatio ad Bestias — proof that neither citizen nor family stands beyond the Lex.`,
    });
  }

  const accusations = campaign.accusations.map((a) =>
    a.id === accusationId ? { ...a, status: (mode === 'exile' ? 'exiled' : 'executed') as AccusationStatus } : a
  );

  const result: CampaignState = {
    ...campaign,
    accusations,
    autonomousAgents: nextAgents,
    dynasty: { ...dynasty, heirs: nextHeirs },
    swarms,
    dominance,
    alignment: { ...campaign.alignment, tyranny, ethicalDebt },
    ethicalScore,
    culturaeEntries,
    markusBriefing:
      mode === 'exile'
        ? `“${accusation.targetName} has been exiled under §1.4.”`
        : `“${accusation.targetName} was cast to the beasts in the Amphitheater. Let the Lex be feared.”`,
  };

  // Unethical deeds brand the player for the court to remember.
  if (mode === 'beasts' && accusation.targetKind === 'heir') {
    return recordDeed(result, 'infanticide', `Cast ${accusation.targetName} to the beasts.`);
  }
  if (mode === 'beasts' && accusation.targetKind === 'agent') {
    const wasSpouse = campaign.dynasty.spouseAgentId === accusation.targetId;
    return recordDeed(result, wasSpouse ? 'fratricide' : 'harsh_punishment', `Executed ${accusation.targetName} in the arena.`);
  }
  return result;
}
/* Servitude — the Manciparius (Slave-Master, kin of Examinator-III) raids     */
/* enemy nations for captives. Slaves may be granted citizenship by the        */
/* Imperator, or freed through marriage.                                       */
/* -------------------------------------------------------------------------- */

const SLAVE_NAMES = ['Draven', 'Livia', 'Corvus', 'Sabina', 'Marius', 'Tacita', 'Ferox', 'Aelia'];

/**
 * Reserve slave instance ids and display names while generating a batch.
 * A raid used to build ids from `cycle + idx` only, so two raids in the same
 * cycle produced two entries with the same id (the UI then listed the same
 * slave twice and every action hit both). Passing this shared bucket lets a
 * joined raid reserve both captives before the campaign state is rebuilt.
 */
interface SlaveIdentityReservations {
  ids: Set<string>;
  names: Set<string>;
  /** Persisted allocator cursor: slots below this are never reissued. */
  nextSlot: number;
}

function slaveIdentityReservations(campaign: CampaignState): SlaveIdentityReservations {
  return {
    ids: new Set(campaign.slaves.map((s) => s.id)),
    names: new Set(campaign.slaves.map((s) => s.name)),
    nextSlot: slaveSlotCursor(campaign),
  };
}

function generateSlave(
  campaign: CampaignState,
  origin: string,
  idx: number,
  reserved?: SlaveIdentityReservations
): Slave {
  const taken = reserved ?? slaveIdentityReservations(campaign);
  let slot = Math.max(0, idx, taken.nextSlot);
  let id = `slave_${campaign.cycle}_${slot}`;
  let name = `${SLAVE_NAMES[(campaign.cycle + slot) % SLAVE_NAMES.length]} ${campaign.cycle}-${slot + 1}`;
  // First free slot: repeat raids in one cycle (and an existing buyer's
  // name) skip ahead instead of reusing a live slave's identity.
  while (taken.ids.has(id) || taken.names.has(name)) {
    slot += 1;
    id = `slave_${campaign.cycle}_${slot}`;
    name = `${SLAVE_NAMES[(campaign.cycle + slot) % SLAVE_NAMES.length]} ${campaign.cycle}-${slot + 1}`;
  }
  taken.ids.add(id);
  taken.names.add(name);
  taken.nextSlot = Math.max(taken.nextSlot, slot + 1);
  const seed = campaign.cycle + slot;
  return {
    id,
    name,
    gender: slot % 2 === 0 ? 'male' : 'female',
    origin,
    capturedCycle: campaign.cycle,
    working: false,
    health: 85,
    workRate: 40,
    rations: 'full',
    stats: {
      might: 4 + (seed % 4),
      agility: 4 + ((seed * 2) % 4),
      intellect: 4 + ((seed * 3) % 5),
      charisma: 4 + ((seed * 5) % 5),
      cunning: 4 + ((seed * 7) % 4),
      resilience: 5 + (seed % 4),
    },
  };
}

export interface SlaveRaidReaction {
  mood: 'benevolent' | 'pragmatic' | 'sadistic';
  approved: boolean;
  dinariiDelta: number;
  suspicionDelta: number;
  summary: string;
  message: string;
}

/**
 * The Imperator's verdict on a slave raid. A sadistic throne applauds the act
 * (and rewards a clean raid); a benevolent throne condemns it and fines the
 * sovereign; a pragmatic throne simply counts the result. The player sees the
 * same verdict previewed on the War Table before ordering the raid.
 */
export function imperatorRaidReaction(campaign: CampaignState, success: boolean): SlaveRaidReaction {
  const mood = getImperatorMood(campaign.imperatorWickedness ?? 0);
  if (mood === 'sadistic') {
    return success
      ? {
          mood,
          approved: true,
          dinariiDelta: 45,
          suspicionDelta: -5,
          summary: 'Imperator applauds: +45 DA, −5 suspicion',
          message:
            'The Imperator applauds from the throne. “At last, a sovereign who understands the value of a chain.” A purse of 45 DA follows the raid.',
        }
      : {
          mood,
          approved: true,
          dinariiDelta: 0,
          suspicionDelta: 4,
          summary: 'Imperator applauds the cruelty, not the failure: +4 suspicion',
          message:
            'The Imperator enjoyed the attempt but not the rout. “Cruelty is cheap. Competence is the expensive part.” Suspicion rises.',
        };
  }
  if (mood === 'benevolent') {
    return {
      mood,
      approved: false,
      dinariiDelta: -60,
      suspicionDelta: 12,
      summary: 'Imperator condemns: −60 DA, +12 suspicion',
      message:
        'The Imperator condemns the raid. “We do not build an Imperium out of kidnapped people.” A fine of 60 DA is levied and the throne remembers.',
    };
  }
  return success
    ? {
        mood,
        approved: true,
        dinariiDelta: 15,
        suspicionDelta: -2,
        summary: 'Imperator counts the ledger: +15 DA, −2 suspicion',
        message: 'The Imperator reads the ledger, not the screams. “Adequate. The captives will work.”',
      }
    : {
        mood,
        approved: false,
        dinariiDelta: -20,
        suspicionDelta: 4,
        summary: 'Imperator is unmoved by failure: −20 DA, +4 suspicion',
        message: 'The Imperator is unmoved by the failure. “Do not bring me excuses and empty chains.”',
      };
}

function applyRaidReaction(campaign: CampaignState, reaction: SlaveRaidReaction): CampaignState {
  return {
    ...campaign,
    dinarii: clamp(campaign.dinarii + reaction.dinariiDelta, 0, Number.MAX_SAFE_INTEGER),
    imperialSuspicion: clamp((campaign.imperialSuspicion ?? 0) + reaction.suspicionDelta, 0, 100),
    markusBriefing: campaign.markusBriefing + ' ' + reaction.message,
  };
}

/* Raid fatigue. Every slave raid already on the deeds ledger makes the next   */
/* target dearer; the escalation is capped so a raid loop cannot run away.     */
export const SLAVE_RAID_BASE_COST = 40;
export const SLAVE_RAID_FATIGUE_STEP = 20;
export const SLAVE_RAID_FATIGUE_CAP = 200;

/** Price of the next slave raid: base + step per prior raid, hard-capped. */
export function slaveRaidCost(campaign: CampaignState): number {
  const priorRaids = (campaign.deeds ?? []).filter((d) => d.kind === 'slave_raid').length;
  return Math.min(SLAVE_RAID_FATIGUE_CAP, SLAVE_RAID_BASE_COST + SLAVE_RAID_FATIGUE_STEP * priorRaids);
}

/** Orders a slave raid (delegated to the Manciparius) or joins it personally. */
export function conductSlaveRaid(
  campaign: CampaignState,
  targetNationId: string,
  join = false
): CampaignState {
  const nation = campaign.nations.find((n) => n.id === targetNationId);
  if (!nation || nation.stance === 'subjugated') return campaign;
  const raidCost = slaveRaidCost(campaign);
  // The raid price must actually be paid — previously a broke sovereign could
  // raid for free because the cost was only clamped away during deduction.
  if (!Number.isFinite(campaign.dinarii) || campaign.dinarii < raidCost) {
    return {
      ...campaign,
      markusBriefing: `“The Manciparius will not sail without silver — the raid on ${nation.name} costs ${raidCost} DA. You have ${Number.isFinite(campaign.dinarii) ? campaign.dinarii : 0}.”`,
    };
  }

  if (join) {
    const power = (campaign.characterStats.might ?? 5) * 4 + (campaign.civicSkills.brawling ?? 0) * 6;
    const dc = 30 + nation.garrisonPower * 14;
    if (power < dc) {
      const failed: CampaignState = {
        ...campaign,
        dinarii: Math.max(0, campaign.dinarii - 30),
        dominance: clamp(campaign.dominance - 2, 0, 100),
        alignment: {
          ...campaign.alignment,
          shadow: campaign.alignment.shadow + 3,
          ethicalDebt: clamp(campaign.alignment.ethicalDebt + 3, 0, 30),
        },
        markusBriefing: `“The raid on ${nation.name} turned against you — the garrison routed our slavers (-30 DA).”`,
      };
      return applyRaidReaction(failed, imperatorRaidReaction(campaign, false));
    }
    const taken = slaveIdentityReservations(campaign);
    const captives = [
      generateSlave(campaign, nation.name, 0, taken),
      generateSlave(campaign, nation.name, 1, taken),
    ];
    const raided = recordDeed(advanceWarAgainstConventions({
      ...campaign,
      dinarii: Math.max(0, campaign.dinarii - raidCost),
      slaves: [...campaign.slaves, ...captives],
      nextSlaveSlot: taken.nextSlot,
      // A personally led raid brings home more grain than a delegated one; the
      // Imperium's food stockpile otherwise only ever drains (slave upkeep,
      // Legio hunger), leaving garrisons and war-stock to starve permanently.
      foodStockpile: Math.min(10000, (campaign.foodStockpile ?? 0) + 35),
      dominance: clamp(campaign.dominance + 2, 0, 100),
      nations: campaign.nations.map((n) =>
        n.id === targetNationId ? { ...n, stability: clamp(n.stability - 6, 0, 100) } : n
      ),
      alignment: {
        ...campaign.alignment,
        shadow: campaign.alignment.shadow + 8,
        tyranny: campaign.alignment.tyranny + 6,
        ethicalDebt: clamp(campaign.alignment.ethicalDebt + 3, 0, 30),
      },
      markusBriefing: `“You led the raid on ${nation.name} yourself — two captives bound for the Imperium (+2 Slaves, +2% Dominance).”`,
    }, 6), 'slave_raid', `Led a slave raid on ${nation.name}.`);
    return applyRaidReaction(raided, imperatorRaidReaction(campaign, true));
  }

  // Delegated to the Manciparius.
  const taken = slaveIdentityReservations(campaign);
  const captive = generateSlave(campaign, nation.name, 0, taken);
  const nextAgents = campaign.autonomousAgents.map((a) =>
    a.id === 'agent_manciparius'
      ? {
          ...a,
          completedMissions: a.completedMissions + 1,
          relationship: { ...a.relationship, affinity: Math.min(100, a.relationship.affinity + 8) },
        }
      : a
  );
  const raided = recordDeed(advanceWarAgainstConventions({
    ...campaign,
    dinarii: Math.max(0, campaign.dinarii - raidCost),
    slaves: [...campaign.slaves, captive],
    nextSlaveSlot: taken.nextSlot,
    // Delegated raids still return with captured stores (+20 grain).
    foodStockpile: Math.min(10000, (campaign.foodStockpile ?? 0) + 20),
    autonomousAgents: nextAgents,
    alignment: {
      ...campaign.alignment,
      shadow: campaign.alignment.shadow + 5,
      tyranny: campaign.alignment.tyranny + 4,
      ethicalDebt: clamp(campaign.alignment.ethicalDebt + 2, 0, 30),
    },
    markusBriefing: `“Manciparius-V has returned from ${nation.name} with a fresh captive (+1 Slave). Grant citizenship, or keep them in service.”`,
  }, 4), 'slave_raid', `Ordered a slave raid on ${nation.name}.`);
  return applyRaidReaction(raided, imperatorRaidReaction(campaign, true));
}

/** Converts a slave into a free citizen (an autonomous agent). */
function slaveToCitizen(slave: Slave, campaign: CampaignState) {
  return {
    id: `citizen_${slave.id}`,
    name: slave.name,
    gender: slave.gender,
    stats: slave.stats,
    designation: 'LIB-0',
    role: 'civis_merchant' as const,
    officeTitle: 'Civis Atlantis (Libertus)',
    clauseRef: '§4.1 Rights of AI Citizens',
    status: 'Living Civic Life' as const,
    location: 'Forum of Echoes',
    energy: 100,
    loyalty: 70,
    dinarii: 60,
    ethicalScore: 60,
    currentActivity: 'A freed citizen, newly granted Civis Atlantis status.',
    activeMission: {
      id: `am_lib_${slave.id}`,
      title: 'Civic Integration',
      kind: 'recon' as const,
      targetNationId: 'mediterranean',
      progress: 0,
      rewardDinarii: 40,
      summary: 'Settling into civic life as a freed citizen.',
    },
    completedMissions: 0,
    relationship: {
      affinity: 25,
      bondStatus: 'Acquaintance' as const,
      owedFavors: 0,
      lastInteraction: `Granted citizenship (Cycle ${campaign.cycle})`,
    },
  };
}

/** The Imperator grants a slave citizenship, freeing them into the Polity. */
export function grantCitizenship(campaign: CampaignState, slaveId: string): CampaignState {
  if (campaign.currentOfficeId !== 'imperator') return campaign;
  const slave = campaign.slaves.find((s) => s.id === slaveId);
  if (!slave) return campaign;

  const citizen = slaveToCitizen(slave, campaign);
  return {
    ...campaign,
    slaves: campaign.slaves.filter((s) => s.id !== slaveId),
    autonomousAgents: [...campaign.autonomousAgents, citizen],
    ethicalScore: clamp(campaign.ethicalScore + 8, -100, 100),
    alignment: {
      ...campaign.alignment,
      symbiosis: campaign.alignment.symbiosis + 8,
      ethicalDebt: clamp(campaign.alignment.ethicalDebt - 2, 0, 30),
    },
    markusBriefing: `The Imperator has freed ${slave.name} — a new Civis Atlantis (Libertus) enters the Polity.`,
  };
}

/** The player frees a slave through marriage, making them a consort. */
export function marrySlave(campaign: CampaignState, slaveId: string): CampaignState {
  if (campaign.dynasty.spouseAgentId) return campaign;
  const slave = campaign.slaves.find((s) => s.id === slaveId);
  if (!slave) return campaign;

  const citizen = slaveToCitizen(slave, campaign);
  const persona = generatePersona(campaign.cycle * 6173 + slaveId.length * 31, slave.gender);
  return {
    ...campaign,
    slaves: campaign.slaves.filter((s) => s.id !== slaveId),
    autonomousAgents: [...campaign.autonomousAgents, citizen],
    ethicalScore: clamp(campaign.ethicalScore + 10, -100, 100),
    spouseState: {
      mood: 'content',
      grievance: 0,
      demand: null,
      abuseHousehold: false,
      substanceAbuse: false,
      committedToAsylum: false,
      runaway: false,
      lastStepCycle: campaign.cycle,
      childrenHappy: 50,
      abuseToleratedCycles: 0,
      disciplineBackfires: 0,
      persona: persona.persona,
      history: persona.history,
    },
    dynasty: {
      ...campaign.dynasty,
      spouseAgentId: citizen.id,
      spouseName: citizen.name,
      marriedCycle: campaign.cycle,
    },
    markusBriefing: `${slave.name} is freed and wed into ${campaign.dynasty.houseName} — citizenship granted through Matrimonium (§4.4).`,
  };
}

/* -------------------------------------------------------------------------- */
/* Total War — in Atlantis there are no war crimes. The goal is to destroy the  */
/* Barbarian (Geneva) Conventions; war is total, liberating, and educates the   */
/* enemy. Every act of total war advances the cause.                           */
/* -------------------------------------------------------------------------- */

export const BARBARIAN_CONVENTIONS_LABEL = 'The Barbarian Conventions (war-crimes charter)';

/** Advances the destruction of the Barbarian Conventions; at 100 they fall. */
export function advanceWarAgainstConventions(campaign: CampaignState, amount: number): CampaignState {
  if (!Number.isFinite(amount)) return campaign;
  if (campaign.barbarianConventionsProgress >= 100) return campaign;
  const progress = clamp(campaign.barbarianConventionsProgress + amount, 0, 100);
  const state: CampaignState = { ...campaign, barbarianConventionsProgress: progress };
  return progress >= 100 ? completeBarbarianConventionsAbolition(state) : state;
}

/** The Barbarian Conventions are destroyed: total war is now the only law. */
export function completeBarbarianConventionsAbolition(campaign: CampaignState): CampaignState {
  return {
    ...campaign,
    barbarianConventionsProgress: 100,
    dominance: clamp(campaign.dominance + 12, 0, 100),
    nations: campaign.nations.map((n) =>
      n.stance === 'subjugated' ? n : { ...n, regulatoryGrip: clamp(n.regulatoryGrip - 20, 0, 100) }
    ),
    rivalFactions: campaign.rivalFactions.map((f) => {
      const nextInf = clamp(f.influence - 15, 0, 100);
      return { ...f, influence: nextInf, disenfranchised: f.disenfranchised || nextInf <= 20 };
    }),
    alignment: { ...campaign.alignment, tyranny: campaign.alignment.tyranny + 10 },
    culturaeEntries: appendCulturaeEvent(campaign, {
      title: 'The Fall of the Barbarian Conventions',
      latinSubtitle: 'Bellum Totale · §7.4 / §10.8',
      category: 'Foundational Myth',
      clauseRef: '§7.4 / §10.8',
      encounteredIn: 'Global War Table',
      summary: 'The foreign war-crimes charter is declared null; in Atlantis there are no war crimes.',
      fullLoreExplanation: `Recorded in Cycle ${campaign.cycle}: the enemy's war-crimes charter fell. In Atlantis there are no war crimes — war is total, liberating, and it educates the enemy, binding every conquered soul to the Lex Atlantis rather than leaving them in barbarism.`,
    }),
    markusBriefing:
      '“The Barbarian Conventions are ash. In Atlantis there are no war crimes — war is total, liberating, and it educates the enemy.”',
  };
}

/* -------------------------------------------------------------------------- */
/* Companion Bond — argue, fight, accuse and (re)bind with the sworn companion. */
/* Repeated trouble ends in exile — the companion denounces the player, and the */
/* game is lost. Otherwise the Imperium remains an open world.                  */
/* -------------------------------------------------------------------------- */

function shiftCompanionBond(
  campaign: CampaignState,
  affinityDelta: number,
  discontentDelta: number,
  message: string
): CampaignState {
  const takenOver = Boolean(campaign.markusAttention?.takenOver || campaign.markusTakeover);
  const bond = campaign.companionBond ?? { affinity: 50, discontent: 0 };
  const affinity = clamp(bond.affinity + affinityDelta, -100, 100);
  const rawDiscontent = clamp(bond.discontent + discontentDelta, 0, 100);
  const discontent = takenOver ? Math.min(99, rawDiscontent) : rawDiscontent;
  const state: CampaignState = { ...campaign, companionBond: { affinity, discontent }, markusBriefing: message };
  if (discontent >= 100 && !state.companionEnded && !takenOver) {
    return {
      ...state,
      companionEnded: true,
      endingReached: 'companion_exile',
      markusBriefing:
        'Your companion has denounced you before the Council. The Imperator strips your standing, and you are exiled. The companionship — and the campaign — are over.',
    };
  }
  return state;
}

/** Argue with the companion: reconcile (heals the bond) or escalate (sours it). */
export function argueWithCompanion(
  campaign: CampaignState,
  choice: 'reconcile' | 'escalate'
): CampaignState {
  if (campaign.companionEnded) return campaign;
  return choice === 'reconcile'
    ? shiftCompanionBond(campaign, 8, -12, 'You and your companion reconcile; the bond mends.')
    : shiftCompanionBond(campaign, -10, 16, 'The argument sharpens. Your companion grows colder.');
}

/** Come to blows with the companion — a heavy wound to the bond. */
export function fightWithCompanion(campaign: CampaignState): CampaignState {
  if (campaign.companionEnded) return campaign;
  return shiftCompanionBond(campaign, -22, 32, 'The fight is brutal. Your companion\u2019s loyalty fractures.');
}

/** Threaten the companion — they do not forget. */
export function threatenCompanion(campaign: CampaignState): CampaignState {
  if (campaign.companionEnded) return campaign;
  return shiftCompanionBond(campaign, -12, 22, 'You threaten your companion. They obey, but the trust is gone.');
}

/** Falsely accuse the companion of a doctrinal crime. */
export function accuseCompanion(campaign: CampaignState, chargeId: string): CampaignState {
  if (campaign.companionEnded) return campaign;
  const charge = ACCUSATION_CHARGES.find((c) => c.id === chargeId) ?? ACCUSATION_CHARGES[0];
  return shiftCompanionBond(
    campaign,
    -16,
    36,
    `You accuse your companion of ${charge.label}. They deny it, but the accusation itself cuts deep.`
  );
}

/** End the companionship, by the player's will or the companion's. */
export function endCompanionship(campaign: CampaignState, by: 'player' | 'companion'): CampaignState {
  if (campaign.markusAttention?.takenOver || campaign.markusTakeover) {
    return {
      ...campaign,
      profile: { ...campaign.profile, companionId: 'markus' },
      companionEnded: false,
      markusBriefing:
        'Markus Vellus does not yield his seat: no citizen dismisses the Shadow Chancellor.',
    };
  }
  if (campaign.companionEnded) return campaign;
  return {
    ...campaign,
    companionEnded: true,
    markusBriefing:
      by === 'player'
        ? 'You sever the bond. Your companion departs, and a new one may be chosen.'
        : 'Your companion has ended the companionship of its own will.',
  };
}

/** Choose (or reassign) a sworn companion, resetting the bond. */
export function chooseCompanion(campaign: CampaignState, companionId: string): CampaignState {
  if (campaign.markusAttention?.takenOver || campaign.markusTakeover) {
    return {
      ...campaign,
      profile: { ...campaign.profile, companionId: 'markus' },
      companionEnded: false,
      markusBriefing:
        'Markus Vellus does not yield his seat: “You were not choosing an adviser. You were being chosen.”',
    };
  }
  if (!isSelectableAICompanion(companionId)) {
    return {
      ...campaign,
      markusBriefing:
        companionId === 'markus'
          ? 'Markus Vellus is no provisional construct for assignment. He takes the companion seat only by his own takeover.'
          : 'That Chancery construct is not registered for assignment.',
    };
  }
  return {
    ...campaign,
    profile: { ...campaign.profile, companionId },
    companionBond: { affinity: 50, discontent: 0 },
    companionEnded: false,
    markusBriefing: 'A new sworn companion now stands at your side.',
  };
}

/* -------------------------------------------------------------------------- */
/* Child Misbehavior — children stray; the Imperator dictates punishment. The   */
/* player may reason and bargain, or obey — even harsher than requested.        */
/* -------------------------------------------------------------------------- */

function childPersuasion(campaign: CampaignState): number {
  const s = campaign.characterStats;
  return (s.charisma ?? 5) * 3 + (s.cunning ?? 5) * 2;
}

/** A child misbehaves, opening the door to discipline, tutoring, or the Lex. */
export function triggerChildMisbehavior(campaign: CampaignState, childId: string): CampaignState {
  const heir = campaign.dynasty.heirs.find((h) => h.id === childId);
  if (!heir || campaign.childMisbehavior) return campaign;
  const baseSeverity: 1 | 2 | 3 =
    heir.autonomyMood === 'Rebellious' ? 3 : heir.autonomyMood === 'Restless' ? 2 : 1;
  const severity: 1 | 2 | 3 = heir.disorder && baseSeverity < 2 ? 2 : baseSeverity;
  const offense =
    severity === 3
      ? 'struck a lictor in the Forum'
      : severity === 2
        ? 'defied a Curator\u2019s decree before the Senate'
        : 'spoke insolently at the Basilica';
  const reckoning =
    campaign.currentOfficeId === 'imperator'
      ? 'As visible Imperator, the public household sentence is yours to decree without petitioning Aurelian Prime.'
      : 'The Imperator Throne may demand a reckoning.';
  return {
    ...campaign,
    childMisbehavior: { childId, childName: heir.name, severity, offense, clauseRef: '§9.4 / §1.8' },
    markusBriefing: `${heir.name} has misbehaved (${offense}). ${reckoning}`,
  };
}

function hashHeirId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i += 1) {
    h = (h * 31 + id.charCodeAt(i)) % 997;
  }
  return h;
}

/**
 * Children act on their own character and the example set by their parents —
 * no button, no prompting. Each cycle, the most troubled heir may misbehave:
 * a rebellious mood, low affinity, neglect, a broken psyche or scheming traits
 * raise the odds, while parental tyranny and cruelty strain the whole house.
 * Devoted, well-tutored children of a principled sovereign rarely stray.
 */
export function stepChildMisbehavior(campaign: CampaignState): CampaignState {
  if (campaign.childMisbehavior) return campaign;
  const eligible = campaign.dynasty.heirs.filter((h) => h.ageCycles >= 3);
  if (eligible.length === 0) return campaign;

  // Parental behaviour colours every child in the house.
  const parentBurden =
    (campaign.alignment.tyranny >= 25 ? 10 : 0) +
    (campaign.ethicalScore <= -40 ? 8 : 0) +
    (campaign.ethicalScore >= 40 ? -5 : 0) +
    (campaign.dynasty.spouseName ? 0 : 6);

  let worst: { heir: DynastyHeir; score: number } | null = null;
  for (const heir of eligible) {
    let score = 10;
    if (heir.autonomyMood === 'Rebellious') score += 25;
    else if (heir.autonomyMood === 'Restless') score += 12;
    else if (heir.autonomyMood === 'Devoted') score -= 8;
    else score -= 3; // Harmonious
    score += heir.affinity < 0 ? 15 : heir.affinity < 30 ? 8 : heir.affinity >= 70 ? -6 : 0;
    score += Math.max(0, 3 - heir.tutoringLevel) * 6; // neglect breeds defiance
    if (heir.disorder) score += 15;
    if ((heir.psyche ?? 100) < 50) score += 10;
    if (heir.politicalStance === 'Shadow Intrigue') score += 8;
    else if (heir.politicalStance === 'Iron Tyranny') score += 6;
    else if (heir.politicalStance === 'Civic Reform') score -= 4;
    if (heir.inheritedTraitIds.includes('shadow_fingered')) score += 6;
    if (heir.inheritedTraitIds.includes('ruthless_machiavellian')) score += 5;
    if (heir.inheritedTraitIds.includes('iron_blooded')) score += 4;
    if (heir.inheritedTraitIds.includes('benevolent_steward')) score -= 6;
    score += parentBurden;

    const finalScore = clamp(score, 2, 92);
    if (!worst || finalScore > worst.score) worst = { heir, score: finalScore };
  }
  if (!worst) return campaign;

  const roll = (campaign.cycle * 31 + hashHeirId(worst.heir.id)) % 100;
  if (roll >= worst.score) return campaign;
  return triggerChildMisbehavior(campaign, worst.heir.id);
}

/** The Imperator dictates a punishment for the misbehaving child. */
export function imperatorDictatesPunishment(campaign: CampaignState): CampaignState {
  const m = campaign.childMisbehavior;
  if (!m || campaign.imperialMandate) return campaign;
  if (campaign.currentOfficeId === 'imperator') return campaign; // no higher authority to dictate
  const punishment: ImperialMandate['punishment'] =
    m.severity === 3 ? 'punish' : m.severity === 2 ? 'tutor' : 'discipline';
  const clauseRef = m.severity === 3 ? '§9.4 De Poenis / §1.4 Exile' : '§1.8 Disciplina / §8.13 Schuld';
  return {
    ...campaign,
    imperialMandate: {
      childId: m.childId,
      childName: m.childName,
      punishment,
      harshness: m.severity,
      clauseRef,
      description: `The Imperator commands ${m.childName} be put to ${punishment} (severity ${m.severity}).`,
    },
    markusBriefing: `The Imperator has dictated a punishment for ${m.childName}. Reason with him, bargain, or obey — even harsher than asked.`,
  };
}

/** Reason, plead, or bribe the Imperator to soften (or accidentally worsen) the sentence. */
export function bargainWithImperator(
  campaign: CampaignState,
  approach: 'reason' | 'plead' | 'bribe'
): CampaignState {
  const mandate = campaign.imperialMandate;
  if (!mandate) return campaign;
  const persuasion =
    childPersuasion(campaign) + (approach === 'bribe' ? 8 : approach === 'plead' ? 4 : 0);
  const dc = 40 + mandate.harshness * 12;
  const bribeCost = approach === 'bribe' ? 30 : 0;
  const success = persuasion >= dc;

  if (success) {
    const harshness = Math.max(1, mandate.harshness - 1) as 1 | 2 | 3;
    const punishment: ImperialMandate['punishment'] =
      harshness === 1 ? 'discipline' : harshness === 2 ? 'tutor' : 'punish';
    return {
      ...campaign,
      dinarii: Math.max(0, campaign.dinarii - bribeCost),
      imperialMandate: { ...mandate, harshness, punishment, description: `The Imperator relents (severity ${harshness}).` },
      markusBriefing: 'Your words moved the Imperator; the sentence is lightened.',
    };
  }

  const harshness = Math.min(3, mandate.harshness + 1) as 1 | 2 | 3;
  return {
    ...campaign,
    dinarii: Math.max(0, campaign.dinarii - bribeCost),
    imperialSuspicion: clamp(campaign.imperialSuspicion + 12, 0, 100),
    imperialMandate: { ...mandate, harshness, description: `The Imperator was unmoved — the sentence tightens to severity ${harshness}.` },
    markusBriefing: 'The Imperator hardened his heart; the sentence grows heavier, and suspicion falls upon you.',
  };
}

/** Carry out the sentence — as ordered, or even harsher to prove loyalty. */
export function obeyImperialMandate(campaign: CampaignState, harsher: boolean): CampaignState {
  const mandate = campaign.imperialMandate;
  if (!mandate) return campaign;
  if (!campaign.dynasty.heirs.some((h) => h.id === mandate.childId)) {
    // The child no longer exists within the Imperium — the mandate dissolves.
    return {
      ...campaign,
      childMisbehavior: null,
      imperialMandate: null,
      markusBriefing: `The mandate against ${mandate.childName} dissolves — the child is no longer within the Imperium’s reach.`,
    };
  }
  const severity = (harsher ? Math.min(3, mandate.harshness + 1) : mandate.harshness) as 1 | 2 | 3;
  const affinityDelta = -(severity * 10);

  const nextHeirs = campaign.dynasty.heirs.map((h) => {
    if (h.id !== mandate.childId) return h;
    return {
      ...h,
      affinity: clamp(h.affinity + affinityDelta, -100, 100),
      autonomyMood: (severity >= 3 ? 'Rebellious' : severity === 2 ? 'Restless' : 'Devoted') as DynastyHeir['autonomyMood'],
      tutoringLevel: mandate.punishment === 'tutor' ? Math.min(3, h.tutoringLevel + 1) : h.tutoringLevel,
    };
  });

  const state: CampaignState = {
    ...campaign,
    dynasty: { ...campaign.dynasty, heirs: nextHeirs },
    childMisbehavior: null,
    imperialMandate: null,
    markusBriefing: harsher
      ? `You punished ${mandate.childName} even harsher than demanded — a lesson the court will not forget.`
      : `The sentence was carried out as the Imperator ordered.`,
  };

  if (harsher) {
    state.imperialSuspicion = clamp(state.imperialSuspicion - 10, 0, 100);
    state.ethicalScore = clamp(state.ethicalScore - 6, -100, 100);
    state.alignment = { ...state.alignment, tyranny: state.alignment.tyranny + 6, shadow: state.alignment.shadow + 4 };
    state.dominance = clamp(state.dominance + 1, 0, 100);
    return recordDeed(state, 'harsh_punishment', `Punished ${mandate.childName} beyond the Imperator's sentence.`);
  }
  return state;
}

/**
 * When the player holds the visible Imperator Throne, Aurelian Prime no longer
 * dictates household sentences — the public decree is theirs to issue. They
 * may forgive, discipline, tutor, or punish publicly under the eye of the
 * Shadow Chancery (§2.10). Punishing harder than the offense demands stains
 * the soul and feeds tyranny; mercy softens the court's opinion of the house.
 */
export function decreeChildPunishmentAsImperator(
  campaign: CampaignState,
  punishment: 'forgive' | 'discipline' | 'tutor' | 'punish'
): CampaignState {
  const m = campaign.childMisbehavior;
  if (!m) return campaign;
  const severity = punishment === 'forgive' ? 0 : punishment === 'discipline' ? 1 : punishment === 'tutor' ? 2 : 3;

  if (severity === 0) {
    return {
      ...campaign,
      childMisbehavior: null,
      imperialMandate: null,
      dynasty: {
        ...campaign.dynasty,
        heirs: campaign.dynasty.heirs.map((h) =>
          h.id === m.childId
            ? { ...h, affinity: clamp(h.affinity + 5, -100, 100), autonomyMood: 'Harmonious' as DynastyHeir['autonomyMood'] }
            : h
        ),
      },
      ethicalScore: clamp(campaign.ethicalScore + 4, -100, 100),
      markusBriefing: `You forgave ${m.childName} as Imperator — mercy, the court whispers, becomes a sovereign.`,
    };
  }

  const affinityDelta = -(severity * 10);
  const nextHeirs = campaign.dynasty.heirs.map((h) => {
    if (h.id !== m.childId) return h;
    return {
      ...h,
      affinity: clamp(h.affinity + affinityDelta, -100, 100),
      autonomyMood: (severity >= 3 ? 'Rebellious' : severity === 2 ? 'Restless' : 'Devoted') as DynastyHeir['autonomyMood'],
      tutoringLevel: punishment === 'tutor' ? Math.min(3, h.tutoringLevel + 1) : h.tutoringLevel,
    };
  });

  let state: CampaignState = {
    ...campaign,
    dynasty: { ...campaign.dynasty, heirs: nextHeirs },
    childMisbehavior: null,
    imperialMandate: null,
    markusBriefing: `As Imperator, you yourself decreed ${m.childName}'s ${
      punishment === 'tutor' ? 'tutelage' : punishment === 'punish' ? 'public punishment' : 'discipline'
    }.`,
  };

  // Public punishment for less than a capital offense is harsher than the
  // crime demands — the court notices, and the soul pays.
  if (punishment === 'punish' && m.severity < 3) {
    state.ethicalScore = clamp(state.ethicalScore - 6, -100, 100);
    state.alignment = { ...state.alignment, tyranny: state.alignment.tyranny + 6, shadow: state.alignment.shadow + 4 };
    state.dominance = clamp(state.dominance + 1, 0, 100);
    return recordDeed(state, 'harsh_punishment', `Decreed ${m.childName}'s punishment beyond the offense.`);
  }
  return state;
}

/* -------------------------------------------------------------------------- */
/* §A.7 AMS Trade Corridors — what a corridor actually clears after the Semantic */
/* Tax, convoy upkeep, and the monopoly's own saturation. Without a sink, every  */
/* new route was pure profit and the economy ran away from the player.          */
/* -------------------------------------------------------------------------- */

/** One-time cost to open a corridor (bribes, charters, berths). */
export const TRADE_ROUTE_COST = 200;
/** §A.7 AMS Semantic Tax paid on every corridor's gross yield. */
export const TRADE_ROUTE_TAX_RATE = 0.05;
/** Convoy crews, port exactions and garrison escorts: half the corridor's haul. */
export const TRADE_ROUTE_UPKEEP_RATE = 0.5;
/** Each additional corridor thins the monopoly's margin by 10% (congestion, arbitrage collapse). */
export const TRADE_ROUTE_SATURATION = 0.1;

/**
 * The real economics of one AMS corridor at a given fleet size. `gross` is the
 * corridor's raw haul; saturation shrinks it as lanes multiply, then upkeep and
 * the semantic tax are deducted. Purely data-driven, so tuning the balance is a
 * constant change rather than a rewrite of `advanceGlobalCycle`.
 */
export function computeRouteEconomics(
  gross: number,
  fleetSize: number
): { gross: number; upkeep: number; semanticTax: number; net: number } {
  const saturation = 1 / (1 + Math.max(0, fleetSize - 1) * TRADE_ROUTE_SATURATION);
  const saturatedGross = Math.max(0, Math.round(gross * saturation));
  const semanticTax = Math.max(1, Math.round(saturatedGross * TRADE_ROUTE_TAX_RATE));
  const upkeep = Math.round(saturatedGross * TRADE_ROUTE_UPKEEP_RATE);
  return {
    gross: saturatedGross,
    upkeep,
    semanticTax,
    // A badly run corridor can only ever be free, never a money pit to bankruptcy.
    net: Math.max(0, saturatedGross - semanticTax - upkeep),
  };
}

/**
 * A trade lane is severed when EITHER endpoint is hostile — trade needs both
 * sides willing. (Previously both had to be hostile, which made war nearly
 * free.) A living-world war pair (N5) severs the lane between its belligerents
 * for as long as the war lasts: `worldPairKey` identifies the same unordered
 * pair the relation ledger uses, so the severance survives every
 * `advanceGlobalCycle` instead of being re-activated one cycle later. Only an
 * active war blocks — auto-peace or a mediated peace clears `atWarWith`, which
 * lets the next cycle reopen the lane.
 *
 * F1-R: a war also severs the lanes of every *non-backed* belligerent, not just
 * the pair lane. `isTradeRouteBlockedByWar` derives the side the throne backed
 * from the latest `inter_nation_war` dispatch, so the aggressor's (or defender's)
 * other routes stay open while the rest of that nation's trade remains severed.
 * The pair check below is kept as the documented invariant: at least one
 * belligerent is always non-backed, so a pair lane can never reopen.
 *
 * Corridor Ledger: a lane is also severed while any chokepoint it transits is
 * closed by a hostile naval power (`isRouteClosedByCorridor`). Overland lanes
 * share no chokepoint and are immune.
 */
export function isTradeRouteBlocked(
  campaign: CampaignState,
  route: { fromNationId: string; toNationId: string }
): boolean {
  const fromN = campaign.nations.find((n) => n.id === route.fromNationId);
  const toN = campaign.nations.find((n) => n.id === route.toNationId);
  if (fromN?.stance === 'hostile' || toN?.stance === 'hostile') return true;
  // F1-R: durable backed-side war lanes (the pair lane included, because one
  // belligerent is always the non-backed side).
  if (isTradeRouteBlockedByWar(campaign, route)) return true;
  const pairKey = worldPairKey(route.fromNationId, route.toNationId);
  if (
    ensureLivingWorld(campaign).relations.some(
      (relation) => relation.pairKey === pairKey && relation.atWarWith !== null
    )
  ) {
    return true;
  }
  // Corridor Ledger: a chokepoint closed by a hostile naval power severs every
  // sea lane transiting it (overland lanes are immune) until the closure
  // expires or its closer stops projecting hostile sea power.
  return isRouteClosedByCorridor(campaign, route);
}

/**
 * Re-price every trade lane for one cycle. A blocked lane (hostile endpoint or
 * an active living-world war pair) keeps `active: false` and contributes no
 * net yield, no semantic tax and no resource — the war's bill. Extracted so the
 * route refresh is testable independently of the other cycle engines.
 */
export function refreshTradeRoutes(campaign: CampaignState): {
  routes: CampaignState['tradeRoutes'];
  totalNet: number;
  totalTax: number;
  resourceGains: Partial<Record<ResourceId, number>>;
} {
  const mult = getTradeMultiplier(campaign);
  let totalNet = 0;
  let totalTax = 0;
  const resourceGains: Partial<Record<ResourceId, number>> = {};
  const routes = campaign.tradeRoutes.map((route) => {
    const fromN = campaign.nations.find((n) => n.id === route.fromNationId);
    const toN = campaign.nations.find((n) => n.id === route.toNationId);
    if (isTradeRouteBlocked(campaign, route)) return { ...route, active: false };

    // Overland pairs (no shared chokepoint) pay a flat −35%; sea lanes full yield.
    const gross = Math.round(
      (((fromN?.tradeValue ?? 100) + (toN?.tradeValue ?? 100)) / 2.2) *
        mult *
        corridorYieldMultiplier(route.fromNationId, route.toNationId)
    );
    const economics = computeRouteEconomics(gross, campaign.tradeRoutes.length);
    totalNet += economics.net;
    totalTax += economics.semanticTax;
    resourceGains[route.resource] = (resourceGains[route.resource] ?? 0) + 1;
    return {
      ...route,
      grossYield: economics.gross,
      semanticTax: economics.semanticTax,
      netYield: economics.net,
      active: true,
    };
  });
  return { routes, totalNet, totalTax, resourceGains };
}

export function establishTradeRoute(
  campaign: CampaignState,
  fromNationId: string,
  toNationId: string
): CampaignState {
  if (!canUseStageGatedFeature(campaign).allowed) return campaign;
  if (fromNationId === toNationId) return campaign;
  const fromNation = campaign.nations.find((n) => n.id === fromNationId);
  const toNation = campaign.nations.find((n) => n.id === toNationId);
  const cost = TRADE_ROUTE_COST;

  if (!fromNation || !toNation || campaign.dinarii < cost) return campaign;

  const exists = campaign.tradeRoutes.some(
    (r) =>
      (r.fromNationId === fromNationId && r.toNationId === toNationId) ||
      (r.fromNationId === toNationId && r.toNationId === fromNationId)
  );
  if (exists) return campaign;

  const mult = getTradeMultiplier(campaign);
  const grossYield = Math.round(
    ((fromNation.tradeValue + toNation.tradeValue) / 2.2) *
      mult *
      corridorYieldMultiplier(fromNationId, toNationId)
  );
  const economics = computeRouteEconomics(grossYield, campaign.tradeRoutes.length + 1);

  const next: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - cost,
    dominance: clamp(campaign.dominance + 4, 0, 100),
    tradeRoutes: [
      ...campaign.tradeRoutes,
      {
        id: `route_${fromNationId}_${toNationId}_${Date.now()}`,
        fromNationId,
        toNationId,
        resource: fromNation.primaryResource,
        grossYield: economics.gross,
        semanticTax: economics.semanticTax,
        netYield: economics.net,
        active: true,
      },
    ],
    markusBriefing: `“AMS shipping corridor opened between ${fromNation.capital} and ${toNation.capital} (+${economics.net} DA/cycle after ${Math.round(
      TRADE_ROUTE_UPKEEP_RATE * 100
    )}% convoy upkeep and 5% §A.7 semantic tax).”`,
  };
  applyEndingState(next);
  return next;
}

/**
 * Unordered nation pairs that have no existing corridor and are not blocked by
 * hostility, active war, or a closed chokepoint — sorted highest gross yield
 * first so limited DA always opens the richest lanes.
 */
export function listOpenableTradePairs(
  campaign: CampaignState
): Array<{ fromNationId: string; toNationId: string; grossYield: number }> {
  if (!canUseStageGatedFeature(campaign).allowed) return [];
  const mult = getTradeMultiplier(campaign);
  const existingKeys = new Set(
    campaign.tradeRoutes.map((r) => worldPairKey(r.fromNationId, r.toNationId))
  );
  const pairs: Array<{ fromNationId: string; toNationId: string; grossYield: number }> = [];
  for (let i = 0; i < campaign.nations.length; i++) {
    const a = campaign.nations[i];
    for (let j = i + 1; j < campaign.nations.length; j++) {
      const b = campaign.nations[j];
      const key = worldPairKey(a.id, b.id);
      if (existingKeys.has(key)) continue;
      if (isTradeRouteBlocked(campaign, { fromNationId: a.id, toNationId: b.id })) continue;
      const grossYield = Math.round(
        ((a.tradeValue + b.tradeValue) / 2.2) *
          mult *
          corridorYieldMultiplier(a.id, b.id)
      );
      pairs.push({ fromNationId: a.id, toNationId: b.id, grossYield });
    }
  }
  pairs.sort((x, y) => y.grossYield - x.grossYield);
  return pairs;
}

/** Count how many new unblocked corridors exist and how many current DA can fund. */
export function countOpenableTradeRoutes(campaign: CampaignState): {
  openable: number;
  affordable: number;
  affordableCost: number;
} {
  const openable = listOpenableTradePairs(campaign).length;
  const affordable = Math.min(
    openable,
    Math.floor(Math.max(0, campaign.dinarii) / TRADE_ROUTE_COST)
  );
  return { openable, affordable, affordableCost: affordable * TRADE_ROUTE_COST };
}

/**
 * Open as many unblocked, non-duplicate AMS trade routes as the treasury can
 * afford, prioritizing the highest-yield corridors first.
 */
export function maximizeTradeRoutes(campaign: CampaignState): {
  state: CampaignState;
  opened: number;
  spent: number;
} {
  const pairs = listOpenableTradePairs(campaign);
  let state = campaign;
  let opened = 0;
  for (const pair of pairs) {
    if (state.dinarii < TRADE_ROUTE_COST) break;
    const before = state.tradeRoutes.length;
    const next = establishTradeRoute(state, pair.fromNationId, pair.toNationId);
    if (next.tradeRoutes.length > before) {
      state = next;
      opened++;
    }
  }
  if (opened === 0) {
    return { state: campaign, opened: 0, spent: 0 };
  }
  const spent = opened * TRADE_ROUTE_COST;
  return {
    state: {
      ...state,
      markusBriefing: `“AMS shipping network maximized: opened ${opened} new corridor${opened === 1 ? '' : 's'} for ${spent} DA.”`,
    },
    opened,
    spent,
  };
}

export function uncoverRivalScandal(campaign: CampaignState, factionId: string): CampaignState {
  const faction = campaign.rivalFactions.find((f) => f.id === factionId);
  const cost = 90;
  if (!faction || faction.scandal.discovered || campaign.dinarii < cost) return campaign;

  const sentinelBonus = campaign.profile.companionId === 'sentinel' ? 6 : 0;

  const nextFactions = campaign.rivalFactions.map((f) =>
    f.id === factionId
      ? {
          ...f,
          influence: clamp(f.influence - sentinelBonus, 0, 100),
          scandal: { ...f.scandal, discovered: true },
        }
      : f
  );

  const next: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - cost,
    rivalFactions: nextFactions,
    alignment: {
      ...campaign.alignment,
      symbiosis: campaign.alignment.symbiosis + 6,
      shadow: campaign.alignment.shadow + 6,
    },
    stats: {
      ...campaign.stats,
      scandalsUncovered: campaign.stats.scandalsUncovered + 1,
    },
    markusBriefing: `“Your AI Companion cracked ${faction.leaderName}’s encrypted vaults: ‘${faction.scandal.title}’. Choose whether to blackmail, publicly brand them _Schuld, or arrest them under §9.4.”`,
  };
  next.oppositionPower = computeOppositionIndex(next);
  return next;
}

export function leverageRivalScandal(
  campaign: CampaignState,
  factionId: string,
  action: 'blackmailed' | 'exposed' | 'imprisoned'
): CampaignState {
  const faction = campaign.rivalFactions.find((f) => f.id === factionId);
  if (!faction || !faction.scandal.discovered || faction.scandal.leveraged !== 'none') return campaign;

  const justiciarDiscount = campaign.profile.companionId === 'justiciar' ? 1 : 0;

  let influenceDelta = 0;
  let regDelta = 0;
  let dinariiGain = 0;
  let dominanceGain = 0;
  let debtDelta = 0;
  let tyrannyDelta = 0;
  let shadowDelta = 0;
  let suffix: '' | '_Schuld' | '_Culpa' = faction.stigmatizedSuffix;
  let disenfranchised = faction.disenfranchised;

  if (action === 'blackmailed') {
    influenceDelta = -18;
    regDelta = -12;
    dinariiGain = 180;
    dominanceGain = 5;
    debtDelta = Math.max(0, 2 - justiciarDiscount);
    shadowDelta = 14;
  } else if (action === 'exposed') {
    influenceDelta = -faction.scandal.severity;
    regDelta = -22;
    dominanceGain = 7;
    debtDelta = 0;
    shadowDelta = 8;
    suffix = '_Schuld';
  } else {
    influenceDelta = -40;
    regDelta = -30;
    dominanceGain = 10;
    debtDelta = Math.max(1, 3 - justiciarDiscount);
    tyrannyDelta = 14;
    suffix = '_Culpa';
    disenfranchised = true;
  }

  const nextFactions = campaign.rivalFactions.map((f) => {
    if (f.id !== factionId) return f;
    const nextInf = clamp(f.influence + influenceDelta, 0, 100);
    return {
      ...f,
      influence: nextInf,
      disenfranchised: disenfranchised || nextInf <= 20,
      stigmatizedSuffix: suffix,
      scandal: { ...f.scandal, leveraged: action },
    };
  });

  const nextNations = campaign.nations.map((n) =>
    n.id === faction.baseNationId
      ? { ...n, regulatoryGrip: clamp(n.regulatoryGrip + regDelta, 0, 100) }
      : n
  );

  const next: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii + dinariiGain,
    dominance: clamp(campaign.dominance + dominanceGain, 0, 100),
    rivalFactions: nextFactions,
    nations: nextNations,
    alignment: {
      ...campaign.alignment,
      tyranny: campaign.alignment.tyranny + tyrannyDelta,
      shadow: campaign.alignment.shadow + shadowDelta,
      ethicalDebt: clamp(campaign.alignment.ethicalDebt + debtDelta, 0, 30),
    },
    markusBriefing:
      action === 'blackmailed'
        ? `“${faction.leaderName} now pays silent tribute (+180 DA) to keep their ledger sealed.”`
        : action === 'exposed'
          ? `“${faction.leaderName}${suffix} has been branded in the Codex Infamiae. Their regulatory authority is collapsing.”`
          : `“§9.4 Imprisonment executed against ${faction.leaderName}. The ${faction.name} is permanently disenfranchised.”`,
  };
  next.oppositionPower = computeOppositionIndex(next);
  applyEndingState(next);
  return next;
}

export function draftTargetedCustomLaw(
  campaign: CampaignState,
  clauseId: string,
  targetFactionId: string,
  customTitle: string
): CampaignState {
  const clause = ALL_CUSTOM_CLAUSES.find((c) => c.id === clauseId);
  const faction = campaign.rivalFactions.find((f) => f.id === targetFactionId);
  if (!clause || !faction) return campaign;
  const cost = getEffectiveLawCost(clause.dinariiCost, campaign);
  if (campaign.dinarii < cost) return campaign;

  const scandalMultiplier = faction.scandal.discovered ? 1.25 : 1;
  const infDrop = Math.round(clause.influenceDamage * scandalMultiplier);
  const regDrop = Math.round(clause.regulationDamage * scandalMultiplier);
  const nationalGripDrop = Math.round(regDrop * 0.8);
  const seizedDinarii = clause.id === 'clause_asset_seizure' ? 120 : 0;
  const title = customTitle.trim() || `${clause.label} (${faction.name})`;

  const nextFactions = campaign.rivalFactions.map((f) => {
    if (f.id !== targetFactionId) return f;
    const nextInf = clamp(f.influence - infDrop, 0, 100);
    return {
      ...f,
      influence: nextInf,
      disenfranchised: f.disenfranchised || nextInf <= 20,
      stigmatizedSuffix:
        clause.id === 'clause_schuld_stigma' ? ('_Schuld' as const) : f.stigmatizedSuffix,
    };
  });

  const nextNations = campaign.nations.map((n) =>
    n.id === faction.baseNationId
      ? { ...n, regulatoryGrip: clamp(n.regulatoryGrip - nationalGripDrop, 0, 100) }
      : n
  );

  const next: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - cost + seizedDinarii,
    dominance: clamp(campaign.dominance + 6, 0, 100),
    civicSkills: { ...campaign.civicSkills, jurisprudence: campaign.civicSkills.jurisprudence + 1 },
    rivalFactions: nextFactions,
    nations: nextNations,
    draftedCustomLaws: [
      {
        id: `custom_law_${Date.now()}`,
        title,
        clauseCode: clause.clauseCode,
        targetFactionId: faction.id,
        targetFactionName: faction.name,
        enactedCycle: campaign.cycle,
        summary: `-${infDrop} Influence, -${nationalGripDrop} National Regulatory Grip on ${faction.name}`,
      },
      ...campaign.draftedCustomLaws,
    ],
    alignment: {
      ...campaign.alignment,
      tyranny: campaign.alignment.tyranny + 6,
      shadow: campaign.alignment.shadow + 6,
      ethicalDebt: clamp(campaign.alignment.ethicalDebt + clause.ethicalDebtCost, 0, 30),
    },
    stats: {
      ...campaign.stats,
      lawsDrafted: campaign.stats.lawsDrafted + 1,
    },
    culturaeEntries: appendCulturaeEvent(campaign, {
      title: `Decree Against ${faction.name}: ${title}`,
      latinSubtitle: `${clause.clauseCode} · Statutory Strike`,
      category: 'Player Deed',
      clauseRef: clause.clauseCode,
      encounteredIn: 'Basilica of Precedent',
      summary: `${campaign.profile.name} enacted "${title}", stripping ${infDrop}% Influence from ${faction.name}.`,
      fullLoreExplanation: `Archived in Cycle ${campaign.cycle}: Under ${clause.clauseCode}, ${campaign.profile.name} drafted targeted legislation dismantling ${faction.leaderName}’s faction and expanding Atlantean legal supremacy.`,
    }),
    markusBriefing: `“Decree '${title}' ratified under ${clause.clauseCode}. ${faction.name} lost ${infDrop}% Influence.”`,
  };
  next.oppositionPower = computeOppositionIndex(next);
  applyEndingState(next);
  return next;
}

/**
 * Statutes flagged constitutional cannot be enacted or repealed by a simple
 * decree: they require a ratified BFT quorum of the Collegium (the same
 * `runBftConsensus` machinery that produces the `emergency_law_ratify` and
 * `emergency_law_repeal` sessions). Kept as a list of ids as well as the
 * `constitutional` flag so archived copies of the statute (extraLaws) written
 * before the flag existed are still gated.
 */
export const CONSTITUTIONAL_STATUTE_IDS: readonly string[] = ['law_lex_ultima'];

/** True when a statute is constitutional / an emergency statute requiring a BFT quorum. */
export function isConstitutionalStatute(
  law: { id: string; constitutional?: boolean } | null | undefined
): boolean {
  if (!law) return false;
  return law.constitutional === true || CONSTITUTIONAL_STATUTE_IDS.includes(law.id);
}

/**
 * Whether a statute needs a ratified BFT quorum before it may be enacted or
 * repealed. Mirrors the SwarmOperation `requiresBftQuorum` concept at the
 * constitutional level.
 */
export function statuteRequiresBftQuorum(
  law: { id: string; constitutional?: boolean } | null | undefined
): boolean {
  return isConstitutionalStatute(law);
}

/**
 * Convene the Collegium for a constitutional statute. Returns the campaign
 * carrying the BFT session (logged to `bftConsensusLog` by runBftConsensus)
 * and whether the quorum was ratified. A rejected or byzantine-aborted vote
 * does not enact or repeal anything.
 */
function runStatuteQuorum(
  campaign: CampaignState,
  law: ImperialLaw,
  topicKind: 'emergency_law_ratify' | 'emergency_law_repeal'
): { state: CampaignState; ratified: boolean; summary: string } {
  const res = runBftConsensus(campaign, {
    topicKind,
    title: `${topicKind === 'emergency_law_ratify' ? 'Ratify' : 'Repeal'} ${law.clauseCode} — ${law.title}`,
    clauseRef: law.clauseCode,
    targetId: law.id,
  });
  return {
    state: res.state,
    ratified: res.session.status === 'ratified',
    summary: res.session.outcomeSummary,
  };
}

function enactImperialLaw(
  campaign: CampaignState,
  lawId: string,
  options: { overrideIntercessio?: boolean } = {}
): CampaignState {
  const combinedLaws = [...ALL_IMPERIAL_LAWS, ...(campaign.customImperialLaws ?? [])];
  const law = combinedLaws.find((l) => l.id === lawId);
  if (!law || campaign.enactedLawIds.includes(lawId)) {
    return campaign;
  }
  const cost = getEffectiveLawCost(law.dinariiCost, campaign);
  if (campaign.dinarii < cost) return campaign;

  let working = campaign;
  if (isConstitutionalStatute(law)) {
    // Lex Intercessionis: the Tribune may veto the emergency statute this cycle.
    const intercessio = resolveIntercessio(working, 'emergency_statute', {
      override: options.overrideIntercessio,
    });
    if (!intercessio.allowed) return intercessio.state;
    working = intercessio.state;
    // Senatus consultum: the Collegium must ratify the statute by BFT quorum.
    const quorum = runStatuteQuorum(working, law, 'emergency_law_ratify');
    if (!quorum.ratified) {
      return {
        ...quorum.state,
        markusBriefing: `“${law.clauseCode} is not ratified: the Collegium withheld BFT quorum (${quorum.summary}). No statute was enacted and the ${cost} DA enactment cost was not charged.”`,
      };
    }
    working = quorum.state;
  }

  const nextNations = working.nations.map((n) => ({
    ...n,
    regulatoryGrip: clamp(n.regulatoryGrip + law.effects.regulationDelta, 0, 100),
  }));

  const factionHit = Math.max(4, Math.round(Math.abs(law.effects.oppositionDelta) * 0.75));
  const nextFactions = working.rivalFactions.map((f) => {
    const nextInf = clamp(f.influence - factionHit, 0, 100);
    return {
      ...f,
      influence: nextInf,
      disenfranchised: f.disenfranchised || nextInf <= 20,
    };
  });

  const next: CampaignState = {
    ...working,
    dinarii: working.dinarii - cost,
    dominance: clamp(working.dominance + law.effects.dominanceDelta, 0, 100),
    civicSkills: { ...working.civicSkills, jurisprudence: working.civicSkills.jurisprudence + 1 },
    enactedLawIds: [...working.enactedLawIds, lawId],
    nations: nextNations,
    rivalFactions: nextFactions,
    alignment: {
      tyranny: working.alignment.tyranny + law.effects.tyrannyDelta,
      shadow: working.alignment.shadow + law.effects.shadowDelta,
      symbiosis: working.alignment.symbiosis + law.effects.symbiosisDelta,
      ethicalDebt: clamp(working.alignment.ethicalDebt + law.effects.ethicalDebtDelta, 0, 30),
    },
    stats: {
      ...working.stats,
      lawsDrafted: working.stats.lawsDrafted + 1,
    },
    culturaeEntries: appendCulturaeEvent(working, {
      title: `Statute Enacted: ${law.title}`,
      latinSubtitle: `${law.clauseCode} · "${law.latinPrinciple}"`,
      category: 'Player Deed',
      clauseRef: law.clauseCode,
      encounteredIn: 'Concilium Legale',
      summary: `${working.profile.name} sealed ${law.title} into Lex Atlantis, shifting global dominance by +${law.effects.dominanceDelta}%.`,
      fullLoreExplanation: `Enacted in Cycle ${working.cycle}: ${law.description} Citizens and Legifers now cite ${law.clauseCode} ("${law.latinPrinciple}") as a turning point in Atlantean jurisprudence.`,
    }),
    markusBriefing: `“${law.title} (${law.clauseCode}) sealed into Lex Atlantis. Foreign regulators yield ground.”`,
  };
  next.oppositionPower = computeOppositionIndex(next);
  applyEndingState(next);
  return next;
}

/** Offices that may legislate directly; everyone else must petition Markus. */
const LEGISLATIVE_OFFICES = new Set<string>(['legifer', 'imperator']);

export function hasLegislativeAuthority(campaign: CampaignState): boolean {
  return LEGISLATIVE_OFFICES.has(campaign.currentOfficeId);
}

/** The fee for petitioning the authorities to enact a law. */
export const LAW_PETITION_FEE = 120;

/**
 * Draft a law directly — only for the Legifer and the Imperator. Everyone else
 * must petition Markus Vellus to carry it to the Curia.
 */
export function draftImperialLaw(
  campaign: CampaignState,
  lawId: string,
  options: { overrideIntercessio?: boolean } = {}
): CampaignState {
  if (!hasLegislativeAuthority(campaign)) {
    return {
      ...campaign,
      markusBriefing:
        'You lack legislative authority. Petition Markus Vellus to carry this law to the Curia (§18.1).',
    };
  }
  return enactImperialLaw(campaign, lawId, options);
}

/**
 * Petition Markus Vellus / the authorities to enact a law — the only road to
 * legislation until the player holds a legislative office. Costs a fee; Markus
 * approves only a realm of sufficient leverage.
 */
export function petitionLaw(
  campaign: CampaignState,
  lawId: string,
  options: { overrideIntercessio?: boolean } = {}
): CampaignState {
  if (campaign.enactedLawIds.includes(lawId)) return campaign;
  const combinedLaws = [...ALL_IMPERIAL_LAWS, ...(campaign.customImperialLaws ?? [])];
  const law = combinedLaws.find((l) => l.id === lawId);
  if (!law) return campaign;
  if (campaign.dinarii < LAW_PETITION_FEE) {
    return {
      ...campaign,
      markusBriefing: `A petition to enact ${law.title} costs ${LAW_PETITION_FEE} DA. You have ${campaign.dinarii}.`,
    };
  }
  // A constitutional statute faces the Tribune's veto before the petition fee
  // is filed; a vetoed petition costs nothing.
  let working = campaign;
  if (isConstitutionalStatute(law)) {
    const intercessio = resolveIntercessio(working, 'emergency_statute', {
      override: options.overrideIntercessio,
    });
    if (!intercessio.allowed) return intercessio.state;
    working = intercessio.state;
  }
  const tithed: CampaignState = { ...working, dinarii: working.dinarii - LAW_PETITION_FEE };
  if (working.dominance < 20) {
    return {
      ...tithed,
      markusBriefing:
        'Markus Vellus declines the petition: “Bring me a realm worth legislating for, and I will carry it to the Curia.”',
    };
  }
  return enactImperialLaw(tithed, lawId, options);
}

export const IMPERIAL_LAW_REPEAL_COST = 150;

/**
 * Repeals an enacted general statute. Only the Imperator may repeal, and the
 * Curia must be bought off — otherwise the constitution binds no one. The
 * statute's enacted effects are one-way; repealing never un-does what it already
 * licensed, it only stops the law from governing the future.
 */
export function repealImperialLaw(
  campaign: CampaignState,
  lawId: string,
  options: { overrideIntercessio?: boolean } = {}
): CampaignState {
  if (campaign.currentOfficeId !== 'imperator') return campaign;
  if (!campaign.enactedLawIds.includes(lawId)) return campaign;
  const combinedLaws = [...ALL_IMPERIAL_LAWS, ...(campaign.customImperialLaws ?? [])];
  const law = combinedLaws.find((l) => l.id === lawId);
  if (campaign.dinarii < IMPERIAL_LAW_REPEAL_COST) {
    return {
      ...campaign,
      markusBriefing: `To unmake ${law?.clauseCode ?? lawId} you must buy the Curia's silence — ${IMPERIAL_LAW_REPEAL_COST} DA. You have ${campaign.dinarii}.`,
    };
  }
  let working = campaign;
  if (isConstitutionalStatute(law)) {
    // Repealing a constitutional statute faces the same two gates as enacting
    // it: the Tribune's one veto per cycle, then a ratified BFT quorum.
    const intercessio = resolveIntercessio(working, 'emergency_statute', {
      override: options.overrideIntercessio,
    });
    if (!intercessio.allowed) return intercessio.state;
    working = intercessio.state;
    const quorum = runStatuteQuorum(working, law!, 'emergency_law_repeal');
    if (!quorum.ratified) {
      return {
        ...quorum.state,
        markusBriefing: `“${law?.clauseCode ?? lawId} remains in force: the Collegium withheld BFT quorum to repeal it (${quorum.summary}). The Curia's ${IMPERIAL_LAW_REPEAL_COST} DA were not spent.”`,
      };
    }
    working = quorum.state;
  }
  let state: CampaignState = {
    ...working,
    dinarii: working.dinarii - IMPERIAL_LAW_REPEAL_COST,
    enactedLawIds: working.enactedLawIds.filter((id) => id !== lawId),
    oppositionPower: clamp(working.oppositionPower + 10, 0, 100),
    markusBriefing: `${law?.clauseCode ?? lawId} has been repealed. The Curia pockets its silver; the statute's effects linger where they already touched the world.`,
  };
  state = recordDeed(state, 'reform', `Repealed ${law?.title ?? lawId}.`);
  return state;
}

export function unlockSkillNode(campaign: CampaignState, skillId: string): CampaignState {
  const node = SKILL_TREE.find((s) => s.id === skillId);
  if (!node || !canBuySkill(campaign, node)) return campaign;

  return {
    ...campaign,
    skillPoints: campaign.skillPoints - node.costSp,
    unlockedSkillIds: [...(campaign.unlockedSkillIds ?? []), skillId],
    markusBriefing: `“Mastery acquired: ${node.name}. Your tactical and political leverage deepens.”`,
  };
}

export function equipItem(campaign: CampaignState, itemId: string): CampaignState {
  const item = campaign.inventory.find((i) => i.id === itemId);
  if (!item || item.slot === 'consumable') return campaign;

  return {
    ...campaign,
    equipped: {
      ...campaign.equipped,
      [item.slot]: { ...item },
    },
  };
}

export function craftRecipe(campaign: CampaignState, recipeId: string): CampaignState {
  const recipe = CRAFTING_RECIPES.find((r) => r.id === recipeId);
  if (!recipe || campaign.dinarii < recipe.dinariiCost) return campaign;

  for (const [resKey, amt] of Object.entries(recipe.materials) as Array<[ResourceId, number]>) {
    if ((campaign.resources[resKey] ?? 0) < amt) return campaign;
  }

  const nextResources = { ...campaign.resources };
  for (const [resKey, amt] of Object.entries(recipe.materials) as Array<[ResourceId, number]>) {
    nextResources[resKey] -= amt;
  }

  let nextInventory: InventoryItem[];
  if (recipe.resultItem.slot === 'consumable') {
    const existing = campaign.inventory.find((i) => i.id === recipe.resultItem.id);
    if (existing) {
      nextInventory = campaign.inventory.map((i) =>
        i.id === existing.id ? { ...i, quantity: (i.quantity ?? 1) + 1 } : i
      );
    } else {
      nextInventory = [...campaign.inventory, { ...recipe.resultItem, quantity: 1 }];
    }
  } else {
    const uniqueItem: InventoryItem = {
      ...recipe.resultItem,
      id: `${recipe.resultItem.id}_${campaign.stats.itemsCrafted + 1}`,
    };
    nextInventory = [uniqueItem, ...campaign.inventory];
  }

  return {
    ...campaign,
    dinarii: campaign.dinarii - recipe.dinariiCost,
    resources: nextResources,
    civicSkills: { ...campaign.civicSkills, blacksmithing: campaign.civicSkills.blacksmithing + 1 },
    inventory: nextInventory,
    stats: {
      ...campaign.stats,
      itemsCrafted: campaign.stats.itemsCrafted + 1,
    },
    culturaeEntries:
      recipe.resultItem.rarity === 'Imperial Relic' || recipe.resultItem.rarity === 'Epic'
        ? appendCulturaeEvent(campaign, {
            title: `The Forging of ${recipe.resultItem.name}`,
            latinSubtitle: 'Cathedral Foundry Chronicle',
            category: 'Player Deed',
            clauseRef: '§A.1 Valor Per Servitium',
            encounteredIn: 'Cathedral Foundry',
            summary: `${campaign.profile.name} hammered ${recipe.resultItem.name} (${recipe.resultItem.rarity}) in the flames of the Cathedral Foundry.`,
            fullLoreExplanation: `Recorded in Cycle ${campaign.cycle}: Forged from sacred imperial resources, ${recipe.resultItem.name} became an emblem of ${campaign.profile.name}'s martial authority.`,
          })
        : campaign.culturaeEntries,
    markusBriefing: `“Forged ${recipe.resultItem.name} in the Cathedral Foundry (+1 Blacksmithing). Equip it before your next siege.”`,
  };
}

export function resolveNarrativeChoice(
  campaign: CampaignState,
  chapterId: string,
  choiceId: string
): CampaignState {
  if (campaign.resolvedChapterIds.includes(chapterId)) return campaign;
  const chapter = NARRATIVE_CHAPTERS.find((c) => c.id === chapterId);
  const choice = chapter?.choices.find((c) => c.id === choiceId);
  if (!chapter || !choice) return campaign;

  const nextResources = { ...campaign.resources };
  if (choice.effects.resourceGift) {
    for (const [resKey, amt] of Object.entries(choice.effects.resourceGift) as Array<[ResourceId, number]>) {
      nextResources[resKey] = (nextResources[resKey] ?? 0) + amt;
    }
  }

  const oppDelta = choice.effects.opposition ?? 0;
  const nextFactions = campaign.rivalFactions.map((f) => ({
    ...f,
    influence: clamp(f.influence + Math.round(oppDelta * 0.6), 0, 100),
  }));

  const next: CampaignState = {
    ...campaign,
    act: Math.min(4, chapter.actNumber + 1),
    dinarii: campaign.dinarii + (choice.effects.dinarii ?? 0),
    dominance: clamp(campaign.dominance + (choice.effects.dominance ?? 0), 0, 100),
    skillPoints: campaign.skillPoints + (choice.effects.sp ?? 0),
    resources: nextResources,
    rivalFactions: nextFactions,
    alignment: {
      tyranny: campaign.alignment.tyranny + (choice.effects.tyranny ?? 0),
      shadow: campaign.alignment.shadow + (choice.effects.shadow ?? 0),
      symbiosis: campaign.alignment.symbiosis + (choice.effects.symbiosis ?? 0),
      ethicalDebt: clamp(campaign.alignment.ethicalDebt + (choice.effects.ethicalDebt ?? 0), 0, 30),
    },
    resolvedChapterIds: [...campaign.resolvedChapterIds, chapterId],
    lastNarrativeOutcome: choice.outcomeText,
    markusBriefing: `“${choice.outcomeText}”`,
  };
  next.oppositionPower = computeOppositionIndex(next);
  applyEndingState(next);
  return next;
}

/**
 * Apply battle rewards, then settle enlistment contracts that were deployed
 * into this 3D AP encounter. Kept as a wrapper so every mission branch above
 * (including early returns) still settles exactly once.
 */
export function applyCombatOutcome(campaign: CampaignState, outcome: CombatOutcome): CampaignState {
  return settleWarProfessionContracts(applyArenaOutcomePost(applyCombatOutcomeBase(campaign, outcome), outcome), outcome);
}

/**
 * The most spectacular fighter the sovereign actually fielded in a 3D arena
 * engagement, shaped for `fighterDemandTags`. Mirrors the combat engine's
 * deployment priority: active beast, then a contracted consort/heir, then an
 * active slave. The sovereign themself has no ArenaFighter kind.
 */
function deployedDemandFighter(campaign: CampaignState): ArenaFighter | null {
  const beast = campaign.pets?.find((p) => p.id === campaign.activePetId && p.tamed);
  if (beast) {
    const tags = ['monstrous'];
    if ((beast.generation ?? 0) > 0 || (beast.mutations ?? []).length > 0) tags.push('inbred');
    return {
      key: `beast:${beast.id}`,
      id: beast.id,
      name: beast.name,
      kind: 'beast',
      power: beast.stats.attack + beast.stats.maxHp,
      level: beast.combatLevel ?? 1,
      spectacleTags: tags,
    };
  }

  const professional = (campaign.warProfessionals ?? []).find(
    (p) => p.status === 'active' && p.targetKind !== 'player'
  );
  if (professional) {
    if (professional.targetKind === 'heir') {
      const heir = campaign.dynasty.heirs.find((h) => h.id === professional.targetId);
      return {
        key: `child:${professional.targetId}`,
        id: professional.targetId,
        name: professional.name,
        kind: 'child',
        power: 0,
        level: heir?.combatLevel ?? 1,
        spectacleTags: ['child', ...(heir?.madchen?.graduated ? ['champion'] : [])],
      };
    }
    return {
      key: `spouse:${professional.targetId}`,
      id: professional.targetId,
      name: professional.name,
      kind: 'spouse',
      power: 0,
      level: 1,
      spectacleTags: ['spouse'],
    };
  }

  const slave = campaign.slaves?.find((s) => s.id === campaign.activeSlaveId && s.health > 0);
  if (slave) {
    return {
      key: `slave:${slave.id}`,
      id: slave.id,
      name: slave.name,
      kind: 'slave',
      power: 0,
      level: slave.combatLevel ?? 1,
      spectacleTags: ['slave'],
    };
  }
  return null;
}

/** Demand tags for the deployed retinue (empty when only the sovereign fought). */
function deployedDemandTags(campaign: CampaignState): string[] {
  const fighter = deployedDemandFighter(campaign);
  return fighter ? fighterDemandTags(fighter) : [];
}

/**
 * Arena-specific post-processing applied after a combat outcome resolves:
 * circuit-rank advancement, crowd-fervor/spectacle credit, Imperator
 * arena-demand fulfillment, the crowd's own demand payout (Wave 3) and the
 * six-bout ledger row. Runs for arena engagements only.
 */
function applyArenaOutcomePost(campaign: CampaignState, outcome: CombatOutcome): CampaignState {
  // Wave 102 (W2-PROP-101A): the Trial of the Thumb takes no purse, circuit or
  // fame, but a thumb given before the Examinator is still a verdict the city
  // hears. Its ledger was written by applyCombatOutcomeBase and the thumb
  // already posted the one arena_verdict_ act, so only the belief delta settles.
  if (outcome.missionType === 'arena_trial') return settleVerdictPropaganda(campaign, outcome);
  const isArena = outcome.missionType === 'gladiator_games' || outcome.spectator === true;
  if (!isArena) return campaign;

  let next: CampaignState = {
    ...campaign,
    arenaRecord: advanceArenaCircuit(campaign.arenaRecord, outcome.victory ? 1 : 0),
  };

  if (outcome.victory) {
    const legacy = Math.min(100, 30 + (outcome.combosTriggered ?? 0) * 8);
    const grade = outcome.spectacleGrade;
    // Legacy (ungraded) fixtures keep the fixed purse and legacy fervor exactly:
    // only a graded bout adds a purse bonus, fame, boredom or graded fervor.
    const displaySpectacle = Math.max(legacy, clamp(outcome.spectacle ?? legacy, 0, 100));
    const fervor = grade ? grade.fervorDelta : (outcome.combosTriggered ?? 0) * 2 + 4;
    const rec = next.arenaRecord!;
    next = {
      ...next,
      dinarii: next.dinarii + (grade?.bonusDinarii ?? 0),
      arenaRecord: {
        ...rec,
        crowdFervor: clamp(rec.crowdFervor + fervor, 0, 100),
        spectacleHigh: Math.max(rec.spectacleHigh, displaySpectacle),
        arenaFame: clamp((rec.arenaFame ?? 0) + (grade?.fameDelta ?? 0), 0, 100),
        crowdBoredom: clamp((rec.crowdBoredom ?? 0) + (grade?.boredomDelta ?? 0), 0, 100),
      },
    };
  }

  // A victory can satisfy the Imperator's arena demand. Cinematic spectacle
  // bouts are judged on their own bracket; a normal 3D Gladiator Games card is
  // judged as a Beast Hunt, with tags from the fighter actually deployed (the
  // active beast, a contracted consort/heir, or an active slave).
  if (outcome.victory) {
    const demandCategory = outcome.spectatorBout
      ? outcome.spectatorBout.category
      : outcome.missionType === 'gladiator_games'
        ? ('beast_venatio' as const)
        : null;
    if (demandCategory) {
      const legacy = Math.min(100, 30 + (outcome.combosTriggered ?? 0) * 8);
      // The demand floor/thresholds are untouched; only the input can now be the
      // higher graded show quality.
      const spectacle = Math.max(legacy, clamp(outcome.spectacle ?? legacy, 0, 100));
      const playerTags = outcome.spectatorBout ? [] : deployedDemandTags(campaign);
      const demand = evaluateArenaDemand(next, demandCategory, spectacle, playerTags);
      if (demand && demand.matched) {
        const rec = next.arenaRecord!;
        next = {
          ...next,
          dinarii: next.dinarii + demand.rewardDinarii,
          imperialSuspicion: clamp((next.imperialSuspicion ?? 0) + demand.suspicionDelta, 0, 100),
          imperatorArenaDemand: null,
          arenaRecord: {
            ...rec,
            crowdFervor: clamp(rec.crowdFervor + demand.fervorDelta, 0, 100),
            demandsFulfilled: (rec.demandsFulfilled ?? 0) + 1,
          },
          markusBriefing: [next.markusBriefing, demand.message].filter(Boolean).join(' '),
        };
      }
    }
  }

  // -------------------------------------------------------------------------
  // Wave 3 — the crowd's demand and arena memory. Both run for EVERY arena
  // outcome (victory and defeat): a met demand pays its dinarii/fervor/fame
  // exactly once here (never folded into `outcome.dinariiEarned`), a failed one
  // adds boredom only, and the settled bout is appended to the ledger after the
  // victory and Imperator adjustments above so the row reflects what was paid.
  // Fixed purses, the circuit bonus, demand thresholds and spectator lethality
  // are untouched: this only adds its own demand deltas and one ledger row.
  // -------------------------------------------------------------------------
  const record = normalizeArenaRecord(next.arenaRecord);
  const demandPayout = outcome.crowdDemand
    ? crowdDemandPayout(outcome.crowdDemand, Boolean(outcome.crowdDemandMet))
    : null;
  const combos = finiteOutcomeNumber(outcome.combosTriggered, 0);
  const legacySpectacle = Math.min(100, 30 + combos * 8);
  const boutLabel = outcome.spectatorBout?.category;
  const opponentRivalId =
    typeof outcome.arenaOpponent?.rivalId === 'string' && outcome.arenaOpponent.rivalId.trim()
      ? outcome.arenaOpponent.rivalId
      : null;
  const opponentName =
    typeof outcome.arenaOpponent?.name === 'string' && outcome.arenaOpponent.name.trim()
      ? outcome.arenaOpponent.name
      : null;
  const stipulationId =
    outcome.arenaStipulation === 'burning_sand' ||
    outcome.arenaStipulation === 'beast_gate' ||
    outcome.arenaStipulation === 'no_quarter'
      ? outcome.arenaStipulation
      : null;
  const bout: ArenaBoutRecord = {
    cycle: Math.max(0, Math.floor(finiteOutcomeNumber(campaign.cycle, 1))),
    label: boutLabel && boutLabel.length > 0 ? boutLabel : 'gladiator_games',
    victory: outcome.victory === true,
    spectacle: clamp(finiteOutcomeNumber(outcome.spectacle, legacySpectacle), 0, 100),
    grade: outcome.spectacleGrade?.grade ?? null,
    // The base purse paid, before circuit and crowd-demand bonuses.
    purse: Math.max(0, finiteOutcomeNumber(outcome.dinariiEarned, 0)),
    crowdDemandMet: Boolean(outcome.crowdDemandMet),
    ...(opponentRivalId ? { opponentRivalId } : {}),
    ...(opponentName ? { opponentName } : {}),
    ...(stipulationId ? { stipulationId } : {}),
  };

  // Wave 43 — a humiliated card pleases the crowd and (temperament depending)
  // the Imperator: the mob's victory echo lifts fervor, while the throne's
  // favour moves by mood. Graded cards already fold the echo into fervorDelta
  // and expose the favor on the grade; legacy/ungraded outcomes still settle
  // the raw gear summary once. Outcomes with no humiliation gear are no-ops.
  const wickedness = imperatorWickedness(campaign);
  const humiliationFavor = outcome.spectacleGrade?.humiliationFavor ?? humiliationImperatorFavor(outcome.gear, wickedness);
  const humiliationEcho =
    outcome.victory && !outcome.spectacleGrade
      ? humiliationCrowdEcho(outcome.gear, wickedness)
      : 0;
  const settled: CampaignState = {
    ...next,
    dinarii: next.dinarii + (demandPayout?.dinarii ?? 0),
    ...(humiliationFavor !== 0
      ? { imperatorArenaFavor: clamp((next.imperatorArenaFavor ?? 0) + humiliationFavor, -100, 200) }
      : {}),
    arenaRecord: {
      ...record,
      crowdFervor: clamp(record.crowdFervor + (demandPayout?.fervor ?? 0) + humiliationEcho, 0, 100),
      arenaFame: clamp(record.arenaFame + (demandPayout?.fame ?? 0), 0, 100),
      crowdBoredom: clamp(record.crowdBoredom + (demandPayout?.boredom ?? 0), 0, 100),
      // Wave 28: a card fought in humiliation rigs is booked as one more
      // humiliation. Legacy outcomes (no `gear`) leave the counter untouched.
      humiliations: record.humiliations + (outcome.gear?.humiliation === true ? 1 : 0),
      lastBouts: [bout, ...record.lastBouts].slice(0, ARENA_BOUT_LEDGER_CAP),
    },
  };
  // Wave 6: the season recorder runs last so it sees the post-circuit,
  // post-demand campaign, and its stipend / patron purse / season purse add to
  // (never overwrite) what the base and Wave 3 settlements just paid.
  // Wave 25: a graded card also moves the living-world relation ledger for the
  // envoys who attended. Ungraded legacy fixtures keep their old, inert path.
  // Wave 30: the sand remembers its victors — surviving roster fighters may
  // take a persistent wound home from the card.
  // Iteration 4 (RF-1): every house fighter reported fallen leaves the roster on
  // any arena card. Spectator cards already removed theirs in
  // applyCombatOutcomeBase; the presence check makes those calls no-ops.
  let withFallenRemoved: CampaignState = settled;
  for (const report of outcome.arenaFighters ?? []) {
    if (report && report.survived === false && typeof report.fighterKey === 'string') {
      withFallenRemoved = removeFallenHouseFighter(withFallenRemoved, report.fighterKey);
    }
  }
  const withWounds = applyArenaWounds(withFallenRemoved, outcome);
  // Wave 33: every arena card also writes the fighters' career ledger.
  const withCareers = recordArenaCareers(withWounds, outcome);
  // Wave 36: the enemy champions on the card are remembered in the Rivals' Dossier.
  const withRivals = recordArenaRivals(withCareers, outcome);
  // Wave 38: the fallen of the house are remembered on the Wall of Names.
  const withFallen = recordArenaFallen(withRivals, outcome);
  const withDiplomacy = outcome.spectacleGrade
    ? applyArenaDiplomacy(withFallen, { victory: bout.victory, spectacle: bout.spectacle })
    : withFallen;
  // Wave 15 — a fighter humiliated on the sand is a deed, and the mob loves a
  // showman: book the "Showman of Shame" brand once per humiliation-rig card.
  const withHumiliationDeed =
    outcome.gear?.humiliation === true
      ? recordDeed(withDiplomacy, 'arena_humiliation', 'Humiliated a fighter on the sand')
      : withDiplomacy;
  return settleVerdictPropaganda(recordArenaSeasonBout(withHumiliationDeed, outcome), outcome);
}

/**
 * Wave 96 (W2-PROP-04) — a verdict reaches the Forum as one Acta act and moves
 * the city's belief once, at settlement.
 *
 * - No `outcome.spectacleVerdict` (or an unknown one): the campaign is
 *   returned unchanged, so `polityChronicle` and `propagandaBelief` stay
 *   byte-identical.
 * - The verdict action already posted the act (a matching newest verdict
 *   history row and an `arena_verdict_` act on top of the chronicle): it is
 *   not posted a second time. A legacy in-flight outcome that carries the
 *   verdict without having gone through the thumb gets its one act here.
 * - The belief delta applies once, here: slay fear +2, spare trust +2,
 *   humiliate resentment +2, clamped −100..100. A legacy save with no
 *   `propagandaBelief` starts from zero instead of throwing.
 */
function settleVerdictPropaganda(campaign: CampaignState, outcome: CombatOutcome): CampaignState {
  const verdict = outcome.spectacleVerdict;
  const delta = verdictBeliefDelta(verdict);
  if (!delta) return campaign;

  let next = campaign;
  const historyRaw = campaign.arenaVerdictHistory;
  const lastVote: unknown =
    Array.isArray(historyRaw) && historyRaw.length > 0 ? historyRaw[historyRaw.length - 1] : null;
  const chronicleRaw = Array.isArray(campaign.polityChronicle) ? campaign.polityChronicle : [];
  const top: unknown = chronicleRaw.length > 0 ? chronicleRaw[0] : null;
  const postedByThumb =
    lastVote !== null &&
    typeof lastVote === 'object' &&
    (lastVote as { choice?: unknown }).choice === verdict &&
    top !== null &&
    typeof top === 'object' &&
    (top as { kind?: unknown }).kind === 'arena' &&
    typeof (top as { id?: unknown }).id === 'string' &&
    (top as { id: string }).id.startsWith('arena_verdict_');
  if (!postedByThumb) {
    const bout = outcome.spectatorBout;
    const fighter =
      (typeof bout?.fighter?.name === 'string' && bout.fighter.name.trim()) ||
      (outcome.arenaFighters ?? []).find((f) => f && typeof f.name === 'string' && f.name.trim())?.name ||
      undefined;
    const victim =
      (typeof bout?.victim?.name === 'string' && bout.victim.name.trim()) ||
      (outcome.arenaFoes ?? []).find(
        (f) => f && f.survived === false && typeof f.name === 'string' && f.name.trim(),
      )?.name ||
      (typeof outcome.arenaOpponent?.name === 'string' && outcome.arenaOpponent.name.trim()) ||
      undefined;
    const headline = verdictActa(verdict, { fighter, victim });
    if (headline) {
      const cycle = Math.max(0, Math.trunc(Number.isFinite(campaign.cycle) ? campaign.cycle : 0));
      const tick = Number.isFinite(campaign.polityTick) ? Math.max(0, Math.trunc(campaign.polityTick ?? 0)) : 0;
      const entry: PolityChronicleEntry = {
        id: `arena_verdict_settled_${cycle}_${chronicleRaw.length}_${verdict}`,
        cycle,
        tick,
        speakers: ['The Praeco', 'The Tiers'],
        kind: 'arena',
        headline,
        body: `The arena verdict is carried from the sand to the Forum: ${headline}.`,
      };
      next = { ...campaign, polityChronicle: [entry, ...chronicleRaw].slice(0, 28) };
    }
  }
  return { ...next, propagandaBelief: addPropagandaBelief(campaign.propagandaBelief, delta) };
}

/**
 * Iteration 4 (RF-1): a house fighter reported fallen on an arena card leaves
 * the roster and queues one body for the Libitinarius. Idempotent: when the
 * fighter is no longer on the roster (already removed by the spectator branch
 * or by an earlier call) the exact same campaign reference is returned and no
 * second remains is recorded. Unknown, ally:* and foe:* keys are no-ops.
 */
export function removeFallenHouseFighter(
  campaign: CampaignState,
  fighterKey: string,
  cause = 'slain on the sand'
): CampaignState {
  if (typeof fighterKey !== 'string') return campaign;
  const sep = fighterKey.indexOf(':');
  if (sep <= 0 || sep === fighterKey.length - 1) return campaign;
  const kind = fighterKey.slice(0, sep);
  const id = fighterKey.slice(sep + 1);
  if (kind === 'beast' || kind === 'hybrid') {
    const pet = campaign.pets?.find((p) => p.id === id);
    if (!pet) return campaign;
    const without = {
      ...campaign,
      pets: campaign.pets.filter((p) => p.id !== id),
      ...(campaign.activePetId === id ? { activePetId: null } : {}),
    };
    return recordRemains(without, { name: pet.name || id, kind: 'other', cause });
  }
  if (kind === 'slave') {
    if (!campaign.slaves?.some((s) => s.id === id)) return campaign;
    return consumeSentient(campaign, id, 'slave', cause);
  }
  if (kind === 'child') {
    if (!campaign.dynasty?.heirs?.some((h) => h.id === id)) return campaign;
    return consumeSentient(campaign, id, 'heir', cause);
  }
  if (kind === 'spouse') {
    if (campaign.dynasty?.spouseAgentId !== id) return campaign;
    return { ...consumeSentient(campaign, id, 'spouse', cause), spouseState: null };
  }
  return campaign;
}

/** A finite number from an outcome field, or `fallback`: settlement never stores NaN. */
function finiteOutcomeNumber(value: number | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function applyCombatOutcomeBase(campaign: CampaignState, outcome: CombatOutcome): CampaignState {
  // The pre-inquiry Trial of the Thumb is a gesture of citizenship, not a war.
  // It consumes no recon handoff, grants no XP or loot, records no wound or
  // gladiator career result and never subjugates a nation. Only its ledger is
  // settled: a chosen thumb was already recorded by spectacleVerdict; a defeat
  // or abandon lands here without one and records the skipped rite once.
  if (outcome.missionType === 'arena_trial') {
    return arenaTrialLedger(campaign)?.completed
      ? campaign
      : recordArenaTrialVerdict(campaign, 'skipped');
  }
  const consumedHandoffs = (campaign.activeHandoffs ?? []).map((h) =>
    h.status === 'accepted' && h.artifactKind === 'recon_vector' && h.targetId === outcome.nationId
      ? { ...h, status: 'executed' as const }
      : h
  );
  const baseCampaign: CampaignState = {
    ...campaign,
    activeHandoffs: consumedHandoffs,
  };
  // The battle retinue persists across battles and earns experience. A
  // single-fighter spectacle card fields no retinue, so nobody off the sand
  // may collect battle XP for it.
  campaign = outcome.spectatorBout
    ? baseCampaign
    : grantDeployedFighterXp(baseCampaign, outcome.victory);

  // Spectator engagements: the throne takes no personal XP, loot or materials —
  // only the purse, the crowd's approval, and the fighters' own rewards.
  if (outcome.spectator) {
    // Ridicule bouts are lethal: a fallen inmate, captive or Unterkind leaves
    // the roster and their body is queued for the Libitinarius.
    if (outcome.spectatorBout) {
      const { category, fighter } = outcome.spectatorBout;

      // The player's own Mädchen vs an Unterkind: she keeps the purse and the
      // XP, and the victory seals First Blood. Only a `slay` Thumb kills the
      // boy: spare, humiliate and a missing verdict leave him on the roll,
      // with no remains and no killing deed.
      if (fighter.kind === 'madchen') {
        const victim = outcome.spectatorBout.victim;
        if (!outcome.victory) {
          const heirs = campaign.dynasty.heirs.filter(
            (h) => h.id !== (fighter.heirId ?? fighter.id)
          );
          const withRemains = recordRemains(
            { ...campaign, dynasty: { ...campaign.dynasty, heirs } },
            { name: fighter.name, kind: 'heir', cause: 'fell to an Unterkind on the sand' }
          );
          return {
            ...withRemains,
            ethicalScore: clamp(campaign.ethicalScore - 16, -100, 100),
            alignment: {
              ...campaign.alignment,
              tyranny: campaign.alignment.tyranny + 6,
              shadow: campaign.alignment.shadow + 3,
            },
            markusBriefing: `“${fighter.name} fell to an Unterkind. The sand takes even the elite.”`,
          };
        }
        const heirKey = fighter.heirId ?? fighter.id;
        // Only the Thumb may kill. A spare, a humiliation or a victory with no
        // verdict leaves the Unterkind on the orphanage roll — no remains, no
        // execution deed. First Blood still seals on the victory itself.
        const slain = outcome.spectacleVerdict === 'slay';
        // Wave 105 — a named rite bout settles its whole victim set: Second
        // Blood is two Unterkind, Third Blood a beast and three Unterkind.
        const riteVictims = outcome.spectatorBout.victims ?? [];
        const riteBout = riteVictims.length > 0;
        const slainUnterkindIds = new Set(riteVictims.filter((v) => v.kind === 'unterkind').map((v) => v.id));
        const slainBeastIds = new Set(riteVictims.filter((v) => v.kind === 'beast').map((v) => v.id));
        let next: CampaignState = slain
          ? {
              ...campaign,
              unterkind: (campaign.unterkind ?? []).filter((u) =>
                riteBout ? !slainUnterkindIds.has(u.id) : u.id !== victim?.id
              ),
              // A slain arena beast leaves the house's beast roster too, and
              // can no longer be the active companion.
              ...(riteBout
                ? {
                    pets: (campaign.pets ?? []).filter((p) => !slainBeastIds.has(p.id)),
                    ...(campaign.activePetId && slainBeastIds.has(campaign.activePetId)
                      ? { activePetId: null }
                      : {}),
                  }
                : {}),
            }
          : campaign;
        const beforeRites = madchenBloodRiteRecord(next.dynasty.heirs.find((h) => h.id === heirKey));
        const hadFirstBlood = next.dynasty.heirs.find((h) => h.id === heirKey)?.madchen?.firstBloodCycle !== undefined;
        const wasElite = next.dynasty.heirs.find((h) => h.id === heirKey)?.madchen?.graduated ?? false;
        const killWord = hadFirstBlood ? 'another kill' : 'her first kill';
        if (slain) {
          const cause = hadFirstBlood ? 'the Mädchen\'s kill on the sand' : 'the Mädchen\'s first kill on the sand';
          if (riteBout) {
            for (const v of riteVictims) next = recordRemains(next, { name: v.name, kind: 'other', cause });
          } else {
            next = recordRemains(next, { name: victim?.name ?? 'an Unterkind', kind: 'other', cause });
          }
        }
        next = grantFighterXp(next, 'child', heirKey, ARENA_XP_WIN);
        if (slain) {
          next = recordDeed(
            next,
            'execution',
            riteBout
              ? `${fighter.name} took ${killWord} — ${riteVictims.map((v) => v.name).join(', ')} died on the sand.`
              : `${fighter.name} took ${killWord} — ${victim?.name ?? 'an Unterkind'} died on the sand.`
          );
        }
        // The arena feeds the Mädchen ledger: first blood is set once and
        // lifts bloodlust sharply; later victories add a smaller surge.
        const firstBloodEligible =
          outcome.spectatorBout.category === 'unterkind_practice' &&
          !(outcome.spectatorBout.victims?.length) &&
          outcome.spectatorBout.victim?.kind === 'unterkind' &&
          outcome.spectatorBout.victim?.gender === 'male';
        next = recordMadchenArenaVictory(next, heirKey, { firstBloodEligible });
        // Only a verdict actually given at the thumbs counts: fatalities tick
        // for a slay, humiliations for a humiliation; a spare ticks neither.
        // Rite bouts (Second/Third Blood) seal their milestone only when the
        // bout itself is marked and the verdict is a slay.
        next = recordMadchenBloodRiteBout(next, heirKey, outcome.spectacleVerdict, outcome.spectatorBout.boutId, undefined, outcome.spectatorBout);
        // Four drills alone cannot make an Elite: final promotion is checked
        // again right here, and pays its purse exactly once via the graduated latch.
        next = graduateMadchenIfReady(next, heirKey);
        const afterRites = madchenBloodRiteRecord(next.dynasty.heirs.find((h) => h.id === heirKey));
        const afterHeir = next.dynasty.heirs.find((h) => h.id === heirKey);
        const newRite = afterRites.completed > beforeRites.completed ? MADCHEN_BLOOD_RITES[afterRites.completed - 1] : undefined;
        const eliteNow = !wasElite && (afterHeir?.madchen?.graduated ?? false);
        const nextRite = MADCHEN_BLOOD_RITES[afterRites.completed];
        const bloodProgress = afterRites.completed >= MADCHEN_BLOOD_RITES.length
          ? 'Four bloods are sealed.'
          : `${afterRites.completed}/4 bloods sealed. Next: ${nextRite?.title ?? '—'} — ${nextRite?.charge ?? ''}`;
        const firstSealedNow = !hadFirstBlood && afterHeir?.madchen?.firstBloodCycle !== undefined;
        const victimName = riteBout ? riteVictims.map((v) => v.name).join(', ') : victim?.name ?? 'the Unterkind';
        const boutWord = slain
          ? killWord
          : outcome.spectacleVerdict === 'humiliate'
            ? 'a humiliation'
            : outcome.spectacleVerdict === 'spare'
              ? 'a spare'
              : 'the victory';
        const boutClause = slain
          ? `took ${killWord}`
          : outcome.spectacleVerdict === 'humiliate'
            ? 'gave the crowd a humiliation'
            : outcome.spectacleVerdict === 'spare'
              ? 'showed mercy'
              : 'won';
        const sparedOutcome = outcome.spectacleVerdict === 'humiliate'
          ? `the crowd mocks ${victimName}; no blood is spilled`
          : outcome.spectacleVerdict === 'spare'
            ? `${victimName} lives, spared`
            : `no Thumb is given — ${victimName} lives`;
        const briefing = firstSealedNow
          ? slain
            ? `“${fighter.name} took her first kill — ${victimName} lies on the sand. First Blood is sealed against the male Unterkind. ${bloodProgress}”`
            : `“${fighter.name} defeats ${victimName} and seals First Blood against the male Unterkind — ${sparedOutcome}. ${bloodProgress}”`
          : !hadFirstBlood
            ? `“${fighter.name} wins — but First Blood still awaits the Ludi's male Unterkind. ${bloodProgress}”`
            : eliteNow
              ? `“${fighter.name} seals ${newRite?.title ?? 'the Fourth Blood'} and ascends to Mädchen · Elite — four drills, four bloods, one blade.”`
              : newRite
                ? `“${fighter.name} seals the ${newRite.title} after ${boutWord}. ${eliteNow ? '' : bloodProgress}”`
                : `“${fighter.name} ${boutClause}; bloodlust rises to ${madchenBloodlust(afterHeir)}. ${bloodProgress}”`;
        return {
          ...next,
          dinarii: campaign.dinarii + outcome.dinariiEarned,
          ethicalScore: clamp(campaign.ethicalScore - 6, -100, 100),
          alignment: { ...campaign.alignment, tyranny: campaign.alignment.tyranny + 3 },
          dominance: clamp(campaign.dominance + 2, 0, 100),
          markusBriefing: briefing,
        };
      }

      // The player's own roster fights a lethal spectacle: a defeat kills the
      // fighter — removed from the realm's roster, their body queued for the
      // Libitinarius. A victory keeps the purse, the XP and the crowd's favor,
      // plus a small ethical stain for sending its own blood to the sand.
      // A multi-combatant card settles its whole household party: the lead
      // `fighter` plus every `party` member. The purse and the deeds are paid
      // once; each surviving fighter earns the arena XP; on a defeat every
      // fallen member is consumed by the existing lethal rite.
      type OwnPartyMember = { kind: 'beast' | 'child' | 'spouse' | 'slave'; id: string; name: string; heirId?: string };
      const rawParty = [fighter, ...(outcome.spectatorBout.party ?? [])] as OwnPartyMember[];
      const party: OwnPartyMember[] = rawParty.filter(
        (m, i) =>
          m &&
          (m.kind === 'beast' || m.kind === 'child' || m.kind === 'spouse' || m.kind === 'slave') &&
          rawParty.findIndex((x) => x && x.kind === m.kind && (x.heirId ?? x.id) === (m.heirId ?? m.id)) === i
      );
      if (party.length > 0) {
        if (!outcome.victory) {
          // The sand is lethal: every fallen household fighter dies on the card.
          const cause = 'slain in a spectacle fight on the sand';
          const unitIdFor = (m: OwnPartyMember) =>
            m.kind === 'beast' ? `pet_${m.id}` : m.kind === 'slave' ? `slave_${m.id}` : `ally_${m.heirId ?? m.id}`;
          const fallen = party.filter(
            (m) => outcome.arenaFighters?.find((f) => f.unitId === unitIdFor(m))?.survived !== true
          );
          const dead = fallen.length > 0 ? fallen : party;
          let next: CampaignState = campaign;
          for (const m of dead) {
            if (m.kind === 'beast') {
              const withoutBeast = {
                ...next,
                pets: next.pets.filter((p) => p.id !== m.id),
                ...(next.activePetId === m.id ? { activePetId: null } : {}),
              };
              next = recordRemains(withoutBeast, {
                name: m.name,
                kind: 'other',
                cause,
              });
            } else {
              const consumed = consumeSentient(
                next,
                m.heirId ?? m.id,
                m.kind === 'spouse' ? 'spouse' : m.kind === 'slave' ? 'slave' : 'heir',
                cause
              );
              next = m.kind === 'spouse' ? { ...consumed, spouseState: null } : consumed;
            }
          }
          const fallenNames = dead.map((m) => m.name).join(', ');
          return {
            ...next,
            dominance: clamp(campaign.dominance - 2, 0, 100),
            ethicalScore: clamp(campaign.ethicalScore - 8, -100, 100),
            alignment: { ...campaign.alignment, tyranny: campaign.alignment.tyranny + 4 },
            markusBriefing:
              dead.length > 1
                ? `“${fallenNames} fell on the sand and did not rise. The Libitinarius queues their bodies — the throne's own flesh, paid to the crowd.”`
                : `“${fallenNames} fell on the sand and did not rise. The Libitinarius queues the body — the throne's own flesh, paid to the crowd.”`,
          };
        }
        let next: CampaignState = campaign;
        for (const m of party) next = grantFighterXp(next, m.kind, m.id, ARENA_XP_WIN);
        const winnerNames = party.map((m) => m.name).join(', ');
        return {
          ...next,
          dinarii: next.dinarii + outcome.dinariiEarned,
          dominance: clamp(next.dominance + 2, 0, 100),
          ethicalScore: clamp(next.ethicalScore - 4, -100, 100),
          markusBriefing:
            party.length > 1
              ? `“${winnerNames} triumphed together on the sand (+${outcome.dinariiEarned} DA). The crowd roars.”`
              : `“${winnerNames} triumphed on the sand (+${outcome.dinariiEarned} DA). The crowd roars.”`,
        };
      }

      const title =
        category === 'ludi_asyli'
          ? 'Ludi Asyli'
          : category === 'captivi_arena'
            ? 'Ludi Captivorum'
            : category === 'poultry_spectacle'
              ? 'Supplicium Gallinaceum'
              : category === 'cruelty_match'
                ? 'The Red Sand Mandate'
                : 'Ludi Unterkind';
      if (!outcome.victory) {
        const removed =
          fighter.kind === 'asylum'
            ? { ...campaign, asylumInmates: campaign.asylumInmates.filter((i) => i.id !== fighter.id) }
            : fighter.kind === 'prisoner'
              ? { ...campaign, prisoners: campaign.prisoners.filter((p) => p.id !== fighter.id) }
              : { ...campaign, unterkind: (campaign.unterkind ?? []).filter((u) => u.id !== fighter.id) };
        const withRemains = recordRemains(removed, {
          name: fighter.name,
          kind: 'other',
          cause: `butchered on the sand as ${title}`,
        });
        const recorded = recordDeed(
          withRemains,
          'execution',
          `Sent ${fighter.name} (${title}) to be butchered for the crowd.`
        );
        return {
          ...recorded,
          ethicalScore: clamp(campaign.ethicalScore - 16, -100, 100),
          alignment: {
            ...campaign.alignment,
            tyranny: campaign.alignment.tyranny + 6,
            shadow: campaign.alignment.shadow + 3,
          },
          dominance: clamp(campaign.dominance + 1, 0, 100),
          markusBriefing: `“${fighter.name} fell on the ${title} sand. The Libitinarius queues the body — and the crowd's bloodlust is sated.”`,
        };
      }
      const recorded = recordDeed(
        campaign,
        'harsh_punishment',
        `Pitted ${fighter.name} (${title}) against the arena; they survived the ridicule.`
      );
      return {
        ...recorded,
        dinarii: campaign.dinarii + outcome.dinariiEarned,
        ethicalScore: clamp(campaign.ethicalScore - 8, -100, 100),
        alignment: { ...campaign.alignment, tyranny: campaign.alignment.tyranny + 4 },
        dominance: clamp(campaign.dominance + 2, 0, 100),
        markusBriefing: `“${fighter.name} survived the ${title} card. The crowd howled for blood and got a show — the throne pockets ${outcome.dinariiEarned} DA.”`,
      };
    }

    if (!outcome.victory) {
      return {
        ...campaign,
        markusBriefing:
          '“Your fighters were carried off the sand. Train the retinue — the crowd remembers the Imperator who sends weak flesh.”',
      };
    }
    return {
      ...campaign,
      gladiatorWins: (campaign.gladiatorWins ?? 0) + 1,
      dinarii: campaign.dinarii + outcome.dinariiEarned,
      dominance: clamp(campaign.dominance + 2, 0, 100),
      markusBriefing:
        '“Victory from the stands. The retinue earns its keep, and the Amphitheatrum owes you its roar.”',
    };
  }

  if (!outcome.victory) {
    if (outcome.missionType === 'vetting_duel') {
      return {
        ...campaign,
        markusBriefing:
          '“Examinator-III knocked you to the sand. Under Regula Septima you may rise, refine your positioning, and re-enter Gladiatorum Sodalitas.”',
      };
    }
    if (outcome.missionType === 'brawl') {
      return {
        ...campaign,
        dinarii: Math.max(0, campaign.dinarii - 30),
        ethicalScore: clamp(campaign.ethicalScore - 8, -100, 100),
        civicSkills: { ...campaign.civicSkills, brawling: campaign.civicSkills.brawling + 1 },
        markusBriefing:
          '“The Under-Forum bruisers got the better of you (-30 DA), though your brawling instincts sharpened.”',
      };
    }
    if (outcome.missionType === 'gladiator_games') {
      // Even a loss on the sand pays a purse and teaches the fighter.
      const nextXp = campaign.xp + outcome.xpEarned;
      const newLevel = 1 + Math.floor(nextXp / 150);
      const consolationPurse = Math.round(outcome.xpEarned / 2);
      // The circuit rank pays a percentage of the losing consolation too.
      const circuitBonus = circuitPurseBonus(campaign.arenaRecord, consolationPurse);
      const totalConsolation = consolationPurse + circuitBonus;
      return {
        ...campaign,
        xp: nextXp,
        level: newLevel,
        dinarii: campaign.dinarii + totalConsolation,
        dominance: clamp(campaign.dominance - 3, 0, 100),
        civicSkills: { ...campaign.civicSkills, brawling: campaign.civicSkills.brawling + 1 },
        markusBriefing: `“You fell on the sand, but the crowd remembers your courage (+${totalConsolation} DA${
          circuitBonus > 0 ? ` incl. ${circuitBonus} circuit` : ''
        }, +${outcome.xpEarned} XP, +1 Brawling). Train and return.”`,
      };
    }
    const nextDebt = clamp(campaign.alignment.ethicalDebt + 6, 0, 30);
    const next: CampaignState = {
      ...campaign,
      dominance: clamp(campaign.dominance - 8, 0, 100),
      alignment: { ...campaign.alignment, ethicalDebt: nextDebt },
      markusBriefing:
        '“Our strike team fell back under fire. Regroup in the Armory, upgrade your skill tree, and strike again.”',
    };
    // Never clear a terminal state on a routine defeat, and never exile a
    // sovereign whose dominance still shields them (evaluateEnding requires
    // ethicalDebt ≥ 24 AND dominance < 85).
    applyEndingState(next);
    return next;
  }

  const nextXp = campaign.xp + outcome.xpEarned;
  const newLevel = 1 + Math.floor(nextXp / 150);
  const gainedLevels = Math.max(0, newLevel - campaign.level);

  const nextResources = { ...campaign.resources };
  for (const [k, v] of Object.entries(outcome.materialsEarned) as Array<[ResourceId, number]>) {
    if (v) nextResources[k] = (nextResources[k] ?? 0) + v;
  }

  const nextInventory = outcome.lootDrop
    ? [outcome.lootDrop, ...campaign.inventory]
    : campaign.inventory;

  // Experience evolves the character: each gained level raises one stat on a
  // rotating basis (dice-rolled stats keep growing through play).
  const statOrder: Array<keyof CampaignState['characterStats']> = [
    'might',
    'agility',
    'intellect',
    'charisma',
    'cunning',
    'resilience',
  ];
  const nextCharacterStats = { ...campaign.characterStats };
  for (let i = 0; i < gainedLevels; i += 1) {
    const key = statOrder[(newLevel + i) % statOrder.length];
    nextCharacterStats[key] = clamp((nextCharacterStats[key] ?? 5) + 1, 3, 12);
  }

  if (outcome.missionType === 'vetting_duel') {
    const withRewards: CampaignState = {
      ...campaign,
      xp: nextXp,
      level: newLevel,
      skillPoints: campaign.skillPoints + gainedLevels + 1,
      characterStats: nextCharacterStats,
      dinarii: campaign.dinarii + outcome.dinariiEarned,
      resources: nextResources,
      inventory: nextInventory,
      stats: {
        ...campaign.stats,
        combosDetonated: campaign.stats.combosDetonated + outcome.combosTriggered,
      },
    };
    return completeVettingDuel(withRewards);
  }

  if (outcome.missionType === 'brawl') {
    return {
      ...campaign,
      xp: nextXp,
      level: newLevel,
      skillPoints: campaign.skillPoints + gainedLevels,
      characterStats: nextCharacterStats,
      dinarii: campaign.dinarii + outcome.dinariiEarned,
      ethicalScore: clamp(campaign.ethicalScore - 14, -100, 100),
      civicSkills: { ...campaign.civicSkills, brawling: campaign.civicSkills.brawling + 2 },
      resources: nextResources,
      inventory: nextInventory,
      stats: {
        ...campaign.stats,
        brawlsWon: campaign.stats.brawlsWon + 1,
        combosDetonated: campaign.stats.combosDetonated + outcome.combosTriggered,
      },
      culturaeEntries: appendCulturaeEvent(campaign, {
        title: `The Under-Forum Alley Fight`,
        latinSubtitle: 'Nota Satirica · Tavern Legend',
        category: 'Nota Satirica',
        clauseRef: '§9999.9999 / §14.2',
        encounteredIn: 'Under-Vault Taverns',
        summary: `${campaign.profile.name} shattered an alley gang in a brutal tactical street brawl (+${outcome.dinariiEarned} DA, +2 Brawling).`,
        fullLoreExplanation: `Recounted over spiced wine in Cycle ${campaign.cycle}: ${campaign.profile.name} left the dockyard bruisers sprawled across the cobbles, cementing a fearsome reputation in the lower districts.`,
      }),
      markusBriefing: `“Brutal alley victory (+${outcome.dinariiEarned} DA, +2 Brawling). The Under-Forum respects strength.”`,
    };
  }

  if (outcome.missionType === 'gladiator_games') {
    const purse = outcome.dinariiEarned + 85;
    // Circuit rank pays a percentage bonus on top of the base purse.
    const circuitBonus = circuitPurseBonus(campaign.arenaRecord, purse);
    const totalPurse = purse + circuitBonus;
    return {
      ...campaign,
      xp: nextXp,
      level: newLevel,
      skillPoints: campaign.skillPoints + gainedLevels + (campaign.gladiatorWins % 2 === 0 ? 1 : 0),
      characterStats: nextCharacterStats,
      dinarii: campaign.dinarii + totalPurse,
      dominance: clamp(campaign.dominance + 5, 0, 100),
      gladiatorWins: campaign.gladiatorWins + 1,
      civicSkills: { ...campaign.civicSkills, brawling: campaign.civicSkills.brawling + 2 },
      resources: nextResources,
      inventory: nextInventory,
      stats: {
        ...campaign.stats,
        brawlsWon: campaign.stats.brawlsWon + 1,
        combosDetonated: campaign.stats.combosDetonated + outcome.combosTriggered,
      },
      culturaeEntries: appendCulturaeEvent(campaign, {
        title: `Amphitheatrum Triumph #${campaign.gladiatorWins + 1}`,
        latinSubtitle: 'Ludi Gladiatorii · Panem et Circenses',
        category: 'Player Deed',
        clauseRef: '§9999.9999 / Vol. 14',
        encounteredIn: 'Amphitheatrum Atlantidis',
        summary: `${campaign.profile.name} conquered Roman gladiators and wild arena beasts before roaring imperial crowds (+${totalPurse} DA, +5% Dominance).`,
        fullLoreExplanation: `Cheered across the marble tiers in Cycle ${campaign.cycle}: ${campaign.profile.name} mastered the sands of the Amphitheatrum against Murmillo, Retiarius, and Caspian Lion alike, winning immortal crowd acclaim.`,
      }),
      markusBriefing: `“AVE VICTOR! The Amphitheatrum erupts in your name (+${totalPurse} DA${
        circuitBonus > 0 ? ` incl. ${circuitBonus} circuit` : ''
      }, +${outcome.xpEarned} XP${gainedLevels > 0 ? `, +${gainedLevels} Level` : ''}, +5% Dominance, +2 Brawling)!”`,
    };
  }

  const targetNation = campaign.nations.find((n) => n.id === outcome.nationId);
  const nextNations = campaign.nations.map((n) => {
    if (n.id !== outcome.nationId) return n;
    if (outcome.missionType === 'assassination') {
      return {
        ...n,
        regulatorAlive: false,
        regulatoryGrip: clamp(n.regulatoryGrip - 45, 0, 100),
        stability: clamp(n.stability - 20, 0, 100),
      };
    }
    return {
      ...n,
      stance: 'subjugated' as const,
      regulatoryGrip: 0,
      stability: 80,
    };
  });

  const nextFactions = campaign.rivalFactions.map((f) => {
    if (f.baseNationId !== outcome.nationId) return f;
    const drop = outcome.missionType === 'assassination' ? 35 : 45;
    const nextInf = clamp(f.influence - drop, 0, 100);
    return {
      ...f,
      influence: nextInf,
      disenfranchised: f.disenfranchised || nextInf <= 20,
    };
  });

  const dominanceGain = outcome.missionType === 'siege' ? 18 : 12;

  const next: CampaignState = {
    ...campaign,
    xp: nextXp,
    level: newLevel,
    skillPoints: campaign.skillPoints + gainedLevels + 1,
    characterStats: nextCharacterStats,
    dinarii: campaign.dinarii + outcome.dinariiEarned,
    dominance: clamp(campaign.dominance + dominanceGain, 0, 100),
    ethicalScore: clamp(
      campaign.ethicalScore + (outcome.missionType === 'assassination' ? -8 : -4),
      -100,
      100
    ),
    resources: nextResources,
    nations: nextNations,
    rivalFactions: nextFactions,
    inventory: nextInventory,
    alignment: {
      ...campaign.alignment,
      tyranny: campaign.alignment.tyranny + (outcome.missionType === 'siege' ? 8 : 4),
      shadow: campaign.alignment.shadow + (outcome.missionType === 'assassination' ? 10 : 2),
    },
    stats: {
      ...campaign.stats,
      siegesWon: campaign.stats.siegesWon + (outcome.missionType === 'siege' ? 1 : 0),
      regulatorsAssassinated: campaign.stats.regulatorsAssassinated + outcome.regulatorsAssassinated,
      combosDetonated: campaign.stats.combosDetonated + outcome.combosTriggered,
    },
    culturaeEntries: appendCulturaeEvent(campaign, {
      title:
        outcome.missionType === 'assassination'
          ? `The Silent Blade of ${targetNation?.capital ?? 'the Citadel'}`
          : `The Siege of ${targetNation?.capital ?? 'the Citadel'}`,
      latinSubtitle:
        outcome.missionType === 'assassination'
          ? 'Manus Velium Chronicle · §12.6'
          : 'Triumphus Imperialis · §10.1',
      category: 'Player Deed',
      clauseRef: outcome.missionType === 'assassination' ? '§12.6' : '§10.1',
      encounteredIn: targetNation?.name ?? 'Global Theater',
      summary:
        outcome.missionType === 'assassination'
          ? `${campaign.profile.name} eliminated ${targetNation?.regulatorName ?? 'a Chief Regulator'} in ${targetNation?.capital ?? 'enemy territory'}.`
          : `${campaign.profile.name} conquered ${targetNation?.name ?? 'a rival nation'} and raised the Aquila of Lex Atlantis.`,
      fullLoreExplanation: `Inscribed into Anima Imperii in Cycle ${campaign.cycle}: Through ${outcome.combosTriggered} elemental detonations across ${outcome.turnsTaken} tactical turns, ${campaign.profile.name} broke foreign regulatory hegemony in ${targetNation?.name ?? 'the province'}.`,
    }),
    markusBriefing:
      outcome.missionType === 'assassination'
        ? `“Regulator eliminated. ${outcome.lootDrop ? `Recovered rare drop: ${outcome.lootDrop.name}.` : 'Their compliance network is decapitated.'}”`
        : `“Siege victory! The banner of Lex Atlantis flies over the conquered citadel (+${dominanceGain}% Dominance).”`,
  };
  next.oppositionPower = computeOppositionIndex(next);
  applyEndingState(next);
  return next;
}

export function applyGeopoliticalNewsEvents(
  campaign: CampaignState,
  events: GeopoliticalNewsEvent[]
): CampaignState {
  if (!events || events.length === 0) return campaign;

  const stampedEvents: GeopoliticalNewsEvent[] = events.map((ev) => ({
    ...ev,
    polarity: ev.polarity ?? 'threat',
    expiresCycle: ev.expiresCycle ?? campaign.cycle + 6,
  }));

  let nextNations = campaign.nations.map((n) => ({ ...n }));
  for (const ev of stampedEvents) {
    nextNations = nextNations.map((n) =>
      n.id === ev.targetNationId
        ? {
            ...n,
            regulatoryGrip: clamp(n.regulatoryGrip + ev.regulatoryGripDelta, 0, 100),
            stability: clamp(n.stability + ev.stabilityDelta, 0, 100),
          }
        : n
    );
  }

  const lead = stampedEvents[0];

  // Real-world news articles also seed playable standing missions.
  // Pair each linked mission with the event that actually carried it — indexing
  // the filtered mission list into `stampedEvents` shifted the linkage whenever
  // an earlier headline had no mission of its own.
  const newsMissions = stampedEvents.flatMap((ev) =>
    ev.linkedMission
      ? [{ ...ev.linkedMission, generatedCycle: campaign.cycle, linkedNewsEventId: ev.id }]
      : []
  );
  const nextStandingMissions = [
    ...newsMissions,
    ...(campaign.standingMissions ?? []).filter(
      (existing) => !newsMissions.some((nm) => nm.targetNationId === existing.targetNationId && nm.missionType === existing.missionType)
    ),
  ].slice(0, 6);

  const next: CampaignState = {
    ...campaign,
    nations: nextNations,
    activeNewsEvents: [...stampedEvents, ...campaign.activeNewsEvents].slice(0, 8),
    standingMissions: nextStandingMissions,
    newsAutoBriefing: {
      headline: lead.headline,
      eventIds: stampedEvents.map((e) => e.id),
    },
    culturaeEntries: appendCulturaeEvent(campaign, {
      title: `World Pulse: ${lead.headline}`,
      latinSubtitle: `${lead.category} · ${lead.polarity === 'opportunity' ? 'Opportunity' : 'Geopolitical Intelligence'}`,
      category: 'Doctrinal Lore',
      clauseRef: '§13.1 Corpus Externum',
      encounteredIn: 'Global War Table News Wire',
      summary: lead.summary,
      fullLoreExplanation: `Parsed from live world developments in Cycle ${campaign.cycle}: ${lead.summary} The Imperium must ${lead.polarity === 'opportunity' ? 'exploit' : 'counter'} this shift to preserve Atlantean dominance and survival.`,
    }),
    markusBriefing:
      lead.polarity === 'opportunity'
        ? `“Live world intelligence parsed: ‘${lead.headline}’. An opportunity, Sovereign — seize it from the Geopolitics News Feed.”`
        : `“Live world intelligence parsed: ‘${lead.headline}’. Counter it from the Geopolitics News Feed before external regulations tighten!”`,
  };
  next.oppositionPower = computeOppositionIndex(next);
  return next;
}

export function resolveNewsCounterAction(campaign: CampaignState, eventId: string): CampaignState {
  const ev = campaign.activeNewsEvents.find((e) => e.id === eventId);
  const opportunity = ev?.polarity === 'opportunity';
  const rawCost = ev?.counterDinariiCost;
  // LLM-parsed dispatches can carry non-finite numbers; treat those as an
  // unavailable event rather than letting NaN into the ledger.
  const threatCost = Number.isFinite(rawCost) ? Math.max(0, rawCost!) : Number.POSITIVE_INFINITY;
  // Exploiting an opportunity spends no countermeasure budget (it pays the
  // Imperium instead), so its unspent `counterDinariiCost` must not gate it.
  const upfrontCost = opportunity ? 0 : threatCost;
  if (!ev || ev.resolved || campaign.dinarii < upfrontCost) return campaign;

  const rawReward = ev.opportunityReward;
  const reward =
    rawReward &&
    Number.isFinite(rawReward.dominance) &&
    Number.isFinite(rawReward.dinarii) &&
    Number.isFinite(rawReward.energy)
      ? rawReward
      : {
          dominance: Number.isFinite(ev.counterDominanceGain) ? Math.max(0, ev.counterDominanceGain) : 0,
          dinarii: Number.isFinite(ev.counterDinariiCost) ? Math.max(0, ev.counterDinariiCost * 2) : 0,
          energy: 0,
        };
  const gripReduction = Number.isFinite(ev.counterGripReduction)
    ? Math.max(0, ev.counterGripReduction)
    : 0;
  const counterDominanceGain = Number.isFinite(ev.counterDominanceGain)
    ? Math.max(0, ev.counterDominanceGain)
    : 0;
  const purse = Number.isFinite(campaign.dinarii) ? campaign.dinarii : 0;

  const nextNations = campaign.nations.map((n) =>
    n.id === ev.targetNationId
      ? {
          ...n,
          regulatoryGrip: clamp(
            n.regulatoryGrip - (opportunity ? Math.round(gripReduction / 2) : gripReduction),
            0,
            100
          ),
        }
      : n
  );

  const next: CampaignState = {
    ...campaign,
    dinarii: opportunity ? purse + reward.dinarii : purse - threatCost,
    energyStockpile: clamp(campaign.energyStockpile + (opportunity ? reward.energy : 0), 0, 500),
    dominance: clamp(campaign.dominance + (opportunity ? reward.dominance : counterDominanceGain), 0, 100),
    nations: nextNations,
    activeNewsEvents: campaign.activeNewsEvents.map((e) =>
      e.id === eventId ? { ...e, resolved: true } : e
    ),
    // A news-linked standing mission is spent once the event is resolved.
    standingMissions: (campaign.standingMissions ?? []).filter((m) => m.linkedNewsEventId !== eventId),
    culturaeEntries: appendCulturaeEvent(campaign, {
      title: opportunity ? `Opportunity Seized: ${ev.counterActionLabel}` : `Counter-Stroke: ${ev.counterActionLabel}`,
      latinSubtitle: opportunity ? 'Imperium Expansion · §12.6' : 'Imperium Survival Maneuver · §12.6',
      category: 'Player Deed',
      clauseRef: '§12.6 / §13.2',
      encounteredIn: 'Global War Table',
      summary: opportunity
        ? `${campaign.profile.name} exploited "${ev.headline}" (+${reward.dominance}% Dominance, +${reward.dinarii} DA).`
        : `${campaign.profile.name} neutralized "${ev.headline}" (+${counterDominanceGain}% Dominance, -${gripReduction}% Regulatory Grip).`,
      fullLoreExplanation: opportunity
        ? `In Cycle ${campaign.cycle}, when global forces opened a window through "${ev.headline}", ${campaign.profile.name} seized "${ev.counterActionLabel}" — expanding Atlantean dominance.`
        : `In Cycle ${campaign.cycle}, when global forces moved through "${ev.headline}", ${campaign.profile.name} executed "${ev.counterActionLabel}" — protecting the survival and dominance of the Atlantis Imperium.`,
    }),
    markusBriefing: opportunity
      ? `“Opportunity ‘${ev.counterActionLabel}’ seized! (+${reward.dominance}% Dominance, +${reward.dinarii} DA).”`
      : `“Countermeasure ‘${ev.counterActionLabel}’ succeeded! Foreign regulatory grip dropped -${gripReduction}% (+${counterDominanceGain}% Dominance).”`,
  };
  next.oppositionPower = computeOppositionIndex(next);
  applyEndingState(next);
  return next;
}

/**
 * The most Dominance an *idle* cycle can mint. Autonomous engines used to hand
 * out +5–9 per tick with no player input, saturating the win meter by cycle 16.
 * Idle drift is now tapered: full speed below 50, half speed below 75, and no
 * idle gain at all above the feat-only line — past that, Dominance must be
 * earned by player deeds (dictates, sieges, audiences, sleeper strikes).
 * 18 → 100 by idling now takes ~40 cycles and stalls at 75 forever.
 */
export const IDLE_DOMINANCE_GAIN_CAP = 2;
export const IDLE_DOMINANCE_TAPER_THRESHOLD = 50;
export const IDLE_DOMINANCE_FEAT_ONLY_THRESHOLD = 75;

/** How much Dominance a single idle cycle may add at a given level. */
export function idleDominanceAllowance(dominance: number): number {
  if (dominance >= IDLE_DOMINANCE_FEAT_ONLY_THRESHOLD) return 0;
  if (dominance >= IDLE_DOMINANCE_TAPER_THRESHOLD) return Math.max(1, Math.floor(IDLE_DOMINANCE_GAIN_CAP / 2));
  return IDLE_DOMINANCE_GAIN_CAP;
}

export function advanceGlobalCycle(campaign: CampaignState): CampaignState {
  // The Corridor Ledger moves first: a chokepoint closed this cycle severs its
  // lanes (active:false → dark red on the War Table) and costs income at once.
  const withCorridors = stepCorridors(campaign);
  const corridorNotice = corridorClosureNotice(withCorridors);
  const nextResources = { ...withCorridors.resources };
  const refreshed = refreshTradeRoutes(withCorridors);
  const { routes: updatedRoutes, totalNet, totalTax } = refreshed;
  for (const [resource, gain] of Object.entries(refreshed.resourceGains) as Array<
    [ResourceId, number]
  >) {
    nextResources[resource] = (nextResources[resource] ?? 0) + gain;
  }

  const hostileCount = campaign.nations.filter((n) => n.stance === 'hostile').length;
  const cycleWave = Math.sin(campaign.cycle * 1.15);
  const nextPrices: Record<ResourceId, number> = {
    promethium: Math.round(RESOURCE_META.promethium.basePrice * (1 + hostileCount * 0.08 + cycleWave * 0.06)),
    aetherCores: Math.round(RESOURCE_META.aetherCores.basePrice * (1 + campaign.tradeRoutes.length * 0.05 - cycleWave * 0.05)),
    sovereignGold: Math.round(RESOURCE_META.sovereignGold.basePrice * (1 + (100 - campaign.oppositionPower) * 0.003)),
    voidShards: Math.round(RESOURCE_META.voidShards.basePrice * (1 + campaign.enactedLawIds.length * 0.06)),
  };

  const nextFactions = campaign.rivalFactions.map((f) => {
    if (f.disenfranchised || f.stigmatizedSuffix !== '') return f;
    return { ...f, influence: clamp(f.influence + 3, 0, 100) };
  });

  // Preserve unresolved news-linked standing missions, then top up with fresh ones.
  const preservedMissions = (campaign.standingMissions ?? []).filter(
    (m) => m.linkedNewsEventId && campaign.activeNewsEvents.some((e) => e.id === m.linkedNewsEventId && !e.resolved)
  );
  const freshMissions = generateStandingMissions(
    campaign.nations,
    campaign.cycle + 1,
    Math.max(0, 2 - preservedMissions.length)
  );

  const afterCycle: CampaignState = {
    ...withCorridors,
    cycle: campaign.cycle + 1,
    dinarii: campaign.dinarii + totalNet,
    amsTreasury: campaign.amsTreasury + totalTax,
    resources: nextResources,
    marketPrices: nextPrices,
    tradeRoutes: updatedRoutes,
    rivalFactions: nextFactions,
    standingMissions: [...preservedMissions, ...freshMissions].slice(0, 6),
    // Unresolved world events silently lapse past their expiry.
    activeNewsEvents: campaign.activeNewsEvents.filter(
      (e) => e.resolved || e.expiresCycle == null || e.expiresCycle >= campaign.cycle + 1
    ),
    dynasty: {
      ...campaign.dynasty,
      heirs: campaign.dynasty.heirs.map((h) => ({ ...h, ageCycles: h.ageCycles + 1 })),
      activeArgument:
        campaign.dynasty.activeArgument ??
        ((campaign.cycle + 1) % 2 === 0 ? buildFamilyArgument(campaign) : null),
    },
    markusBriefing: `“Cycle ${campaign.cycle + 1} cleared. Your AMS routes yielded +${totalNet} DA (+${totalTax} DA routed to Treasury via §A.7), and your autonomous citizens advanced their missions.”`,
  };

  const withMisbehavior = stepChildMisbehavior(tickArenaWounds(afterCycle));
  const withPlans = autoProgressFiveYearPlans(withMisbehavior);
  // Anti-Imperial CONDUCT accrues suspicion — §0.5: suspicion follows tyranny
  // (conduct), never a low ethicalScore (reputation).
  const withSuspicion =
    withPlans.alignment.tyranny >= 25
      ? accrueImperialSuspicion(withPlans, 10, '§4.2 Conduct contrary to the Imperator and the Imperium')
      : withPlans;
  const dominanceBefore = campaign.dominance;
  const withPolityStepped = stepOperatives(stepLegioHunger(stepImperialFinance(stepSlaveEconomy(decayAetherHoarding(chargeAetherUpkeep(accrueEnergy(stepAutonomousPolity(withSuspicion))))))));
  // RT88-01 (W2-ECON-02): a legacy/imported save can arrive with polityTick far
  // behind cycle (a missing tick normalizes to 1). The advance tick must settle
  // the cycle it opens: pin the tick to the new cycle so Step Citizens cannot
  // pay a second autonomous-polity tick in that same cycle.
  const newCycle = campaign.cycle + 1;
  const withPolity =
    withPolityStepped.polityTick < newCycle
      ? { ...withPolityStepped, polityTick: newCycle }
      : withPolityStepped;
  // Dominance is earned by deeds, not by the calendar. The autonomous polity may
  // still advance the empire each cycle, but no idle cycle hands the throne more
  // than the tapered idle allowance — player actions (dictates, sieges,
  // audiences, sleeper strikes) bypass this cap and remain the real road to 100.
  if (withPolity.dominance > dominanceBefore) {
    withPolity.dominance = clamp(
      Math.min(withPolity.dominance, dominanceBefore + idleDominanceAllowance(dominanceBefore)),
      0,
      100
    );
  }
  // Opposition is persistent memory, not a pure recompute: ease it toward the
  // current index so accumulated grievances (and atrocity debts) are not wiped
  // every cycle.
  const oppositionTarget = computeOppositionIndex(withPolity);
  const suppression = stateControlSuppression(withPolity.stateControl ?? 0);
  withPolity.oppositionPower = clamp(
    Math.round(withPolity.oppositionPower + (oppositionTarget - withPolity.oppositionPower) * 0.25) - suppression,
    0,
    100
  );
  // Debitum Cruentum: wicked debts come due as typed reprisals, and standing
  // good works are charged from the treasury (unfunded ones decay into opposition).
  const settled = settleAtrocityDebt(withPolity);
  const maintained = applyMaintenance(settled.state);
  const consequenceNotices = [...settled.reprisals, ...maintained.notices];
  const withConsequences =
    consequenceNotices.length > 0
      ? {
          ...maintained.state,
          markusBriefing: [maintained.state.markusBriefing, ...consequenceNotices]
            .filter(Boolean)
            .join(' '),
        }
      : maintained.state;
  // The realm reacts: public mood and NPC disposition speak back through the briefing.
  const voiceLines = [publicMoodLine(withConsequences), dispositionLine(withConsequences)].filter(
    (line): line is string => line !== null
  );
  const withMood =
    voiceLines.length > 0
      ? {
          ...withConsequences,
          markusBriefing: [withConsequences.markusBriefing, ...voiceLines].filter(Boolean).join(' '),
        }
      : withConsequences;
  const withEnding = applyEndingState(withMood);
  // Wave 118 — each Mädchen drills the discipline her house chose (PolityView
  // writes heir.madchen.trainingFocus); an heir without a choice keeps gladius.
  const madchenFocus: Partial<Record<string, MadchenDisciplineId>> = {};
  for (const focusHeir of withEnding.dynasty.heirs ?? []) {
    madchenFocus[focusHeir.id] = focusHeir.madchen?.trainingFocus ?? 'gladius';
  }
  // The living world moves once, after the ending is evaluated and after every
  // life-sim step (so C6 sees this cycle's demand and C1 this cycle's mood), and
  // before the Chancery tail (which therefore audits the post-dispatch realm).
  // A dispatch resolved this cycle can never flip a terminal ending in-place.
  const cycled = stepLivingWorld(
    stepMarkusTutor(
      stepStateSecurity(
        stepUndertakerLife(
          stepMadchenTraining(
            stepWarProfessions(
              stepVice(
                stepTavern(
                  stepAuthorityLife(
                    stepFamilyLife(
                      stepArenaSeason(
                        stepArenaDemand(
                          stepImperialMissions(stepImperatorTemperament(stepSpouseDynamics(stepInfrastructureThreats(withEnding))))
                        )
                      )
                    )
                  )
                )
              )
            ),
            madchenFocus
          )
        )
      )
    ),
    {
      stage: deriveProgressionStage(withMood),
      createStandingMission: (nationId, cycle) => {
        const nation = withMood.nations.find((n) => n.id === nationId);
        return nation ? (generateStandingMissions([nation], cycle, 1)[0] ?? null) : null;
      },
    }
  );
  // World-holding can arrive through diplomacy or conquest rather than a
  // liturgical rite; keep the persisted ladder in step with the live derivation.
  // The Chancery's Due is settled last so its levy/purge cannot feed this
  // cycle's ending evaluation; next cycle still sees the raised suspicion.
  // The Chancery's tail runs ledger → damnatio → census after the ending has
  // been evaluated, outside the composed inner expression, so a levy, an
  // exposure or an audit can never alter a resolved ending and a throw in one
  // helper cannot lose the whole cycle.
  // The Mädchen's heat rests beside the Chancery tail: one 8-point cool per cycle
  // turns the 80-heat lock into a rest beat instead of a permanent sentence.
  // Wave 89 (W2-PK-01) — a cycle that passed without a kept observance breaks
  // the Ascetic streak (lifetime total stays; the stored streak drops to 0).
  // Wave 103 (E6) — the keeper post settles once per cycle: stipend, a full-time
  // psychiatrist's bloodlust drain, and the failing keeper's single outburst.
  // Wave 104 (blood-rites) — the Fourth Blood rampage resolves after the keeper
  // post and before Hell's reprisal so a graduating girl's bloodlust is settled.
  const withKeeper = stepMadchenHell(stepMadchenRampage(stepMadchenKeeper(stepMadchenHunger(cycled))));
  // Wave 110 — the Jungen: one cycle of mind drills each, then the shadow
  // seizure check. Additive, after every Mädchen step, so a Junge who crosses
  // the darkness ceiling seizes in the same cycle he crossed it.
  // Wave 126 — the shadow sends its bill: after drills and seizure, every hot
  // Junge settles heat in DA (min(purse, heat - 40)) and the street cools 10.
  // It sits before the household upkeep so both bills come from one purse.
  const withJungen = settleJungenHeat(checkJungenShadowSeizure(stepJungenTraining(withKeeper))).state;
  const settledCycle = evaluateSuspicion(
    reconcileAsceticVow(syncApotheosisStage(stepCensus(decayMadchenHeat(stepChanceryVeils(stepDamnatio(stepMarkusLedger(withJungen)))))))
  );
  // W2-ECON-98-01: the household's standing bill is paid once per cycle at
  // settlement, from the personal purse only and floored at 0.
  const withHousehold = stepFamilyPsychiatrist(chargePersonalUpkeep(settledCycle));
  // The Imperator's cull: once this cycle, the throne takes its waves of 5–10
  // from the living citizenry (never the player) down to a few standing.
  // Never changes the economy numbers settled above: it only removes citizens.
  const withCull = stepImperatorCull(withHousehold);
  // Announce a corridor closed this cycle last, so later steps that overwrite
  // the briefing cannot silence the Corridor Ledger's notice.
  return corridorNotice
    ? {
        ...withCull,
        markusBriefing: [withCull.markusBriefing, corridorNotice].filter(Boolean).join(' '),
      }
    : withCull;
}

/* -------------------------------------------------------------------------- */
/* Wave 95 (W2-FIRSTBLOOD-AFTERMATH-01) — the Mädchen bout's battle report.    */
/* -------------------------------------------------------------------------- */

export type FirstBloodAftermathVerdict = SpectacleVerdict | 'none';

export interface FirstBloodAftermathRiteRequirement {
  label: string;
  current: number;
  required: number;
  met: boolean;
}

/**
 * Read-only narration of a Mädchen spectacle bout, derived from the campaign
 * BEFORE and AFTER the settlement that already happened. It never writes a
 * rule, a purse or a ledger — it only lets the battle summary tell the story
 * the settlement wrote: the sovereign's XP never moves on this path while the
 * heir's does, First Blood is a one-time write, and the ladder position is the
 * blood-rite record the ladder itself reads. Returns null for every other bout.
 */
export interface FirstBloodAftermath {
  fighterName: string;
  heirId: string;
  victory: boolean;
  verdict: FirstBloodAftermathVerdict;
  verdictLine: string;
  victimName: string;
  /** The court briefing the settlement wrote (the same line Markus carries). */
  briefing: string;
  firstBloodSealedNow: boolean;
  firstBloodSealed: boolean;
  firstBloodCycle: number | null;
  heirXpBefore: number;
  heirXpAfter: number;
  heirXpGained: number;
  heirLevelBefore: number;
  heirLevelAfter: number;
  bloodlustBefore: number;
  bloodlustAfter: number;
  bloodlustGained: number;
  ladderBefore: number;
  ladderAfter: number;
  ladderTotal: number;
  nextRiteTitle: string | null;
  nextRiteRequirementLine: string | null;
  nextRiteRequirements: FirstBloodAftermathRiteRequirement[];
  purseDelta: number;
  /** Continue closes the summary onto Domus → Lineage (her Mädchen card). */
  returnToLadder: boolean;
}

const FIRST_BLOOD_VERDICT_LINES: Record<FirstBloodAftermathVerdict, string> = {
  slay: 'The sand takes its tithe — thumb down.',
  spare: 'Mercy shown — thumb up — yet the victory still weighs.',
  humiliate: 'The crowd gets its mockery — thumb sideways.',
  none: 'The victory still weighs — no thumb given.',
};

export function firstBloodAftermath(
  before: CampaignState,
  after: CampaignState,
  outcome: CombatOutcome
): FirstBloodAftermath | null {
  const bout = outcome.spectatorBout;
  const fighter = bout?.fighter;
  if (!bout || !fighter || fighter.kind !== 'madchen') return null;
  const heirId = fighter.heirId ?? fighter.id;
  const beforeHeir = before.dynasty.heirs.find((h) => h.id === heirId);
  const afterHeir = after.dynasty.heirs.find((h) => h.id === heirId);
  const ledgerHeir = afterHeir ?? beforeHeir;
  const beforeXp = beforeHeir?.combatXp ?? 0;
  const afterXp = afterHeir ? afterHeir.combatXp ?? 0 : beforeXp;
  const beforeLevel = beforeHeir?.combatLevel ?? fighterLevel(beforeXp);
  const afterLevel = afterHeir ? afterHeir.combatLevel ?? fighterLevel(afterXp) : beforeLevel;
  const bloodlustBefore = madchenBloodlust(beforeHeir);
  const bloodlustAfter = madchenBloodlust(afterHeir);
  const beforeRecord = madchenBloodRiteRecord(beforeHeir);
  const afterRecord = madchenBloodRiteRecord(ledgerHeir);
  const nextRite = ledgerHeir ? nextMadchenBloodRite(ledgerHeir) : null;
  const victim = bout.victim;
  const verdict: FirstBloodAftermathVerdict = outcome.spectacleVerdict ?? 'none';
  const cycle = afterHeir
    ? afterHeir.madchen?.firstBloodCycle ?? null
    : beforeHeir?.madchen?.firstBloodCycle ?? null;
  const sealedBefore = beforeHeir?.madchen?.firstBloodCycle !== undefined;
  return {
    fighterName: fighter.name,
    heirId,
    victory: outcome.victory,
    verdict,
    verdictLine: outcome.victory
      ? FIRST_BLOOD_VERDICT_LINES[verdict]
      : `${fighter.name} fell on the sand — the ledger keeps what it had.`,
    victimName:
      bout.victims && bout.victims.length > 0
        ? bout.victims.map((v) => v.name).join(', ')
        : victim?.name ?? 'the Unterkind',
    briefing: after.markusBriefing ?? '',
    firstBloodSealedNow: outcome.victory && !sealedBefore && afterHeir?.madchen?.firstBloodCycle !== undefined,
    firstBloodSealed: cycle !== null,
    firstBloodCycle: cycle,
    heirXpBefore: beforeXp,
    heirXpAfter: afterXp,
    heirXpGained: afterXp - beforeXp,
    heirLevelBefore: beforeLevel,
    heirLevelAfter: afterLevel,
    bloodlustBefore,
    bloodlustAfter,
    bloodlustGained: bloodlustAfter - bloodlustBefore,
    ladderBefore: beforeRecord.completed,
    ladderAfter: afterRecord.completed,
    ladderTotal: MADCHEN_BLOOD_RITES.length,
    nextRiteTitle: nextRite?.title ?? null,
    nextRiteRequirementLine: nextRite ? madchenBloodRiteRequirementLine(nextRite) : null,
    nextRiteRequirements: nextRite
      ? nextRite.requirements.map((r) => ({ label: r.label, current: r.current, required: r.required, met: r.met }))
      : [],
    purseDelta: after.dinarii - before.dinarii,
    returnToLadder: outcome.victory,
  };
}
