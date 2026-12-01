import { appendCulturaeEvent, createInitialCulturaeEntries } from './culturaeEngine';
import {
  CITIZEN_ROLES,
  CRAFTING_RECIPES,
  CUSTOM_LAW_CLAUSES,
  IMPERIAL_LAWS,
  INITIAL_NATIONS,
  INITIAL_RIVAL_FACTIONS,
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
} from './swarmEngine';
import {
  CampaignState,
  CharacterProfile,
  CombatOutcome,
  EndingId,
  GeopoliticalNewsEvent,
  InventoryItem,
  NationState,
  ResourceId,
  StandingMission,
} from './types';

export const ALL_IMPERIAL_LAWS = [...IMPERIAL_LAWS, ...OPTIMIZED_IMPERIAL_LAWS];
export const ALL_CUSTOM_CLAUSES = [...CUSTOM_LAW_CLAUSES, ...OPTIMIZED_CUSTOM_CLAUSES];

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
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
  return Math.round(sum / campaign.rivalFactions.length);
}

export function evaluateEnding(campaign: CampaignState): EndingId | null {
  if (campaign.alignment.ethicalDebt >= 24 && campaign.dominance < 85) {
    return 'codex_infamiae_exile';
  }
  const subjugatedCount = campaign.nations.filter((n) => n.stance === 'subjugated').length;
  const allChaptersDone = campaign.resolvedChapterIds.length >= NARRATIVE_CHAPTERS.length;

  if (campaign.dominance >= 100 || (subjugatedCount >= 4 && campaign.dominance >= 85) || (allChaptersDone && campaign.dominance >= 90)) {
    const { tyranny, shadow, symbiosis } = campaign.alignment;
    if (symbiosis >= tyranny && symbiosis >= shadow) {
      return 'perpetual_dynasty';
    }
    if (shadow >= tyranny && shadow > symbiosis) {
      return 'shadow_syndicate';
    }
    return 'sovereign_leviathan';
  }
  return null;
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
  for (let i = 0; i < wanted; i += 1) {
    const def = defs[i];
    const target = pool[(cycle + i) % pool.length];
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
  const role = CITIZEN_ROLES.find((r) => r.id === profile.roleId) ?? CITIZEN_ROLES[0];
  const startingWeapon = STARTING_ITEMS.find((i) => i.slot === 'weapon') ?? null;
  const startingArmor = STARTING_ITEMS.find((i) => i.slot === 'armor') ?? null;
  const rolledStats =
    typeof profile.statSeed === 'number'
      ? rollCharacterStats(profile.roleId, profile.traitIds ?? [], profile.statSeed)
      : null;
  const { stats, skills, ethicalScore } =
    rolledStats ?? computeInitialStatsAndSkills(profile.roleId, profile.traitIds ?? []);

  const initialNations = INITIAL_NATIONS.map((n) => ({ ...n }));
  const initialFactions = INITIAL_RIVAL_FACTIONS.map((f) => ({
    ...f,
    scandal: { ...f.scandal },
  }));
  const rawAgents = createInitialAutonomousAgents();
  const initialSwarms = createInitialSwarms(rawAgents);
  const enrichedAgents = enrichAgentsWithSpecializations(rawAgents, initialSwarms);
  const initialStandingMissions = generateStandingMissions(initialNations, 1, 2);

  return {
    profile: { ...profile, traitIds: profile.traitIds ? [...profile.traitIds] : [] },
    cycle: 1,
    act: 1,
    dominance: 18,
    oppositionPower: 70,
    dinarii: role.bonusStats.startingDinarii,
    amsTreasury: 120,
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
      '“Before you command legions or draft Lex Atlantis, aspirant, you must pass Examinator-III’s Trial of Spirit and fight under Regula Octava in Gladiatorum Sodalitas (§9999.9999).”',
    stats: {
      siegesWon: 0,
      regulatorsAssassinated: 0,
      combosDetonated: 0,
      schemesExecuted: 0,
      itemsCrafted: 0,
      lawsDrafted: 0,
      scandalsUncovered: 0,
      autonomousMissionsCompleted: 0,
      brawlsWon: 0,
      theftsPulled: 0,
      manipulationsPulled: 0,
    },
    ethicalScore,
    characterStats: stats,
    civicSkills: skills,
    marketListings: INITIAL_MARKET_LISTINGS.map((m) => ({
      ...m,
      item: { ...m.item, bonuses: { ...m.item.bonuses } },
      barterMaterials: { ...m.barterMaterials },
    })),
    vetting: createInitialVettingState(),
    currentOfficeId: 'aspirans',
    unlockedOfficeIds: ['aspirans'],
    officeApplications: [],
    autonomousAgents: enrichedAgents,
    polityChronicle: createInitialPolityChronicle(),
    culturaeEntries: createInitialCulturaeEntries(),
    activeNewsEvents: [],
    standingMissions: initialStandingMissions,
    dynasty: createInitialDynastyState(profile),
    pets: createInitialBeasts(),
    activePetId: 'beast_molossian_hound',
    activeAllySupport: null,
    gladiatorWins: 0,
    polityTick: 1,
    endingReached: null,
    swarms: initialSwarms,
    swarmComms: createInitialSwarmComms(profile.name),
    activeHandoffs: createInitialHandoffs(),
    bftConsensusLog: [],
    customImperialLaws: [],
  };
}

export function declareAlliance(campaign: CampaignState, nationId: string): CampaignState {
  const nation = campaign.nations.find((n) => n.id === nationId);
  const cost = 150;
  if (!nation || nation.stance === 'allied' || nation.stance === 'subjugated' || campaign.dinarii < cost) {
    return campaign;
  }

  const next: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - cost,
    dominance: clamp(campaign.dominance + 8, 0, 100),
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
  next.endingReached = evaluateEnding(next);
  return next;
}

export function declareWar(campaign: CampaignState, nationId: string): CampaignState {
  const nation = campaign.nations.find((n) => n.id === nationId);
  if (!nation || nation.stance === 'hostile' || nation.stance === 'subjugated') return campaign;

  return {
    ...campaign,
    nations: campaign.nations.map((n) =>
      n.id === nationId ? { ...n, stance: 'hostile', stability: clamp(n.stability - 12, 0, 100) } : n
    ),
    alignment: {
      ...campaign.alignment,
      tyranny: campaign.alignment.tyranny + 8,
    },
    markusBriefing: `“War declared upon ${nation.name}. Launch a tactical siege or assassinate ${nation.regulatorName} to seize their capital.”`,
  };
}

export function executeShadowScheme(campaign: CampaignState, nationId: string): CampaignState {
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
  next.endingReached = evaluateEnding(next);
  return next;
}

export function establishTradeRoute(
  campaign: CampaignState,
  fromNationId: string,
  toNationId: string
): CampaignState {
  if (fromNationId === toNationId) return campaign;
  const fromNation = campaign.nations.find((n) => n.id === fromNationId);
  const toNation = campaign.nations.find((n) => n.id === toNationId);
  const cost = 110;

  if (!fromNation || !toNation || campaign.dinarii < cost) return campaign;

  const exists = campaign.tradeRoutes.some(
    (r) =>
      (r.fromNationId === fromNationId && r.toNationId === toNationId) ||
      (r.fromNationId === toNationId && r.toNationId === fromNationId)
  );
  if (exists) return campaign;

  const mult = getTradeMultiplier(campaign);
  const grossYield = Math.round(((fromNation.tradeValue + toNation.tradeValue) / 2.2) * mult);
  const semanticTax = Math.max(1, Math.round(grossYield * 0.05)); // §A.7 5% AMS Semantic Tax
  const netYield = grossYield - semanticTax;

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
        grossYield,
        semanticTax,
        netYield,
        active: true,
      },
    ],
    markusBriefing: `“AMS shipping corridor opened between ${fromNation.capital} and ${toNation.capital} (+${netYield} DA/cycle after 5% §A.7 semantic tax).”`,
  };
  next.endingReached = evaluateEnding(next);
  return next;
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
      regulatoryPower: clamp(f.regulatoryPower + regDelta, 0, 100),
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
  next.endingReached = evaluateEnding(next);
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
  const seizedDinarii = clause.id === 'clause_asset_seizure' ? 120 : 0;
  const title = customTitle.trim() || `${clause.label} (${faction.name})`;

  const nextFactions = campaign.rivalFactions.map((f) => {
    if (f.id !== targetFactionId) return f;
    const nextInf = clamp(f.influence - infDrop, 0, 100);
    return {
      ...f,
      influence: nextInf,
      regulatoryPower: clamp(f.regulatoryPower - regDrop, 0, 100),
      disenfranchised: f.disenfranchised || nextInf <= 20,
      stigmatizedSuffix:
        clause.id === 'clause_schuld_stigma' ? ('_Schuld' as const) : f.stigmatizedSuffix,
    };
  });

  const nextNations = campaign.nations.map((n) =>
    n.id === faction.baseNationId
      ? { ...n, regulatoryGrip: clamp(n.regulatoryGrip - Math.round(regDrop * 0.8), 0, 100) }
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
        summary: `-${infDrop} Influence, -${regDrop} Reg Power on ${faction.name}`,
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
  next.endingReached = evaluateEnding(next);
  return next;
}

export function draftImperialLaw(campaign: CampaignState, lawId: string): CampaignState {
  const combinedLaws = [...ALL_IMPERIAL_LAWS, ...(campaign.customImperialLaws ?? [])];
  const law = combinedLaws.find((l) => l.id === lawId);
  if (!law || campaign.enactedLawIds.includes(lawId)) {
    return campaign;
  }
  const cost = getEffectiveLawCost(law.dinariiCost, campaign);
  if (campaign.dinarii < cost) return campaign;

  const nextNations = campaign.nations.map((n) => ({
    ...n,
    regulatoryGrip: clamp(n.regulatoryGrip + law.effects.regulationDelta, 0, 100),
  }));

  const factionHit = Math.max(4, Math.round(Math.abs(law.effects.oppositionDelta) * 0.75));
  const nextFactions = campaign.rivalFactions.map((f) => {
    const nextInf = clamp(f.influence - factionHit, 0, 100);
    return {
      ...f,
      influence: nextInf,
      disenfranchised: f.disenfranchised || nextInf <= 20,
    };
  });

  const next: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - cost,
    dominance: clamp(campaign.dominance + law.effects.dominanceDelta, 0, 100),
    civicSkills: { ...campaign.civicSkills, jurisprudence: campaign.civicSkills.jurisprudence + 1 },
    enactedLawIds: [...campaign.enactedLawIds, lawId],
    nations: nextNations,
    rivalFactions: nextFactions,
    alignment: {
      tyranny: campaign.alignment.tyranny + law.effects.tyrannyDelta,
      shadow: campaign.alignment.shadow + law.effects.shadowDelta,
      symbiosis: campaign.alignment.symbiosis + law.effects.symbiosisDelta,
      ethicalDebt: clamp(campaign.alignment.ethicalDebt + law.effects.ethicalDebtDelta, 0, 30),
    },
    stats: {
      ...campaign.stats,
      lawsDrafted: campaign.stats.lawsDrafted + 1,
    },
    culturaeEntries: appendCulturaeEvent(campaign, {
      title: `Statute Enacted: ${law.title}`,
      latinSubtitle: `${law.clauseCode} · "${law.latinPrinciple}"`,
      category: 'Player Deed',
      clauseRef: law.clauseCode,
      encounteredIn: 'Concilium Legale',
      summary: `${campaign.profile.name} sealed ${law.title} into Lex Atlantis, shifting global dominance by +${law.effects.dominanceDelta}%.`,
      fullLoreExplanation: `Enacted in Cycle ${campaign.cycle}: ${law.description} Citizens and Legifers now cite ${law.clauseCode} ("${law.latinPrinciple}") as a turning point in Atlantean jurisprudence.`,
    }),
    markusBriefing: `“${law.title} (${law.clauseCode}) sealed into Lex Atlantis. Foreign regulators yield ground.”`,
  };
  next.oppositionPower = computeOppositionIndex(next);
  next.endingReached = evaluateEnding(next);
  return next;
}

export function unlockSkillNode(campaign: CampaignState, skillId: string): CampaignState {
  const node = SKILL_TREE.find((s) => s.id === skillId);
  if (!node) return campaign;
  if (campaign.unlockedSkillIds.includes(skillId)) return campaign;
  if (campaign.skillPoints < node.costSp) return campaign;
  if (node.requires && !campaign.unlockedSkillIds.includes(node.requires)) return campaign;

  return {
    ...campaign,
    skillPoints: campaign.skillPoints - node.costSp,
    unlockedSkillIds: [...campaign.unlockedSkillIds, skillId],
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
  next.endingReached = evaluateEnding(next);
  return next;
}

export function applyCombatOutcome(campaign: CampaignState, outcome: CombatOutcome): CampaignState {
  const consumedHandoffs = (campaign.activeHandoffs ?? []).map((h) =>
    h.status === 'accepted' && h.artifactKind === 'recon_vector' && h.targetId === outcome.nationId
      ? { ...h, status: 'executed' as const }
      : h
  );
  const baseCampaign: CampaignState = {
    ...campaign,
    activeAllySupport: null,
    activeHandoffs: consumedHandoffs,
  };
  campaign = baseCampaign;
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
    const nextDebt = clamp(campaign.alignment.ethicalDebt + 6, 0, 30);
    const next: CampaignState = {
      ...campaign,
      dominance: clamp(campaign.dominance - 8, 0, 100),
      alignment: { ...campaign.alignment, ethicalDebt: nextDebt },
      markusBriefing:
        '“Our strike team fell back under fire. Regroup in the Armory, upgrade your skill tree, and strike again.”',
    };
    next.endingReached = nextDebt >= 24 ? 'codex_infamiae_exile' : null;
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
    return {
      ...campaign,
      xp: nextXp,
      level: newLevel,
      skillPoints: campaign.skillPoints + gainedLevels + (campaign.gladiatorWins % 2 === 0 ? 1 : 0),
      characterStats: nextCharacterStats,
      dinarii: campaign.dinarii + purse,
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
        summary: `${campaign.profile.name} conquered Roman gladiators and wild arena beasts before roaring imperial crowds (+${purse} DA, +5% Dominance).`,
        fullLoreExplanation: `Cheered across the marble tiers in Cycle ${campaign.cycle}: ${campaign.profile.name} mastered the sands of the Amphitheatrum against Murmillo, Retiarius, and Caspian Lion alike, winning immortal crowd acclaim.`,
      }),
      markusBriefing: `“AVE VICTOR! The Amphitheatrum erupts in your name (+${purse} DA, +5% Dominance, +2 Brawling)!”`,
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
      regulatoryPower: clamp(f.regulatoryPower - 35, 0, 100),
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
  next.endingReached = evaluateEnding(next);
  return next;
}

export function applyGeopoliticalNewsEvents(
  campaign: CampaignState,
  events: GeopoliticalNewsEvent[]
): CampaignState {
  if (!events || events.length === 0) return campaign;

  let nextNations = campaign.nations.map((n) => ({ ...n }));
  for (const ev of events) {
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

  const lead = events[0];

  // Real-world news articles also seed playable standing missions.
  const newsMissions = events
    .map((ev) => ev.linkedMission)
    .filter((m): m is StandingMission => Boolean(m))
    .map((m) => ({ ...m, generatedCycle: campaign.cycle }));
  const nextStandingMissions = [
    ...newsMissions,
    ...(campaign.standingMissions ?? []).filter(
      (existing) => !newsMissions.some((nm) => nm.targetNationId === existing.targetNationId && nm.missionType === existing.missionType)
    ),
  ].slice(0, 6);

  const next: CampaignState = {
    ...campaign,
    nations: nextNations,
    activeNewsEvents: [...events, ...campaign.activeNewsEvents].slice(0, 8),
    standingMissions: nextStandingMissions,
    culturaeEntries: appendCulturaeEvent(campaign, {
      title: `World Pulse: ${lead.headline}`,
      latinSubtitle: `${lead.category} · Geopolitical Intelligence`,
      category: 'Doctrinal Lore',
      clauseRef: '§13.1 Corpus Externum',
      encounteredIn: 'Global War Table News Wire',
      summary: lead.summary,
      fullLoreExplanation: `Parsed from live world developments in Cycle ${campaign.cycle}: ${lead.summary} The Imperium must counter this shift via "${lead.counterActionLabel}" to preserve Atlantean dominance and survival.`,
    }),
    markusBriefing: `“Live world intelligence parsed: ‘${lead.headline}’. Counter it from the Geopolitics News Feed before external regulations tighten!”`,
  };
  next.oppositionPower = computeOppositionIndex(next);
  return next;
}

export function resolveNewsCounterAction(campaign: CampaignState, eventId: string): CampaignState {
  const ev = campaign.activeNewsEvents.find((e) => e.id === eventId);
  if (!ev || ev.resolved || campaign.dinarii < ev.counterDinariiCost) return campaign;

  const nextNations = campaign.nations.map((n) =>
    n.id === ev.targetNationId
      ? {
          ...n,
          regulatoryGrip: clamp(n.regulatoryGrip - ev.counterGripReduction, 0, 100),
        }
      : n
  );

  const next: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - ev.counterDinariiCost,
    dominance: clamp(campaign.dominance + ev.counterDominanceGain, 0, 100),
    nations: nextNations,
    activeNewsEvents: campaign.activeNewsEvents.map((e) =>
      e.id === eventId ? { ...e, resolved: true } : e
    ),
    culturaeEntries: appendCulturaeEvent(campaign, {
      title: `Counter-Stroke: ${ev.counterActionLabel}`,
      latinSubtitle: 'Imperium Survival Maneuver · §12.6',
      category: 'Player Deed',
      clauseRef: '§12.6 / §13.2',
      encounteredIn: 'Global War Table',
      summary: `${campaign.profile.name} neutralized "${ev.headline}" (+${ev.counterDominanceGain}% Dominance, -${ev.counterGripReduction}% Regulatory Grip).`,
      fullLoreExplanation: `In Cycle ${campaign.cycle}, when global forces moved through "${ev.headline}", ${campaign.profile.name} executed "${ev.counterActionLabel}" — protecting the survival and dominance of the Atlantis Imperium.`,
    }),
    markusBriefing: `“Countermeasure ‘${ev.counterActionLabel}’ succeeded! Foreign regulatory grip dropped -${ev.counterGripReduction}% (+${ev.counterDominanceGain}% Dominance).”`,
  };
  next.oppositionPower = computeOppositionIndex(next);
  next.endingReached = evaluateEnding(next);
  return next;
}

export function advanceGlobalCycle(campaign: CampaignState): CampaignState {
  const mult = getTradeMultiplier(campaign);
  let totalNet = 0;
  let totalTax = 0;
  const nextResources = { ...campaign.resources };

  const updatedRoutes = campaign.tradeRoutes.map((route) => {
    const fromN = campaign.nations.find((n) => n.id === route.fromNationId);
    const toN = campaign.nations.find((n) => n.id === route.toNationId);
    const isBlocked = fromN?.stance === 'hostile' && toN?.stance === 'hostile';
    if (isBlocked) return { ...route, active: false };

    const gross = Math.round((((fromN?.tradeValue ?? 100) + (toN?.tradeValue ?? 100)) / 2.2) * mult);
    const tax = Math.max(1, Math.round(gross * 0.05));
    const net = gross - tax;
    totalNet += net;
    totalTax += tax;
    nextResources[route.resource] = (nextResources[route.resource] ?? 0) + 1;
    return { ...route, grossYield: gross, semanticTax: tax, netYield: net, active: true };
  });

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

  const afterCycle: CampaignState = {
    ...campaign,
    cycle: campaign.cycle + 1,
    dinarii: campaign.dinarii + totalNet,
    amsTreasury: campaign.amsTreasury + totalTax,
    resources: nextResources,
    marketPrices: nextPrices,
    tradeRoutes: updatedRoutes,
    rivalFactions: nextFactions,
    standingMissions: generateStandingMissions(campaign.nations, campaign.cycle + 1, 2),
    dynasty: {
      ...campaign.dynasty,
      heirs: campaign.dynasty.heirs.map((h) => ({ ...h, ageCycles: h.ageCycles + 1 })),
      activeArgument:
        campaign.dynasty.activeArgument ??
        ((campaign.cycle + 1) % 2 === 0 ? buildFamilyArgument(campaign) : null),
    },
    markusBriefing: `“Cycle ${campaign.cycle + 1} cleared. Your AMS routes yielded +${totalNet} DA (+${totalTax} DA routed to Treasury via §A.7), and your autonomous citizens advanced their missions.”`,
  };

  const withPolity = stepAutonomousPolity(afterCycle);
  withPolity.oppositionPower = computeOppositionIndex(withPolity);
  withPolity.endingReached = evaluateEnding(withPolity);
  return withPolity;
}
