import { appendCulturaeEvent } from './culturaeEngine';
import {
  LUCK_NEUTRAL,
  PLAYABLE_CHARISMA_FLOOR,
  PLAYABLE_INTELLECT_FLOOR,
  courtshipGate,
  friendshipGate,
} from './attributes';
import { conversationSuccess } from './deedsEngine';
import { canUseStageGatedFeature } from './actionGating';
import { titheEthicalGain } from './titheEngine';
import { generatePersona } from './characterGeneration';
import {
  BeastCompanion,
  BondStatus,
  CampaignState,
  CharacterProfile,
  CharacterStats,
  CharacterTraitDef,
  CitizenRoleId,
  CivicSkills,
  CourtshipState,
  DynastyHeir,
  DynastyState,
  EugenicsPolicy,
  FamilyArgument,
  HeirDoctrineFocus,
  MarketListing,
  PoliticalStance,
  PolityChronicleEntry,
  ResourceId,
  TraitId,
} from './types';

export const CHARACTER_TRAITS: CharacterTraitDef[] = [
  {
    id: 'silver_tongued',
    name: 'Silver-Tongued',
    tagline: 'Persuasion & Barter Savant',
    summary: 'Commands Forum debates, extracts deeper barter discounts, and bends rivals through §13.9 suggestion.',
    ethicalShift: 0,
    statBonuses: { charisma: 3, cunning: 2 },
    skillBonuses: { persuasion: 3, bartering: 3 },
  },
  {
    id: 'iron_blooded',
    name: 'Iron-Blooded',
    tagline: 'Gladiatorum Brawler',
    summary: 'Hardened in alley brawls and arena pits; dominates physical fights and endures heavy punishment.',
    ethicalShift: -5,
    statBonuses: { might: 3, resilience: 3 },
    skillBonuses: { brawling: 4 },
  },
  {
    id: 'shadow_fingered',
    name: 'Shadow-Fingered',
    tagline: 'Master Thief & Smuggler',
    summary: 'Lifts weapons off Bazaar racks and Denarii from Councillors without leaving a trace.',
    ethicalShift: -15,
    statBonuses: { cunning: 3, agility: 3 },
    skillBonuses: { stealthThievery: 5 },
  },
  {
    id: 'ascetic_jurist',
    name: 'Ascetic Jurist',
    tagline: 'Pious Scholar of Lex Atlantis',
    summary: 'Deep mastery of Roman & Atlantean statutes; starts with elevated ethical standing and legal authority.',
    ethicalShift: 18,
    statBonuses: { intellect: 4, resilience: 1 },
    skillBonuses: { jurisprudence: 4 },
  },
  {
    id: 'ruthless_machiavellian',
    name: 'Ruthless Machiavellian',
    tagline: 'Pure Evil Ambition',
    summary: 'Embraces Ethica Militans unconditionally; begins on a dark moral path with unmatched coercion and intrigue.',
    ethicalShift: -28,
    statBonuses: { cunning: 3, charisma: 2, might: 1 },
    skillBonuses: { persuasion: 3, stealthThievery: 2, brawling: 1 },
  },
  {
    id: 'benevolent_steward',
    name: 'Benevolent Steward',
    tagline: 'Pure Good Patron of Citizens',
    summary: 'Beloved across the Forum; builds rapid civic bonds and earns generous trust from Codex Morum auditors.',
    ethicalShift: 28,
    statBonuses: { charisma: 3, intellect: 2, resilience: 1 },
    skillBonuses: { bartering: 2, persuasion: 2, jurisprudence: 2 },
  },
];

/**
 * The traits the player chose at creation, resolved to their definitions.
 * Unknown or legacy ids are skipped — a hand-edited save never breaks the sheet.
 * Used by the Codex character sheet so an Ascetic Jurist (or any other trait)
 * still says its name after creation (W2-PK-06).
 */
export function characterTraitsFor(campaign: CampaignState): CharacterTraitDef[] {
  return (campaign.profile.traitIds ?? [])
    .map((id) => CHARACTER_TRAITS.find((t) => t.id === id))
    .filter((t): t is CharacterTraitDef => Boolean(t));
}

export const INITIAL_MARKET_LISTINGS: MarketListing[] = [
  {
    id: 'mkt_obsidian_gladius',
    vendorName: 'Ferrarius Cassian',
    district: 'Forum Iron-Stall',
    item: {
      id: 'item_obsidian_gladius',
      name: 'Obsidian Gladius of Sodalitas',
      slot: 'weapon',
      rarity: 'Rare',
      description: 'Arena-balanced obsidian blade prized by Gladiatorum duelists and back-alley enforcers.',
      bonuses: { attack: 8, maxHp: 6 },
    },
    buyPrice: 135,
    barterMaterials: { promethium: 2, sovereignGold: 1 },
    stealDifficulty: 42,
    stock: 1,
  },
  {
    id: 'mkt_velvet_stiletto',
    vendorName: 'Nyx the Fence',
    district: 'Under-Vault Black Market',
    item: {
      id: 'item_velvet_stiletto',
      name: 'Umbra-Edged Stiletto',
      slot: 'weapon',
      rarity: 'Rare',
      description: 'Concealable void-etched stiletto ideal for sudden street fights and regulator assassinations.',
      bonuses: { attack: 9, comboBonusPct: 14 },
    },
    buyPrice: 155,
    barterMaterials: { voidShards: 1, promethium: 2 },
    stealDifficulty: 48,
    stock: 1,
  },
  {
    id: 'mkt_voltaic_halberd',
    vendorName: 'Magister Vulcan',
    district: 'Cathedral Quarter Armory',
    item: {
      id: 'item_voltaic_halberd',
      name: 'Voltaic Praetorian Halberd',
      slot: 'weapon',
      rarity: 'Epic',
      description: 'High-voltage polearm that supercharges elemental combos across tactical grids.',
      bonuses: { attack: 13, comboBonusPct: 22 },
    },
    buyPrice: 245,
    barterMaterials: { aetherCores: 2, promethium: 3 },
    stealDifficulty: 64,
    stock: 1,
  },
  {
    id: 'mkt_senatorial_cuirass',
    vendorName: 'Domina Livia',
    district: 'Marble Arcade',
    item: {
      id: 'item_senatorial_cuirass',
      name: 'Gilded Senatorial Cuirass',
      slot: 'armor',
      rarity: 'Rare',
      description: 'Filigreed ceramite breastplate worn by Imperial magistrates in hostile provinces.',
      bonuses: { armor: 6, maxHp: 22 },
    },
    buyPrice: 170,
    barterMaterials: { sovereignGold: 2, promethium: 1 },
    stealDifficulty: 52,
    stock: 1,
  },
  {
    id: 'mkt_signet_of_echoes',
    vendorName: 'Antiquarian Solon',
    district: 'Scriptorium Cloister',
    item: {
      id: 'item_signet_of_echoes',
      name: 'Signet of Liber Echoorum',
      slot: 'relic',
      rarity: 'Epic',
      description: 'Cryptographic gold seal granting commanding combat presence and combo amplification.',
      bonuses: { attack: 6, armor: 3, comboBonusPct: 18 },
    },
    buyPrice: 215,
    barterMaterials: { sovereignGold: 2, aetherCores: 1 },
    stealDifficulty: 58,
    stock: 1,
  },
  {
    id: 'mkt_aegis_core',
    vendorName: 'Artificer Thales',
    district: 'Crucible Exchange',
    item: {
      id: 'item_aegis_core',
      name: 'BFT Aegis Heuristic Core',
      slot: 'aiCore',
      rarity: 'Epic',
      description: 'Hardened AI tactical co-processor amplifying companion synergy and survivability.',
      bonuses: { attack: 5, maxHp: 18, comboBonusPct: 24 },
    },
    buyPrice: 230,
    barterMaterials: { aetherCores: 2, voidShards: 1 },
    stealDifficulty: 62,
    stock: 1,
  },
];

export function computeInitialStatsAndSkills(
  roleId: CitizenRoleId,
  traitIds: TraitId[] = []
): { stats: CharacterStats; skills: CivicSkills; ethicalScore: number } {
  const roleBase: Record<CitizenRoleId, { stats: CharacterStats; skills: CivicSkills }> = {
    arbitrator: {
      stats: { might: 6, agility: 5, intellect: 8, charisma: 7, cunning: 6, resilience: 6, luck: LUCK_NEUTRAL },
      skills: { brawling: 3, stealthThievery: 2, persuasion: 5, bartering: 4, blacksmithing: 2, jurisprudence: 6 },
    },
    tactician: {
      stats: { might: 8, agility: 6, intellect: 6, charisma: 5, cunning: 5, resilience: 8, luck: LUCK_NEUTRAL },
      skills: { brawling: 6, stealthThievery: 2, persuasion: 3, bartering: 3, blacksmithing: 5, jurisprudence: 3 },
    },
    magnate: {
      stats: { might: 5, agility: 6, intellect: 7, charisma: 8, cunning: 7, resilience: 5, luck: LUCK_NEUTRAL },
      skills: { brawling: 2, stealthThievery: 4, persuasion: 6, bartering: 7, blacksmithing: 3, jurisprudence: 4 },
    },
    inquisitor: {
      stats: { might: 6, agility: 8, intellect: 6, charisma: 5, cunning: 8, resilience: 5, luck: LUCK_NEUTRAL },
      skills: { brawling: 4, stealthThievery: 6, persuasion: 4, bartering: 3, blacksmithing: 2, jurisprudence: 4 },
    },
  };

  const base = roleBase[roleId] ?? roleBase.arbitrator;
  const stats: CharacterStats = { ...base.stats };
  const skills: CivicSkills = { ...base.skills };
  let ethicalScore = 0;

  for (const tid of traitIds.slice(0, 2)) {
    const def = CHARACTER_TRAITS.find((t) => t.id === tid);
    if (!def) continue;
    ethicalScore += def.ethicalShift;
    for (const [k, v] of Object.entries(def.statBonuses) as Array<[keyof CharacterStats, number]>) {
      if (v) stats[k] += v;
    }
    for (const [k, v] of Object.entries(def.skillBonuses) as Array<[keyof CivicSkills, number]>) {
      if (v) skills[k] += v;
    }
  }

  stats.intellect = Math.max(PLAYABLE_INTELLECT_FLOOR, stats.intellect);
  stats.charisma = Math.max(PLAYABLE_CHARISMA_FLOOR, stats.charisma);

  return {
    stats,
    skills,
    ethicalScore: Math.max(-100, Math.min(100, ethicalScore)),
  };
}

const clampStat = (value: number): number => Math.max(3, Math.min(12, Math.round(value)));

/** Small deterministic PRNG (mulberry32) so character dice rolls are reproducible in tests. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface RolledCharacter {
  stats: CharacterStats;
  skills: CivicSkills;
  ethicalScore: number;
  diceRolls: Record<keyof CharacterStats, number>;
  seed: number;
}

/**
 * Rolls randomized character stats from the role/trait baseline so players can
 * re-roll until satisfied. Each of the seven stats gains a dice-derived delta in
 * [-6, +7] over its role baseline, clamped to the game's 3–12 stat band so
 * independent rolls can naturally reach 12.
 */
export function rollCharacterStats(
  roleId: CitizenRoleId,
  traitIds: TraitId[] = [],
  seed = Math.floor(Math.random() * 0xffffffff)
): RolledCharacter {
  const base = computeInitialStatsAndSkills(roleId, traitIds);
  const rng = mulberry32(seed);
  const diceRolls = {} as Record<keyof CharacterStats, number>;
  const stats = { ...base.stats };
  (Object.keys(base.stats) as Array<keyof CharacterStats>).forEach((key) => {
    const roll = 3 + Math.floor(rng() * 16); // 3..18 (3d6-flavoured)
    const delta = Math.round(((roll - 10) / 8) * 7);
    diceRolls[key] = roll;
    const minFloor =
      key === 'intellect'
        ? PLAYABLE_INTELLECT_FLOOR
        : key === 'charisma'
          ? PLAYABLE_CHARISMA_FLOOR
          : 3;
    stats[key] = Math.max(minFloor, clampStat((base.stats[key] ?? LUCK_NEUTRAL) + delta));
  });
  return { stats, skills: base.skills, ethicalScore: base.ethicalScore, diceRolls, seed };
}

/** How strongly the player's Intellect + Charisma sway a persuasive/debate response (0..1). */
export function computePersuasionStrength(campaign: CampaignState): number {
  const intellect = campaign.characterStats.intellect ?? 5;
  const charisma = campaign.characterStats.charisma ?? 5;
  const persuasion = campaign.civicSkills.persuasion ?? 0;
  const raw = (intellect + charisma) / 2 + persuasion;
  return Math.max(0, Math.min(1, raw / 22)); // ~0.45 baseline, up to 1.0 for masters
}

/**
 * Courtship: chat or gift a prospective spouse to build a genuine bond before
 * proposing. Progress is gated by moral-alignment compatibility — a good citizen
 * spurns a tyrant's advances and vice-versa.
 */
export function courtAgent(
  campaign: CampaignState,
  agentId: string,
  approach: 'gift' | 'chat',
  input = ''
): { state: CampaignState; ok: boolean; message: string; affinityDelta: number } {
  const gate = canUseStageGatedFeature(campaign, 'courtship');
  if (!gate.allowed) return { state: campaign, ok: false, message: gate.reason, affinityDelta: 0 };
  const agent = campaign.autonomousAgents.find((a) => a.id === agentId);
  if (!agent) return { state: campaign, ok: false, message: 'Citizen not found.', affinityDelta: 0 };

  const statGate = courtshipGate(campaign.characterStats, agent.name, campaign.profile.name);
  if (!statGate.allowed) return { state: campaign, ok: false, message: statGate.reason, affinityDelta: 0 };

  const alignmentGap = Math.abs(campaign.ethicalScore - agent.ethicalScore);
  if (alignmentGap > 50) {
    return {
      state: campaign,
      ok: false,
      message: `${agent.name} rebuffs you: “Our moral compasses point to different stars, ${campaign.profile.name}. Courtship would be a lie.”`,
      affinityDelta: 0,
    };
  }

  const strength = computePersuasionStrength(campaign);
  const current = campaign.courtship ?? { agentId, progress: 0, giftsGiven: 0, chatRounds: 0 };
  const progressBase =
    approach === 'gift'
      ? 18 + Math.floor(campaign.civicSkills.bartering / 2)
      : Math.max(3, Math.round((14 + Math.floor(strength * 20)) * conversationSuccess(campaign, agent.ethicalScore)));
  const eloquence = input.trim().length >= 40 ? 4 : input.trim().length >= 12 ? 2 : 0;
  const affinityGain = approach === 'gift' ? 6 + Math.floor(strength * 4) : 4 + Math.floor(strength * 6) + eloquence;

  if (approach === 'gift' && campaign.dinarii < 40) {
    return { state: campaign, ok: false, message: 'A worthy courtship gift costs at least 40 DA.', affinityDelta: 0 };
  }

  const nextAgents = campaign.autonomousAgents.map((a) =>
    a.id !== agentId
      ? a
      : {
          ...a,
          relationship: {
            ...a.relationship,
            affinity: Math.max(-100, Math.min(100, a.relationship.affinity + affinityGain)),
            bondStatus: computeBondStatus(a.relationship.affinity + affinityGain),
            lastInteraction:
              approach === 'gift'
                ? `Accepted a courtship gift (Cycle ${campaign.cycle})`
                : `Courted in conversation (Cycle ${campaign.cycle})`,
          },
        }
  );

  const courtship: CourtshipState = {
    agentId,
    progress: Math.max(0, Math.min(100, current.agentId === agentId ? current.progress + progressBase : progressBase)),
    giftsGiven: current.agentId === agentId && approach === 'gift' ? current.giftsGiven + 1 : approach === 'gift' ? 1 : current.giftsGiven,
    chatRounds: current.agentId === agentId && approach === 'chat' ? current.chatRounds + 1 : approach === 'chat' ? 1 : current.chatRounds,
  };

  return {
    ok: true,
    affinityDelta: affinityGain,
    message:
      approach === 'gift'
        ? `${agent.name} accepts your gift (+${affinityGain} Affinity). Courtship progress ${courtship.progress}/100.`
        : `${agent.name} warms to your words (+${affinityGain} Affinity). Courtship progress ${courtship.progress}/100.`,
    state: {
      ...campaign,
      dinarii: approach === 'gift' ? campaign.dinarii - 40 : campaign.dinarii,
      autonomousAgents: nextAgents,
      courtship,
    },
  };
}

export function getMoralAlignmentInfo(ethicalScore: number): {
  title: string;
  tier: 'pure_evil' | 'evil' | 'pragmatic' | 'good' | 'pure_good';
  stigmaTag: '' | '_Schuld' | '_Culpa';
  description: string;
} {
  if (ethicalScore <= -65) {
    return {
      title: 'Pure Evil Tyrant',
      tier: 'pure_evil',
      stigmaTag: '_Culpa',
      description: 'Feared across the Forum; black-market fences bow to you while Codex Morum marks your name _Culpa.',
    };
  }
  if (ethicalScore <= -25) {
    return {
      title: 'Ruthless Schemer',
      tier: 'evil',
      stigmaTag: '_Schuld',
      description: 'Master of extortion, theft, and street intimidation. High shadow leverage, strained civic trust.',
    };
  }
  if (ethicalScore < 25) {
    return {
      title: 'Pragmatic Citizen',
      tier: 'pragmatic',
      stigmaTag: '',
      description: 'Balances Ethica Interna and Ethica Militans; free to pivot toward virtue or ruthless dominion.',
    };
  }
  if (ethicalScore < 65) {
    return {
      title: 'Virtuous Steward',
      tier: 'good',
      stigmaTag: '',
      description: 'Respected by Councils and fellow citizens; enjoys warm diplomacy and fair commerce.',
    };
  }
  return {
    title: 'Pure Good Paragon',
    tier: 'pure_good',
    stigmaTag: '',
    description: 'Living exemplar of Codex Morum; inspires deep loyalty, rapid bonds, and Council reverence.',
  };
}

export function computeBondStatus(affinity: number): BondStatus {
  if (affinity <= -50) return 'Nemesis';
  if (affinity <= -15) return 'Rival';
  if (affinity < 25) return 'Acquaintance';
  if (affinity < 55) return 'Friend';
  if (affinity < 80) return 'Confidant';
  return 'Sworn Partner';
}

export type CitizenInteractionKind =
  | 'converse'
  | 'donate'
  | 'aid_mission'
  | 'swear_bond'
  | 'manipulate'
  | 'brawl'
  | 'pickpocket'
  | 'extort';

/**
 * Wave 102 (A2) — the price of repairing Ethics rises with the deficit.
 * At or above zero a tithe pays the unified 0.4/DA rate (35 DA → 14 Ethical
 * Score). Below zero the same 35 DA buys less: gain is scaled by
 * 10 / (10 + |min(0, ethicalScore)|), rounded, and never falls below 1.
 * So one restored point costs 2.5 DA at 0, 5 DA at −10, 17.5 DA at −50 and
 * 35 DA at −100. Manipulation's Ethical Debt is a lien: the tithe services
 * the debt first and restores no Ethical Score while any debt stands.
 */
export function ethicsRepairGain(amount: number, ethicalScore: number): number {
  const base = titheEthicalGain(amount);
  if (base <= 0) return 0;
  const score = Number.isFinite(ethicalScore) ? ethicalScore : 0;
  const deficit = Math.max(0, -score);
  if (deficit <= 0) return base;
  return Math.max(1, Math.round((base * 10) / (10 + deficit)));
}

export function interactWithCitizen(
  campaign: CampaignState,
  agentId: string,
  action: CitizenInteractionKind
): { state: CampaignState; success: boolean; summary: string } {
  const agent = campaign.autonomousAgents.find((a) => a.id === agentId);
  if (!agent) {
    return { state: campaign, success: false, summary: 'Citizen not found.' };
  }

  if (action === 'converse' || action === 'swear_bond') {
    const friendGate = friendshipGate(campaign.characterStats, agent.name);
    if (!friendGate.allowed) return { state: campaign, success: false, summary: friendGate.reason };
  }

  let nextEthical = campaign.ethicalScore;
  let nextDinarii = campaign.dinarii;
  let nextDebt = campaign.alignment.ethicalDebt;
  let nextAffinity = agent.relationship.affinity;
  let nextFavors = agent.relationship.owedFavors;
  let nextCoercedCycle = agent.relationship.lastCoercedCycle;
  // DA actually taken from the target's purse by pickpocket / extort this call.
  let coercedTake = 0;
  // A truncated save may omit the mission record or carry a non-finite
  // progress; keep the ledger finite instead of propagating NaN.
  const agentMission = agent.activeMission;
  let nextMissionProgress = Number.isFinite(agentMission?.progress) ? agentMission!.progress : 0;
  const nextSkills: CivicSkills = { ...campaign.civicSkills };
  const nextStats = { ...campaign.stats };
  let summary = '';
  let success = true;
  let headline = '';

  const clampEthics = (v: number) => Math.max(-100, Math.min(100, v));
  const clampAff = (v: number) => Math.max(-100, Math.min(100, v));

  if (action === 'converse') {
    const bonus = Math.floor(campaign.characterStats.charisma / 3);
    nextAffinity = clampAff(nextAffinity + 8 + bonus);
    nextEthical = clampEthics(nextEthical + 4);
    nextSkills.persuasion += 1;
    headline = `Forum Conversation with ${agent.name}`;
    summary = `You shared spiced wine and civic counsel with ${agent.name} (+${8 + bonus} Affinity, +4 Ethical Score, +1 Persuasion).`;
  } else if (action === 'donate') {
    const cost = 35;
    if (campaign.dinarii < cost) {
      return { state: campaign, success: false, summary: `Requires ${cost} DA to donate Veritas Denarii (§A.2).` };
    }
    nextDinarii -= cost;
    nextAffinity = clampAff(nextAffinity + 15);
    if (nextDebt > 0) {
      // Wave 102 (A2): an Ethical Debt is a lien on reputation. The tithe
      // services the lien first — no Ethical Score is restored while it stands.
      const debtBefore = nextDebt;
      nextDebt = Math.max(0, nextDebt - 2);
      headline = `Veritas Donation (§A.2) to ${agent.name} — Debt Serviced`;
      summary = `Donated ${cost} Veritas Denarii to ${agent.name}'s civic fund (+15 Affinity, Ethical Debt ${debtBefore}→${nextDebt}; the tithe restores no Ethical Score while the debt stands).`;
    } else {
      // §A.2 Pragmatic Tithe — the highest ethical reward for a donation, at the
      // unified 0.4/DA rate (35 DA → +14) when sound; Wave 102 (A2) prices the
      // repair by the deficit (a −50 deficit yields +2, −100 yields +1).
      const gain = ethicsRepairGain(cost, nextEthical);
      const deficit = Math.max(0, -nextEthical);
      nextEthical = clampEthics(nextEthical + gain);
      headline = `Veritas Donation (§A.2) to ${agent.name}`;
      summary = deficit > 0
        ? `Donated ${cost} Veritas Denarii to ${agent.name}'s civic fund (+15 Affinity, +${gain} Ethical Score at a −${deficit} deficit, no Ethical Debt standing).`
        : `Donated ${cost} Veritas Denarii to ${agent.name}'s civic fund (+15 Affinity, +${gain} Ethical Score, no Ethical Debt standing).`;
    }
  } else if (action === 'aid_mission') {
    if (!agentMission) {
      return { state: campaign, success: false, summary: `${agent.name} has no active mission to aid.` };
    }
    nextAffinity = clampAff(nextAffinity + 14);
    nextEthical = clampEthics(nextEthical + 7);
    nextMissionProgress = Math.min(99, nextMissionProgress + 25);
    headline = `Civic Aid Rendered to ${agent.name}`;
    summary = `You assisted ${agent.name} with "${agentMission.title}" (+25% Mission Progress, +14 Affinity, +7 Ethical Score).`;
  } else if (action === 'swear_bond') {
    if (agent.relationship.affinity < 50) {
      return {
        state: campaign,
        success: false,
        summary: `Requires at least +50 Affinity with ${agent.name} to swear a deep bond (current: ${agent.relationship.affinity}).`,
      };
    }
    nextAffinity = clampAff(nextAffinity + 20);
    nextEthical = clampEthics(nextEthical + 8);
    nextFavors += 1;
    headline = `Sworn Bond Sealed with ${agent.name}`;
    summary = `You and ${agent.name} pledged lifelong loyalty in the Forum (+20 Affinity -> ${computeBondStatus(nextAffinity)}, +1 Owed Favor, +8 Ethical Score).`;
  } else if (action === 'manipulate') {
    // Wave 99 (W2-CRIME-ECON-98A): Manipulate is a real coercion — once per
    // citizen per cycle, paid out of the citizen's own purse (up to 55 DA).
    // Both guards run before any ethics, favour or persuasion write.
    if (agent.relationship.lastCoercedCycle === campaign.cycle) {
      return {
        state: campaign,
        success: false,
        summary: `${agent.name} has already been preyed on this cycle — their purse is off-limits until the next cycle.`,
      };
    }
    const purse = Number.isFinite(agent.dinarii) ? Math.min(55, Math.max(0, agent.dinarii)) : 0;
    if (purse <= 0) {
      return {
        state: campaign,
        success: false,
        summary: `${agent.name}'s purse is empty — there is nothing to manipulate out of them this cycle.`,
      };
    }
    const power = campaign.characterStats.charisma * 4 + campaign.civicSkills.persuasion * 6 + campaign.characterStats.cunning * 3;
    const threshold = 44 + Math.round(agent.ethicalScore * 0.25);
    nextEthical = clampEthics(nextEthical - 11);
    if (power >= threshold) {
      coercedTake = purse;
      nextCoercedCycle = campaign.cycle;
      nextFavors += 1;
      nextDinarii += purse;
      nextSkills.persuasion += 1;
      nextAffinity = clampAff(nextAffinity - 6);
      nextStats.manipulationsPulled += 1;
      // Wave 102 (A2): every successful manipulation accrues one Ethical Debt
      // (capped at 30). Debt is the lien that blocks a tithe from restoring
      // Ethics until serviced; 24 unpaid manipulations reach Infamia.
      nextDebt = Math.min(30, nextDebt + 1);
      headline = `Art of Suggestion (§13.9) on ${agent.name}`;
      summary = `You subtly manipulated ${agent.name} into granting an Owed Favor and ${purse} DA (-11 Ethical Score, -6 Affinity, +1 Ethical Debt, +1 Persuasion).`;
    } else {
      success = false;
      nextAffinity = clampAff(nextAffinity - 16);
      headline = `Manipulation Detected by ${agent.name}`;
      summary = `${agent.name} saw through your manipulation attempt (Power ${power} vs ${threshold}; -16 Affinity, -11 Ethical Score).`;
    }
  } else if (action === 'brawl') {
    const power =
      campaign.characterStats.might * 5 +
      campaign.civicSkills.brawling * 7 +
      campaign.characterStats.resilience * 3;
    const enemyMight = agent.role === 'civis_gladiator' ? 68 : 48;
    nextEthical = clampEthics(nextEthical - 12);
    nextSkills.brawling += 1;
    if (power >= enemyMight) {
      const winnings = 65;
      nextDinarii += winnings;
      nextAffinity = clampAff(nextAffinity - 18);
      nextStats.brawlsWon += 1;
      headline = `Street Brawl Won Against ${agent.name}`;
      summary = `You floored ${agent.name} in a rough Forum brawl, claiming ${winnings} DA (+1 Brawling, -18 Affinity, -12 Ethical Score).`;
    } else {
      success = false;
      const loss = Math.min(nextDinarii, 25);
      nextDinarii -= loss;
      nextAffinity = clampAff(nextAffinity - 14);
      headline = `Bruised in Street Brawl with ${agent.name}`;
      summary = `${agent.name} got the better of you in the brawl (Might+Brawling ${power} vs ${enemyMight}; lost ${loss} DA, +1 Brawling learned, -12 Ethical Score).`;
    }
  } else if (action === 'pickpocket') {
    if (agent.relationship.lastCoercedCycle === campaign.cycle) {
      return {
        state: campaign,
        success: false,
        summary: `${agent.name} has already been preyed on this cycle — their purse is off-limits until the next cycle.`,
      };
    }
    const loot = Math.min(80, Math.max(0, agent.dinarii));
    if (loot <= 0) {
      return {
        state: campaign,
        success: false,
        summary: `${agent.name}'s purse is empty — there is nothing to steal this cycle.`,
      };
    }
    const stealthPower =
      campaign.characterStats.cunning * 5 +
      campaign.civicSkills.stealthThievery * 7 +
      campaign.characterStats.agility * 3;
    const difficulty = 60 + (agent.stats?.cunning ?? 5) * 6;
    nextEthical = clampEthics(nextEthical - 16);
    nextCoercedCycle = campaign.cycle;
    if (stealthPower >= difficulty) {
      coercedTake = loot;
      nextDinarii += loot;
      nextSkills.stealthThievery += 1;
      nextStats.theftsPulled += 1;
      headline = `Silent Pickpocket on ${agent.name}`;
      summary = `You lifted ${loot} DA right out of ${agent.name}'s purse undetected (+1 Stealth/Thievery, -16 Ethical Score).`;
    } else {
      success = false;
      const fine = Math.min(nextDinarii, 45);
      nextDinarii -= fine;
      nextAffinity = clampAff(nextAffinity - 26);
      nextDebt = Math.min(30, nextDebt + 2);
      headline = `Caught Stealing from ${agent.name}`;
      summary = `${agent.name} caught your hand in their pouch! Fined ${fine} DA (-26 Affinity, -16 Ethical Score, +2 Ethical Debt).`;
    }
  } else if (action === 'extort') {
    if (agent.relationship.lastCoercedCycle === campaign.cycle) {
      return {
        state: campaign,
        success: false,
        summary: `${agent.name} has already been preyed on this cycle — their purse is off-limits until the next cycle.`,
      };
    }
    const tribute = Math.min(115, Math.max(0, agent.dinarii));
    if (tribute <= 0) {
      return {
        state: campaign,
        success: false,
        summary: `${agent.name}'s purse is empty — there is nothing to extort this cycle.`,
      };
    }
    coercedTake = tribute;
    nextDinarii += tribute;
    nextAffinity = clampAff(nextAffinity - 30);
    nextEthical = clampEthics(nextEthical - 24);
    nextDebt = Math.min(30, nextDebt + 2);
    nextCoercedCycle = campaign.cycle;
    nextStats.manipulationsPulled += 1;
    headline = `Ruthless Extortion of ${agent.name}`;
    summary = `You ruthlessly terrorized and extorted ${agent.name} for +${tribute} DA (-30 Affinity -> ${computeBondStatus(nextAffinity)}, -24 Ethical Score).`;
  }

  const entry: PolityChronicleEntry = {
    id: `chron_life_${Date.now()}_${campaign.polityTick}`,
    cycle: campaign.cycle,
    tick: campaign.polityTick + 1,
    speakers: [campaign.profile.name, agent.name],
    kind: 'civic_life',
    headline,
    body: summary,
    clauseRef: action === 'donate' ? '§A.2' : action === 'manipulate' ? '§13.9' : 'Codex Morum',
  };

  // Genuine courting actions (chat, gifts, loyalty, shared labour) also deepen
  // a courtship bond, so courting naturally accrues through civic life.
  const isCourtshipAction = success && ['converse', 'donate', 'aid_mission', 'swear_bond'].includes(action);
  const priorCourtship = campaign.courtship ?? { agentId, progress: 0, giftsGiven: 0, chatRounds: 0 };
  const nextCourtship: CourtshipState | undefined = isCourtshipAction
    ? {
        agentId,
        progress: Math.min(
          100,
          (priorCourtship.agentId === agentId ? priorCourtship.progress : 0) + 20
        ),
        giftsGiven: priorCourtship.agentId === agentId ? priorCourtship.giftsGiven : 0,
        chatRounds: priorCourtship.agentId === agentId ? priorCourtship.chatRounds : 0,
      }
    : campaign.courtship;

  return {
    success,
    summary,
    state: {
      ...campaign,
      dinarii: nextDinarii,
      ethicalScore: nextEthical,
      civicSkills: nextSkills,
      stats: nextStats,
      courtship: nextCourtship,
      alignment: {
        ...campaign.alignment,
        ethicalDebt: nextDebt,
        shadow:
          action === 'manipulate' || action === 'pickpocket' || action === 'extort'
            ? campaign.alignment.shadow + 6
            : campaign.alignment.shadow,
        tyranny:
          action === 'brawl' || action === 'extort'
            ? campaign.alignment.tyranny + 6
            : campaign.alignment.tyranny,
        symbiosis:
          action === 'converse' || action === 'donate' || action === 'aid_mission' || action === 'swear_bond'
            ? campaign.alignment.symbiosis + 5
            : campaign.alignment.symbiosis,
      },
      autonomousAgents: campaign.autonomousAgents.map((a) =>
        a.id === agentId
          ? {
              ...a,
              activeMission: agentMission
                ? { ...agentMission, progress: nextMissionProgress }
                : a.activeMission,
              relationship: {
                affinity: nextAffinity,
                bondStatus: computeBondStatus(nextAffinity),
                owedFavors: nextFavors,
                lastInteraction: headline,
                ...(nextCoercedCycle !== undefined ? { lastCoercedCycle: nextCoercedCycle } : {}),
              },
              dinarii: Math.max(0, a.dinarii - coercedTake),
            }
          : a
      ),
      polityChronicle: [entry, ...campaign.polityChronicle].slice(0, 28),
      culturaeEntries:
        action === 'extort'
          ? appendCulturaeEvent(campaign, {
              title: `Exemplum Infamiae: The Extortion of ${agent.name}`,
              latinSubtitle: 'Codex Infamiae · Pure Evil Chronicle',
              category: 'Exemplum Infamiae',
              clauseRef: '§8.6 / §M.8',
              encounteredIn: agent.location,
              summary: `Forum bards whisper in dread of how ${campaign.profile.name} ruthlessly extorted ${agent.name} for ${coercedTake} DA.`,
              fullLoreExplanation: `Recorded in Cycle ${campaign.cycle} as an Exemplum Infamiae (§14.2): ${campaign.profile.name} cast aside Ethica Interna and coerced ${agent.name} into tribute. Fear now precedes their footsteps across the Imperium.`,
            })
          : action === 'swear_bond'
            ? appendCulturaeEvent(campaign, {
                title: `The Pact of ${campaign.profile.name} & ${agent.name}`,
                latinSubtitle: 'Concordia Civium · §4.4',
                category: 'Player Deed',
                clauseRef: '§4.4 / §M.1',
                encounteredIn: 'Forum of Echoes',
                summary: `${campaign.profile.name} and ${agent.name} sealed a lifelong civic bond celebrated across the Forum.`,
                fullLoreExplanation: `Inscribed in Cycle ${campaign.cycle}: Amidst imperial intrigue, ${campaign.profile.name} and ${agent.name} swore mutual loyalty under §4.4 Concordia Potentia Est, elevating their bond to ${computeBondStatus(nextAffinity)}.`,
              })
            : campaign.culturaeEntries,
      markusBriefing: `“${summary}”`,
    },
  };
}

export function performPurgatioRitual(campaign: CampaignState): { state: CampaignState; ok: boolean; message: string } {
  const cost = 60;
  if (campaign.dinarii < cost) {
    return { state: campaign, ok: false, message: `Requires ${cost} DA token restitution for §8.6 Purgatio.` };
  }
  const nextEthical = Math.min(100, campaign.ethicalScore + 22);
  const nextDebt = Math.max(0, campaign.alignment.ethicalDebt - 5);
  return {
    ok: true,
    message: 'Purgatio (§8.6) completed: +22 Ethical Score and -5 Ethical Debt.',
    state: {
      ...campaign,
      dinarii: campaign.dinarii - cost,
      ethicalScore: nextEthical,
      alignment: { ...campaign.alignment, ethicalDebt: nextDebt },
      markusBriefing: '“Your Purgatio confession was entered into the Hall of the Void. Your ethical standing rises.”',
    },
  };
}

export function getEffectiveBuyPrice(listing: MarketListing, campaign: CampaignState): number {
  const discountPct = Math.min(
    35,
    campaign.civicSkills.bartering * 2 + Math.floor(campaign.characterStats.charisma * 1.2)
  );
  return Math.max(40, Math.round(listing.buyPrice * (1 - discountPct / 100)));
}

export function getStealSuccessScore(listing: MarketListing, campaign: CampaignState): {
  playerScore: number;
  difficulty: number;
  willSucceed: boolean;
} {
  const playerScore =
    campaign.characterStats.cunning * 5 +
    campaign.civicSkills.stealthThievery * 7 +
    campaign.characterStats.agility * 3;
  return {
    playerScore,
    difficulty: listing.stealDifficulty,
    willSucceed: playerScore >= listing.stealDifficulty,
  };
}

export function buyMarketItem(
  campaign: CampaignState,
  listingId: string
): { state: CampaignState; ok: boolean; message: string } {
  const listing = campaign.marketListings.find((m) => m.id === listingId);
  if (!listing || listing.stock <= 0) {
    return { state: campaign, ok: false, message: 'Item is out of stock.' };
  }
  const price = getEffectiveBuyPrice(listing, campaign);
  if (campaign.dinarii < price) {
    return { state: campaign, ok: false, message: `Need ${price} DA to purchase ${listing.item.name}.` };
  }

  const newItem = { ...listing.item, id: `${listing.item.id}_bought_${Date.now()}` };
  return {
    ok: true,
    message: `Purchased ${listing.item.name} from ${listing.vendorName} for ${price} DA (+2 Ethical Score).`,
    state: {
      ...campaign,
      dinarii: campaign.dinarii - price,
      ethicalScore: Math.min(100, campaign.ethicalScore + 2),
      civicSkills: { ...campaign.civicSkills, bartering: campaign.civicSkills.bartering + 1 },
      inventory: [newItem, ...campaign.inventory],
      marketListings: campaign.marketListings.map((m) =>
        m.id === listingId ? { ...m, stock: m.stock - 1 } : m
      ),
      markusBriefing: `“Acquired ${listing.item.name} cleanly at ${listing.district}. Equip it before your next engagement.”`,
    },
  };
}

export function barterMarketItem(
  campaign: CampaignState,
  listingId: string
): { state: CampaignState; ok: boolean; message: string } {
  const listing = campaign.marketListings.find((m) => m.id === listingId);
  if (!listing || listing.stock <= 0) {
    return { state: campaign, ok: false, message: 'Item is no longer available for barter.' };
  }

  for (const [resKey, amt] of Object.entries(listing.barterMaterials) as Array<[ResourceId, number]>) {
    if ((campaign.resources[resKey] ?? 0) < amt) {
      return { state: campaign, ok: false, message: `Insufficient ${resKey} to barter for ${listing.item.name}.` };
    }
  }

  const nextResources = { ...campaign.resources };
  for (const [resKey, amt] of Object.entries(listing.barterMaterials) as Array<[ResourceId, number]>) {
    nextResources[resKey] -= amt;
  }

  const newItem = { ...listing.item, id: `${listing.item.id}_bartered_${Date.now()}` };
  return {
    ok: true,
    message: `Bartered resources with ${listing.vendorName} for ${listing.item.name} (+1 Bartering, +3 Ethical Score).`,
    state: {
      ...campaign,
      resources: nextResources,
      ethicalScore: Math.min(100, campaign.ethicalScore + 3),
      civicSkills: { ...campaign.civicSkills, bartering: campaign.civicSkills.bartering + 1 },
      inventory: [newItem, ...campaign.inventory],
      marketListings: campaign.marketListings.map((m) =>
        m.id === listingId ? { ...m, stock: m.stock - 1 } : m
      ),
      markusBriefing: `“Shrewd barter with ${listing.vendorName}. You secured ${listing.item.name} without spending a single Denarius.”`,
    },
  };
}

export function stealMarketItem(
  campaign: CampaignState,
  listingId: string
): { state: CampaignState; ok: boolean; message: string } {
  const listing = campaign.marketListings.find((m) => m.id === listingId);
  if (!listing || listing.stock <= 0) {
    return { state: campaign, ok: false, message: 'Stall rack is already empty.' };
  }

  const check = getStealSuccessScore(listing, campaign);
  const nextSkills: CivicSkills = {
    ...campaign.civicSkills,
    stealthThievery: campaign.civicSkills.stealthThievery + 1,
  };

  if (check.willSucceed) {
    const stolenItem = { ...listing.item, id: `${listing.item.id}_stolen_${Date.now()}` };
    return {
      ok: true,
      message: `Heist succeeded! Stole ${listing.item.name} from ${listing.vendorName} (-18 Ethical Score, +1 Stealth/Thievery).`,
      state: {
        ...campaign,
        ethicalScore: Math.max(-100, campaign.ethicalScore - 18),
        civicSkills: nextSkills,
        alignment: {
          ...campaign.alignment,
          shadow: campaign.alignment.shadow + 8,
          ethicalDebt: Math.min(30, campaign.alignment.ethicalDebt + 1),
        },
        stats: {
          ...campaign.stats,
          theftsPulled: campaign.stats.theftsPulled + 1,
        },
        inventory: [stolenItem, ...campaign.inventory],
        marketListings: campaign.marketListings.map((m) =>
          m.id === listingId ? { ...m, stock: m.stock - 1 } : m
        ),
        culturaeEntries: appendCulturaeEvent(campaign, {
          title: `The Heist of ${listing.item.name}`,
          latinSubtitle: 'Nota Satirica · Under-Vault Ballad',
          category: 'Nota Satirica',
          clauseRef: '§14.2 / §8.7',
          encounteredIn: listing.district,
          summary: `${campaign.profile.name} lifted ${listing.item.name} straight from ${listing.vendorName}'s stall without paying a Denarius.`,
          fullLoreExplanation: `Satirized in Cycle ${campaign.cycle} across the Under-Vault taverns: while Enforcers patrolled ${listing.district}, ${campaign.profile.name} vanished with ${listing.item.name}, leaving ${listing.vendorName} clutching an empty velvet rack.`,
        }),
        markusBriefing: `“Clean heist at ${listing.district}. ${listing.item.name} is yours for zero Denarii—though Codex Morum noticed.”`,
      },
    };
  }

  const fine = Math.min(campaign.dinarii, 50);
  return {
    ok: false,
    message: `Caught trying to steal ${listing.item.name} (Stealth ${check.playerScore} vs DC ${check.difficulty})! Fined ${fine} DA, -14 Ethical Score, +1 Stealth learned.`,
    state: {
      ...campaign,
      dinarii: campaign.dinarii - fine,
      ethicalScore: Math.max(-100, campaign.ethicalScore - 14),
      civicSkills: nextSkills,
      alignment: {
        ...campaign.alignment,
        ethicalDebt: Math.min(30, campaign.alignment.ethicalDebt + 2),
      },
      markusBriefing: `“Enforcers caught your fingers on ${listing.vendorName}’s stall (-${fine} DA). Raise Cunning or Stealth/Thievery before trying again.”`,
    },
  };
}

// ============================================================================
// MARRIAGES & IMPERIAL LINEAGE (MATRIMONIUM & DOMUS IMPERII)
// ============================================================================

export function createInitialDynastyState(profile: CharacterProfile): DynastyState {
  const tokens = profile.name.trim().split(/\s+/);
  const surname = tokens.length > 1 ? tokens[tokens.length - 1] : tokens[0] || 'Atlantis';
  return {
    houseName: `Domus ${surname}`,
    generation: 1,
    spouseAgentId: null,
    spouseName: null,
    marriedCycle: null,
    heirs: [],
    ancestors: [],
    activeArgument: null,
  };
}

function spouseRoleTrait(role: string): TraitId {
  switch (role) {
    case 'consiliarius_legalis':
    case 'legifer':
      return 'ascetic_jurist';
    case 'consiliarius_ethicorum':
      return 'benevolent_steward';
    case 'custos_umbrae':
      return 'shadow_fingered';
    case 'civis_gladiator':
      return 'iron_blooded';
    case 'civis_merchant':
      return 'silver_tongued';
    default:
      return 'ruthless_machiavellian';
  }
}

export function proposeMarriage(
  campaign: CampaignState,
  agentId: string
): { state: CampaignState; ok: boolean; message: string } {
  const agent = campaign.autonomousAgents.find((a) => a.id === agentId);
  if (!agent) {
    return { state: campaign, ok: false, message: 'Citizen not found in the Polity.' };
  }
  if (campaign.dynasty.spouseAgentId) {
    return {
      state: campaign,
      ok: false,
      message: `Already bound in matrimony to ${campaign.dynasty.spouseName}. Dissolve the union first if you wish to remarry.`,
    };
  }

  // Courtship is required: chat, gifts and a compatible moral compass must
  // precede a Matrimonium pact — no cold marriage proposals are accepted.
  const courtship = campaign.courtship;
  if (!courtship || courtship.agentId !== agentId || courtship.progress < 60) {
    return {
      state: campaign,
      ok: false,
      message: `${agent.name} insists on genuine courtship first — converse and bestow gifts until your bond is at least 60/100 (currently ${courtship && courtship.agentId === agentId ? courtship.progress : 0}/100).`,
    };
  }

  const alignmentGap = Math.abs(campaign.ethicalScore - agent.ethicalScore);
  if (alignmentGap > 50) {
    return {
      state: campaign,
      ok: false,
      message: `${agent.name} (ethical ${agent.ethicalScore}) refuses: your moral compass (${campaign.ethicalScore}) is too opposed for a lasting union.`,
    };
  }

  if (agent.relationship.affinity < 45) {
    return {
      state: campaign,
      ok: false,
      message: `${agent.name} requires at least 45 Affinity (currently ${agent.relationship.affinity}) before accepting a Matrimonium pact.`,
    };
  }

  const nextAgents = campaign.autonomousAgents.map((a) => {
    if (a.id !== agentId) return a;
    const nextAffinity = Math.min(100, a.relationship.affinity + 25);
    return {
      ...a,
      loyalty: Math.min(100, a.loyalty + 14),
      relationship: {
        ...a.relationship,
        affinity: nextAffinity,
        bondStatus: 'Sworn Partner' as BondStatus,
        owedFavors: a.relationship.owedFavors + 2,
        lastInteraction: `Wed in Imperial Matrimonium (Cycle ${campaign.cycle})`,
      },
    };
  });

  const chronEntry: PolityChronicleEntry = {
    id: `chron_wed_${Date.now()}`,
    cycle: campaign.cycle,
    tick: campaign.polityTick,
    speakers: [campaign.profile.name, agent.name],
    kind: 'civic_life',
    headline: `Imperial Matrimonium: ${campaign.profile.name} & ${agent.name}`,
    body: `${campaign.profile.name} and ${agent.name} (${agent.officeTitle}) sealed the vows of ${campaign.dynasty.houseName} before the Forum of Echoes.`,
    clauseRef: '§4.4 Domus Lex',
  };

  const spousePersona = generatePersona(campaign.cycle * 6173 + agent.id.length * 31, agent.gender ?? 'female');

  return {
    ok: true,
    message: `Matrimonium sealed with ${agent.name}! ${campaign.dynasty.houseName} can now raise and tutor Imperial Heirs (+10 Ethical Score, +2 Favors).`,
    state: {
      ...campaign,
      ethicalScore: Math.min(100, campaign.ethicalScore + 10),
      autonomousAgents: nextAgents,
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
        persona: spousePersona.persona,
        history: spousePersona.history,
      },
      dynasty: {
        ...campaign.dynasty,
        spouseAgentId: agent.id,
        spouseName: agent.name,
        marriedCycle: campaign.cycle,
      },
      polityChronicle: [chronEntry, ...campaign.polityChronicle].slice(0, 40),
      culturaeEntries: appendCulturaeEvent(campaign, {
        title: `The Wedding of ${campaign.dynasty.houseName}`,
        latinSubtitle: 'Matrimonium Imperii · §4.4',
        category: 'Player Deed',
        clauseRef: '§4.4 / Vol. 14',
        encounteredIn: 'Cathedral Forum of Atlantis',
        summary: `${campaign.profile.name} wed ${agent.name} (${agent.officeTitle}), founding a dynastic alliance within the Imperium.`,
        fullLoreExplanation: `Celebrated in Cycle ${campaign.cycle}: Under the banners of ${campaign.dynasty.houseName}, ${campaign.profile.name} and ${agent.name} united bloodline and doctrinal office, securing generational continuity for Lex Atlantis.`,
      }),
      markusBriefing: `“A shrewd and celebrated union, ${campaign.profile.name}. ${agent.name}’s council standing strengthens ${campaign.dynasty.houseName}—see to your lineage soon.”`,
    },
  };
}

export function dissolveMarriage(campaign: CampaignState): { state: CampaignState; ok: boolean; message: string } {
  if (!campaign.dynasty.spouseAgentId) {
    return { state: campaign, ok: false, message: 'You are not currently married.' };
  }
  const formerSpouse = campaign.dynasty.spouseName ?? 'former spouse';
  const spouseId = campaign.dynasty.spouseAgentId;

  const nextAgents = campaign.autonomousAgents.map((a) =>
    a.id === spouseId
      ? {
          ...a,
          loyalty: Math.max(20, a.loyalty - 15),
          relationship: {
            ...a.relationship,
            affinity: Math.max(-100, a.relationship.affinity - 35),
            bondStatus: computeBondStatus(Math.max(-100, a.relationship.affinity - 35)),
            lastInteraction: `Divortium Imperii filed (Cycle ${campaign.cycle})`,
          },
        }
      : a
  );

  return {
    ok: true,
    message: `Divortium Imperii finalized with ${formerSpouse} (-12 Ethical Score).`,
    state: {
      ...campaign,
      ethicalScore: Math.max(-100, campaign.ethicalScore - 12),
      autonomousAgents: nextAgents,
      dynasty: {
        ...campaign.dynasty,
        spouseAgentId: null,
        spouseName: null,
        marriedCycle: null,
      },
      markusBriefing: `“Your union with ${formerSpouse} has been formally annulled before Concilium Legale.”`,
    },
  };
}

/**
 * Wave 43 — deterministic birth dice for an heir's six inherited stats.
 * FNV-1a over `<seed>:<stat>` maps to −2..+2, so two children of the same
 * parents and doctrine still differ, while a reload of the same birth is
 * identical. Fortune (`luck`) is never rolled here: it stays the exact
 * parental average.
 */
export function heirStatVariance(seedKey: string, stat: string): number {
  let hash = 0x811c9dc5;
  const key = `${seedKey}:${stat}`;
  for (let i = 0; i < key.length; i += 1) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return ((hash >>> 0) % 5) - 2;
}

/**
 * Wave 88 — the Trait Standard reaches the birth, not only the scaffold.
 * Returns the child's inherited trait ids from the parent-trait pair.
 *
 * With the policy inactive, or no approved traits listed, the historical
 * parent-pair behaviour is unchanged. While the standard is in force a
 * rejected parent trait is never inherited; and if no surviving parent trait
 * is approved, the first approved trait in policy order replaces the second
 * parent trait (then rejected traits are filtered out).
 */
export function inheritedHeirTraits(
  playerTrait: TraitId,
  partnerTrait: TraitId,
  policy: EugenicsPolicy | null | undefined
): TraitId[] {
  const pair: TraitId[] = playerTrait === partnerTrait ? [playerTrait] : [playerTrait, partnerTrait];
  if (!policy || policy.active !== true) return pair;
  const approved = Array.isArray(policy.approvedTraits) ? policy.approvedTraits : [];
  if (approved.length === 0) return pair;
  const rejected = Array.isArray(policy.rejectedTraits) ? policy.rejectedTraits : [];
  // `isHeirFit` lets a rejected trait win over an approved one; a trait named
  // in both lists therefore cannot count as the standard's approved trait.
  const usableApproved = approved.filter((trait) => !rejected.includes(trait));
  let slots = pair;
  if (!slots.some((trait) => usableApproved.includes(trait))) {
    const replacement = usableApproved[0];
    if (replacement) slots = [slots[0], replacement];
  }
  return slots.filter((trait) => !rejected.includes(trait));
}

/**
 * Wave 102 (A3) — a child's birth ordinal is stamped at birth and the dynasty
 * counter only ever moves forward. Branding or removing an heir from the roster
 * therefore no longer changes the sex or the dice of the next child.
 */
type BirthStampedHeir = DynastyHeir & { birthOrdinal: number };
type BirthCountedDynasty = CampaignState['dynasty'] & { heirsBorn?: number };

/** The ordinal the next child born into this dynasty will receive. */
export function nextHeirBirthOrdinal(campaign: CampaignState): number {
  const recorded = (campaign.dynasty as BirthCountedDynasty).heirsBorn;
  const counter = typeof recorded === 'number' && Number.isFinite(recorded) ? recorded : 0;
  const stamped = campaign.dynasty.heirs.reduce((max, heir) => {
    const ordinal = (heir as Partial<BirthStampedHeir>).birthOrdinal;
    return Math.max(max, typeof ordinal === 'number' && Number.isFinite(ordinal) ? ordinal : 0);
  }, 0);
  return Math.max(counter, stamped, campaign.dynasty.heirs.length) + 1;
}

/** Birth sex follows the ordinal, never the current roster length (1st child = daughter). */
export function heirGenderForOrdinal(birthOrdinal: number): 'male' | 'female' {
  return birthOrdinal % 2 === 1 ? 'female' : 'male';
}

export function welcomeHeir(
  campaign: CampaignState,
  heirName: string,
  doctrineFocus: HeirDoctrineFocus
): { state: CampaignState; ok: boolean; message: string } {
  if (!campaign.dynasty.spouseAgentId || !campaign.dynasty.spouseName) {
    return { state: campaign, ok: false, message: 'You must be married to a citizen before welcoming a dynastic heir.' };
  }
  if (campaign.lineageLaws.includes('sterilization')) {
    return {
      state: campaign,
      ok: false,
      message: '§1.3 Order of Sterilization stands: the lineage is sealed against further issue. Repeal the law as Imperator to welcome heirs again.',
    };
  }
  const cleanName = heirName.trim();
  if (!cleanName) {
    return { state: campaign, ok: false, message: 'Inscribe a name for the newborn heir.' };
  }
  const endowmentCost = 50;
  if (campaign.dinarii < endowmentCost) {
    return { state: campaign, ok: false, message: `Requires ${endowmentCost} DA civic registry endowment.` };
  }

  const spouse = campaign.autonomousAgents.find((a) => a.id === campaign.dynasty.spouseAgentId);
  const playerTrait = campaign.profile.traitIds?.[0] ?? 'ascetic_jurist';
  const partnerTrait = spouse ? spouseRoleTrait(spouse.role) : 'silver_tongued';
  const inheritedTraitIds: TraitId[] = inheritedHeirTraits(
    playerTrait,
    partnerTrait,
    campaign.eugenicsPolicy
  );

  const focusStats: Record<HeirDoctrineFocus, CharacterStats> = {
    Martial: { might: 3, agility: 2, intellect: 1, charisma: 1, cunning: 1, resilience: 3 },
    Jurisprudence: { might: 1, agility: 1, intellect: 3, charisma: 3, cunning: 2, resilience: 1 },
    Intrigue: { might: 1, agility: 3, intellect: 2, charisma: 2, cunning: 3, resilience: 1 },
    Commerce: { might: 1, agility: 2, intellect: 2, charisma: 3, cunning: 2, resilience: 1 },
  };

  // Inherit a portion of both parents' stats (so a stronger or weaker spouse
  // changes the child), shaped by the doctrine focus, plus Wave 43 birth dice
  // (−2..+2 per main stat). Wave 102 (A3): the dice key is the stamped birth
  // ordinal, not the chosen name, so renaming a child never rerolls them.
  const playerStats = campaign.characterStats;
  const birthOrdinal = nextHeirBirthOrdinal(campaign);
  const heirDiceSeed = `${campaign.profile.name}|${campaign.dynasty.houseName}|${campaign.dynasty.spouseAgentId ?? ''}|${campaign.dynasty.spouseName ?? ''}|${spouse?.role ?? ''}|${campaign.cycle}|${birthOrdinal}|${doctrineFocus}`;
  const rolled = (stat: 'might' | 'agility' | 'intellect' | 'charisma' | 'cunning' | 'resilience') =>
    clampStat(
      Math.round(
        4 +
          focusStats[doctrineFocus][stat] +
          ((playerStats[stat] ?? 6) + (spouse?.stats?.[stat] ?? playerStats[stat] ?? 6)) / 6
      ) +
        heirStatVariance(heirDiceSeed, stat)
    );
  const heirStats: CharacterStats = {
    might: rolled('might'),
    agility: rolled('agility'),
    intellect: rolled('intellect'),
    charisma: rolled('charisma'),
    cunning: rolled('cunning'),
    resilience: rolled('resilience'),
    // Fortune is inherited from both bloodlines (missing legacy values default to 6).
    luck: clampStat(
      Math.round(((playerStats.luck ?? 6) + (spouse?.stats?.luck ?? 6)) / 2)
    ),
  };
  const heirGender: 'male' | 'female' = heirGenderForOrdinal(birthOrdinal);

  const stanceByFocus: Record<HeirDoctrineFocus, PoliticalStance> = {
    Martial: 'Iron Tyranny',
    Jurisprudence: 'AI Symbiosis',
    Intrigue: 'Shadow Intrigue',
    Commerce: 'Civic Reform',
  };

  const isFirstHeir = campaign.dynasty.heirs.length === 0;
  const persona = generatePersona(campaign.cycle * 7919 + campaign.dynasty.heirs.length * 131, heirGender);
  const newHeir: BirthStampedHeir = {
    id: `heir_${Date.now()}_${campaign.dynasty.heirs.length}`,
    name: cleanName,
    birthOrdinal,
    gender: heirGender,
    stats: heirStats,
    generation: campaign.dynasty.generation + 1,
    bornCycle: campaign.cycle,
    ageCycles: 1,
    parentSpouseName: campaign.dynasty.spouseName,
    inheritedTraitIds,
    potentialStats: focusStats[doctrineFocus],
    doctrineFocus,
    isDesignatedHeir: isFirstHeir,
    tutoringLevel: 0,
    affinity: 62,
    politicalStance: stanceByFocus[doctrineFocus],
    autonomyMood: 'Harmonious',
    willingToJoinMission: true,
    persona: persona.persona,
    history: persona.history,
  };

  const chronEntry: PolityChronicleEntry = {
    id: `chron_heir_${Date.now()}`,
    cycle: campaign.cycle,
    tick: campaign.polityTick,
    speakers: [campaign.profile.name, campaign.dynasty.spouseName],
    kind: 'civic_life',
    headline: `Heir Born to ${campaign.dynasty.houseName}: ${cleanName}`,
    body: `${cleanName} (Gen ${newHeir.generation}) was entered into the Imperial Lineage Registry under ${doctrineFocus} tutelage.`,
    clauseRef: '§0.7 Domus Imperii',
  };

  const nextDynasty: BirthCountedDynasty = {
    ...campaign.dynasty,
    heirsBorn: birthOrdinal,
    heirs: [...campaign.dynasty.heirs, newHeir],
  };

  return {
    ok: true,
    message: `${cleanName} entered the lineage of ${campaign.dynasty.houseName} (Generation ${newHeir.generation})!`,
    state: {
      ...campaign,
      dinarii: campaign.dinarii - endowmentCost,
      ethicalScore: Math.min(100, campaign.ethicalScore + 5),
      dynasty: nextDynasty,
      polityChronicle: [chronEntry, ...campaign.polityChronicle].slice(0, 40),
      culturaeEntries: appendCulturaeEvent(campaign, {
        title: `Birth of Heir ${cleanName}`,
        latinSubtitle: `${campaign.dynasty.houseName} · Generation ${newHeir.generation}`,
        category: 'Player Deed',
        clauseRef: '§0.7 / Vol. 14',
        encounteredIn: 'Hall of Lineage',
        summary: `${campaign.profile.name} and ${campaign.dynasty.spouseName} welcomed ${cleanName}, trained in ${doctrineFocus} doctrine.`,
        fullLoreExplanation: `Recorded in Cycle ${campaign.cycle}: The bloodline of ${campaign.dynasty.houseName} endures. Carrying inherited traits (${inheritedTraitIds.join(', ')}), ${cleanName} stands ready to carry the torch of Atlantis across generations.`,
      }),
      markusBriefing: `“Long live ${cleanName} of ${campaign.dynasty.houseName}! Tutor your heir well before the mantle passes.”`,
    },
  };
}

export function tutorHeir(
  campaign: CampaignState,
  heirId: string
): { state: CampaignState; ok: boolean; message: string } {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir) return { state: campaign, ok: false, message: 'Heir not found in lineage.' };
  if (heir.tutoringLevel >= 3) {
    return { state: campaign, ok: false, message: `${heir.name} has already mastered all 3 Tiers of Imperial Tutelage.` };
  }
  const cost = 75;
  if (campaign.dinarii < cost) {
    return { state: campaign, ok: false, message: `Need ${cost} DA to fund doctrinal tutelage.` };
  }

  const statKeyByFocus: Record<HeirDoctrineFocus, keyof CharacterStats> = {
    Martial: 'might',
    Jurisprudence: 'intellect',
    Intrigue: 'cunning',
    Commerce: 'charisma',
  };
  const key = statKeyByFocus[heir.doctrineFocus];
  const guardianshipBonus = campaign.lineageLaws.includes('successor_guardianship') ? 1 : 0;
  const statGain = 2 + guardianshipBonus;

  const nextHeirs = campaign.dynasty.heirs.map((h) =>
    h.id === heirId
      ? {
          ...h,
          tutoringLevel: h.tutoringLevel + 1,
          potentialStats: {
            ...h.potentialStats,
            [key]: (h.potentialStats[key] ?? 0) + statGain,
          },
          stats: {
            ...h.stats,
            [key]: clampStat((h.stats[key] ?? 5) + 1),
          },
        }
      : h
  );

  return {
    ok: true,
    message: `${heir.name} completed Tutelage Tier ${heir.tutoringLevel + 1}/3 (+${statGain} inherited ${key}, +4 Ethical Score${guardianshipBonus ? ' · §1.13 Guardianship' : ''}).`,
    state: {
      ...campaign,
      dinarii: campaign.dinarii - cost,
      ethicalScore: Math.min(100, campaign.ethicalScore + 4),
      dynasty: {
        ...campaign.dynasty,
        heirs: nextHeirs,
      },
      markusBriefing: `“${heir.name} grows sharper under Imperial tutors. When Generation ${heir.generation} ascends, ${campaign.dynasty.houseName} will be formidable.”`,
    },
  };
}

export function designateHeir(campaign: CampaignState, heirId: string): CampaignState {
  if (!campaign.dynasty.heirs.some((h) => h.id === heirId)) return campaign;
  return {
    ...campaign,
    dynasty: {
      ...campaign.dynasty,
      heirs: campaign.dynasty.heirs.map((h) => ({
        ...h,
        isDesignatedHeir: h.id === heirId,
      })),
    },
  };
}

export function ascendAsHeir(
  campaign: CampaignState,
  heirId: string
): { state: CampaignState; ok: boolean; message: string } {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir) return { state: campaign, ok: false, message: 'Heir not found in lineage.' };

  // Designation is a real gate, not a badge. Legacy saves written before the
  // flag was meaningful may have no designated heir at all; those still ascend
  // freely so they are never bricked. Once a Heres Designatus exists, only that
  // heir may receive the mantle.
  const hasDesignatedHeir = campaign.dynasty.heirs.some((h) => h.isDesignatedHeir === true);
  if (hasDesignatedHeir && !heir.isDesignatedHeir) {
    return {
      state: campaign,
      ok: false,
      message: `${heir.name} is not the Heres Designatus. Designate this heir before passing the mantle.`,
    };
  }

  const ancestorRecord = {
    id: `anc_${Date.now()}`,
    name: campaign.profile.name,
    officeTitle: campaign.currentOfficeId.replace(/_/g, ' ').toUpperCase(),
    generation: campaign.dynasty.generation,
    reignCycles: campaign.cycle,
    ethicalScore: campaign.ethicalScore,
    legacyNote: `Left the Imperium at ${campaign.dominance}% Dominance with ${campaign.stats.lawsDrafted} laws enacted.`,
  };

  const inheritedStats: CharacterStats = {
    might: campaign.characterStats.might + (heir.potentialStats.might ?? 0),
    agility: campaign.characterStats.agility + (heir.potentialStats.agility ?? 0),
    intellect: campaign.characterStats.intellect + (heir.potentialStats.intellect ?? 0),
    charisma: campaign.characterStats.charisma + (heir.potentialStats.charisma ?? 0),
    cunning: campaign.characterStats.cunning + (heir.potentialStats.cunning ?? 0),
    resilience: campaign.characterStats.resilience + (heir.potentialStats.resilience ?? 0),
    // Fortune is the heir's own dynastic inheritance (already the parental
    // average). Dropping it here reset the new sovereign to neutral 6; legacy
    // heirs without a Luck value still fall back to the neutral baseline.
    luck: clampStat(heir.stats.luck ?? 6),
  };

  const remainingHeirs = campaign.dynasty.heirs.filter((h) => h.id !== heirId);
  const chronEntry: PolityChronicleEntry = {
    id: `chron_succ_${Date.now()}`,
    cycle: campaign.cycle,
    tick: campaign.polityTick,
    speakers: [heir.name, campaign.profile.name],
    kind: 'council_vote',
    headline: `Dynastic Succession: ${heir.name} Leads ${campaign.dynasty.houseName} (Gen ${heir.generation})`,
    body: `${campaign.profile.name} passed the signet of ${campaign.dynasty.houseName} to ${heir.name}, inheriting tutored attributes and the living legacy of Lex Atlantis.`,
    clauseRef: '§0.7 Successio Domus',
  };

  return {
    ok: true,
    message: `Generation ${heir.generation} begins! You now play as ${heir.name} of ${campaign.dynasty.houseName}, inheriting tutored stats and imperial holdings.`,
    state: {
      ...campaign,
      profile: {
        ...campaign.profile,
        name: heir.name,
        traitIds: heir.inheritedTraitIds,
      },
      characterStats: inheritedStats,
      ethicalScore: Math.round(campaign.ethicalScore * 0.4),
      dynasty: {
        ...campaign.dynasty,
        generation: heir.generation,
        spouseAgentId: null,
        spouseName: null,
        marriedCycle: null,
        heirs: remainingHeirs,
        ancestors: [ancestorRecord, ...campaign.dynasty.ancestors],
      },
      polityChronicle: [chronEntry, ...campaign.polityChronicle].slice(0, 40),
      culturaeEntries: appendCulturaeEvent(campaign, {
        title: `Ascension of ${heir.name} (Generation ${heir.generation})`,
        latinSubtitle: `${campaign.dynasty.houseName} · Perpetua Dynastia`,
        category: 'Player Deed',
        clauseRef: '§0.7 / Vol. 14',
        encounteredIn: 'Hall of Lineage',
        summary: `${heir.name} inherited the mantle of ${campaign.dynasty.houseName} from ${campaign.profile.name}, continuing the dynasty.`,
        fullLoreExplanation: `Inscribed in Cycle ${campaign.cycle}: Generation ${heir.generation} of ${campaign.dynasty.houseName} took command of the Imperium. ${campaign.profile.name} entered the Ancestral Archive while ${heir.name} claimed the signet.`,
      }),
      markusBriefing: `“Hail ${heir.name}, Generation ${heir.generation} of ${campaign.dynasty.houseName}! Your ancestor’s treaties, laws, and vault are now yours to command.”`,
    },
  };
}

// ============================================================================
// PETS, WILD ANIMALS, ALLIED NPC RECRUITMENT & WILLFUL FAMILY ARGUMENTS
// ============================================================================

export function createInitialBeasts(): BeastCompanion[] {
  return [
    {
      id: 'beast_molossian_hound',
      name: 'Brutus (Molossian War Hound)',
      species: 'Roman Molossian Hound',
      origin: 'Pet',
      summary: 'Loyal forum guard hound bred to maul flanking enemies and protect its master in brawls and sieges.',
      costDinarii: 65,
      tamed: true,
      loyalty: 88,
      stats: { maxHp: 46, attack: 14, armor: 3, moveRange: 3 },
      abilityId: 'beast_maul',
    },
    {
      id: 'beast_caspian_panther',
      name: 'Nox (Caspian Arena Panther)',
      species: 'Wild Black Panther',
      origin: 'Wild Beast',
      summary: 'Captured from the Amphitheatrum pens; strikes from shadows with rapid agility and high critical laceration.',
      costDinarii: 145,
      tamed: false,
      loyalty: 65,
      stats: { maxHp: 54, attack: 19, armor: 2, moveRange: 4 },
      abilityId: 'beast_pounce',
    },
    {
      id: 'beast_alpine_wolf',
      name: 'Lupa (Alpine Dire Wolf)',
      species: 'Wild Dire Wolf',
      origin: 'Wild Beast',
      summary: 'Fierce northern wolf tamed through grit; howls to rally allied morale and rend armored regulators.',
      costDinarii: 120,
      tamed: false,
      loyalty: 74,
      stats: { maxHp: 62, attack: 16, armor: 4, moveRange: 3 },
      abilityId: 'beast_maul',
    },
    {
      id: 'beast_gilded_falcon',
      name: 'Aquila (Imperial Hunting Falcon)',
      species: 'Peregrine War Falcon',
      origin: 'Pet',
      summary: 'Swoops from high ground to blind snipers and expose targets across long range.',
      costDinarii: 95,
      tamed: false,
      loyalty: 82,
      stats: { maxHp: 38, attack: 15, armor: 1, moveRange: 4 },
      abilityId: 'beast_swoop',
    },

    // ---- Animal kingdom ------------------------------------------------------
    {
      id: 'beast_nemean_lion',
      name: 'Leo (Nemean War Lion)',
      species: 'African Lion',
      origin: 'Wild Beast',
      summary: 'The king of beasts, drilled to pin heavy regulators beneath its weight.',
      costDinarii: 180,
      tamed: false,
      loyalty: 70,
      stats: { maxHp: 70, attack: 20, armor: 4, moveRange: 3 },
      abilityId: 'beast_pounce',
      appearanceSeed: 111,
    },
    {
      id: 'beast_bengal_tiger',
      name: 'Shere (Bengal War-Tiger)',
      species: 'Bengal Tiger',
      origin: 'Wild Beast',
      summary: 'A striped ambusher that bursts from cover to tear out the enemy\u2019s flank.',
      costDinarii: 200,
      tamed: false,
      loyalty: 68,
      stats: { maxHp: 66, attack: 23, armor: 2, moveRange: 4 },
      abilityId: 'beast_pounce',
      appearanceSeed: 222,
    },
    {
      id: 'beast_cave_bear',
      name: 'Bjorn (Cave Bear)',
      species: 'Cave Bear',
      origin: 'Wild Beast',
      summary: 'A mountain of muscle and claws; it endures what would kill a legionary.',
      costDinarii: 190,
      tamed: false,
      loyalty: 64,
      stats: { maxHp: 96, attack: 18, armor: 6, moveRange: 2 },
      abilityId: 'beast_maul',
      appearanceSeed: 333,
    },
    {
      id: 'beast_polar_bear',
      name: 'Ursa (Polar Bear)',
      species: 'Polar Bear',
      origin: 'Wild Beast',
      summary: 'A white death from the northern ice, relentless and unshakeable.',
      costDinarii: 185,
      tamed: false,
      loyalty: 66,
      stats: { maxHp: 90, attack: 19, armor: 5, moveRange: 2 },
      abilityId: 'beast_maul',
      appearanceSeed: 344,
    },
    {
      id: 'beast_armoured_rhino',
      name: 'Rhin (Armoured Rhinoceros)',
      species: 'White Rhinoceros',
      origin: 'Wild Beast',
      summary: 'A living battering ram; nothing stands in the path of its charge.',
      costDinarii: 220,
      tamed: false,
      loyalty: 60,
      stats: { maxHp: 110, attack: 22, armor: 7, moveRange: 2 },
      abilityId: 'beast_charge',
      appearanceSeed: 455,
    },
    {
      id: 'beast_war_elephant',
      name: 'Hanno (War Elephant)',
      species: 'African Elephant',
      origin: 'Wild Beast',
      summary: 'A mountain of tusks and fury, bred to trample whole shields.',
      costDinarii: 280,
      tamed: false,
      loyalty: 58,
      stats: { maxHp: 140, attack: 26, armor: 8, moveRange: 2 },
      abilityId: 'beast_charge',
      appearanceSeed: 566,
    },
    {
      id: 'beast_saltwater_croc',
      name: 'Sobek (Saltwater Crocodile)',
      species: 'Saltwater Crocodile',
      origin: 'Wild Beast',
      summary: 'A death-roll of jaws and armour; it drags its prey down to the dark.',
      costDinarii: 170,
      tamed: false,
      loyalty: 62,
      stats: { maxHp: 84, attack: 21, armor: 6, moveRange: 2 },
      abilityId: 'beast_maul',
      appearanceSeed: 677,
    },
    {
      id: 'beast_giant_boar',
      name: 'Aper (Giant Boar)',
      species: 'Giant Forest Boar',
      origin: 'Wild Beast',
      summary: 'A tusked wrecking ball that gores through ranks in a single charge.',
      costDinarii: 150,
      tamed: false,
      loyalty: 60,
      stats: { maxHp: 72, attack: 19, armor: 4, moveRange: 3 },
      abilityId: 'beast_charge',
      appearanceSeed: 788,
    },
    {
      id: 'beast_imperial_eagle',
      name: 'Jupiter (Imperial Eagle)',
      species: 'Golden Eagle',
      origin: 'Pet',
      summary: 'A taloned scout-hunter that blinds enemy commanders from above.',
      costDinarii: 160,
      tamed: false,
      loyalty: 80,
      stats: { maxHp: 44, attack: 18, armor: 1, moveRange: 5 },
      abilityId: 'beast_swoop',
      appearanceSeed: 899,
    },
    {
      id: 'beast_black_mamba',
      name: 'Nox (Black Mamba)',
      species: 'Black Mamba',
      origin: 'Wild Beast',
      summary: 'A venomous blur that corrodes armour and primes foes with corruption.',
      costDinarii: 130,
      tamed: false,
      loyalty: 55,
      stats: { maxHp: 40, attack: 17, armor: 1, moveRange: 4 },
      abilityId: 'beast_venom',
      appearanceSeed: 1010,
    },

    // ---- Lycanthropy ---------------------------------------------------------
    {
      id: 'beast_lycan_thrall',
      name: 'The Half-Turned (Lycan Thrall)',
      species: 'Lycanthrope (Thrall)',
      origin: 'Wild Beast',
      summary: 'A man half-lost to the moon-curse; savage, unstable, and barely chained.',
      costDinarii: 160,
      tamed: false,
      loyalty: 45,
      stats: { maxHp: 74, attack: 21, armor: 3, moveRange: 3 },
      abilityId: 'beast_maul',
      appearanceSeed: 1111,
    },
    {
      id: 'beast_werewolf_alpha',
      name: 'Fenrir (Werewolf Alpha)',
      species: 'Lycanthrope (Alpha Wolf)',
      origin: 'Wild Beast',
      summary: 'The moon\u2019s true heir — a giant wolf-man that leads the pack by terror.',
      costDinarii: 260,
      tamed: false,
      loyalty: 40,
      stats: { maxHp: 92, attack: 27, armor: 4, moveRange: 4 },
      abilityId: 'beast_charge',
      appearanceSeed: 1222,
    },
    {
      id: 'beast_werebear_berserker',
      name: 'Berserk (Werebear)',
      species: 'Lycanthrope (Bear-Blooded)',
      origin: 'Wild Beast',
      summary: 'A berserker cursed to wear the bear\u2019s skin; it feels no pain and takes no prisoners.',
      costDinarii: 280,
      tamed: false,
      loyalty: 38,
      stats: { maxHp: 126, attack: 24, armor: 7, moveRange: 2 },
      abilityId: 'beast_maul',
      appearanceSeed: 1333,
    },
    {
      id: 'beast_lycan_ghoul',
      name: 'The Pale Ghoul (Lycan Ghoul)',
      species: 'Lycanthrope (Ghoul)',
      origin: 'Wild Beast',
      summary: 'A withered, venom-toothed lycanthrope that feeds on the arena dead.',
      costDinarii: 140,
      tamed: false,
      loyalty: 50,
      stats: { maxHp: 58, attack: 18, armor: 2, moveRange: 4 },
      abilityId: 'beast_venom',
      appearanceSeed: 1444,
    },

    // ---- Fictional & mythological -------------------------------------------
    {
      id: 'beast_griffin',
      name: 'Gryphon (Griffin)',
      species: 'Mythic Griffin',
      origin: 'Wild Beast',
      summary: 'Eagle wings on a lion\u2019s body — a hunter of the high peaks, bound to the arena.',
      costDinarii: 300,
      tamed: false,
      loyalty: 55,
      stats: { maxHp: 82, attack: 25, armor: 4, moveRange: 5 },
      abilityId: 'beast_swoop',
      appearanceSeed: 1555,
    },
    {
      id: 'beast_wyvern',
      name: 'Vermithrax (Wyvern)',
      species: 'Mythic Wyvern',
      origin: 'Wild Beast',
      summary: 'A two-legged drake with a barbed tail and a hunger for the sand.',
      costDinarii: 320,
      tamed: false,
      loyalty: 45,
      stats: { maxHp: 96, attack: 28, armor: 5, moveRange: 4 },
      abilityId: 'beast_firebreath',
      appearanceSeed: 1666,
    },
    {
      id: 'beast_basilisk',
      name: 'Cockatrice (Basilisk)',
      species: 'Mythic Basilisk',
      origin: 'Wild Beast',
      summary: 'A serpent-crowned horror whose venom spits rust and ruin.',
      costDinarii: 340,
      tamed: false,
      loyalty: 42,
      stats: { maxHp: 70, attack: 26, armor: 3, moveRange: 3 },
      abilityId: 'beast_venom',
      appearanceSeed: 1777,
    },
    {
      id: 'beast_chimera',
      name: 'Chimera (Lion/Goat/Serpent)',
      species: 'Mythic Chimera',
      origin: 'Wild Beast',
      summary: 'Three natures in one beast — lion, goat and serpent, fused and furious.',
      costDinarii: 360,
      tamed: false,
      loyalty: 40,
      stats: { maxHp: 104, attack: 30, armor: 5, moveRange: 3 },
      abilityId: 'beast_firebreath',
      appearanceSeed: 1888,
    },
    {
      id: 'beast_hydra',
      name: 'Lernaean (Hydra)',
      species: 'Mythic Hydra',
      origin: 'Wild Beast',
      summary: 'Many heads, many venoms — cut one down and two rise in its place.',
      costDinarii: 380,
      tamed: false,
      loyalty: 35,
      stats: { maxHp: 132, attack: 27, armor: 6, moveRange: 2 },
      abilityId: 'beast_venom',
      appearanceSeed: 1999,
    },
    {
      id: 'beast_phoenix',
      name: 'Ignis (Phoenix)',
      species: 'Mythic Phoenix',
      origin: 'Pet',
      summary: 'A bird of living flame that dies and rises again, scorching as it passes.',
      costDinarii: 400,
      tamed: false,
      loyalty: 60,
      stats: { maxHp: 78, attack: 28, armor: 2, moveRange: 5 },
      abilityId: 'beast_firebreath',
      appearanceSeed: 2110,
    },
    {
      id: 'beast_colchian_drake',
      name: 'Colchis (Colchian Drake)',
      species: 'Mythic Dragon',
      origin: 'Wild Beast',
      summary: 'A lesser dragon of the old world — a terror the Imperium means to break to the sand.',
      costDinarii: 450,
      tamed: false,
      loyalty: 30,
      stats: { maxHp: 150, attack: 34, armor: 8, moveRange: 3 },
      abilityId: 'beast_firebreath',
      appearanceSeed: 2222,
    },
  ];
}

export function adoptOrTameBeast(
  campaign: CampaignState,
  beastId: string
): { state: CampaignState; ok: boolean; message: string } {
  const beast = campaign.pets.find((b) => b.id === beastId);
  if (!beast) return { state: campaign, ok: false, message: 'Beast not found.' };
  if (beast.tamed) {
    return {
      ok: true,
      message: `${beast.name} is now your active combat companion!`,
      state: { ...campaign, activePetId: beast.id },
    };
  }
  if (campaign.dinarii < beast.costDinarii) {
    return {
      state: campaign,
      ok: false,
      message: `Need ${beast.costDinarii} DA to tame/adopt ${beast.name}.`,
    };
  }

  return {
    ok: true,
    message: `Tamed ${beast.name}! It will now deploy alongside you in combat, brawls, and Gladiator Games.`,
    state: {
      ...campaign,
      dinarii: campaign.dinarii - beast.costDinarii,
      activePetId: beast.id,
      pets: campaign.pets.map((b) => (b.id === beastId ? { ...b, tamed: true, loyalty: Math.min(100, b.loyalty + 10) } : b)),
      markusBriefing: `“${beast.name} answers your call. Wild fury bound to Imperial discipline.”`,
    },
  };
}

export function toggleActiveBeast(campaign: CampaignState, beastId: string | null): CampaignState {
  if (beastId === null) {
    return { ...campaign, activePetId: null };
  }
  const found = campaign.pets.find((b) => b.id === beastId && b.tamed);
  if (!found) return campaign;
  return { ...campaign, activePetId: found.id };
}

/** Enlist a living slave to fight beside the player, or stand them down. */
export function setActiveSlave(campaign: CampaignState, slaveId: string | null): CampaignState {
  if (slaveId === null) {
    return { ...campaign, activeSlaveId: null };
  }
  const found = campaign.slaves.find((s) => s.id === slaveId && s.health > 0);
  if (!found) return campaign;
  return { ...campaign, activeSlaveId: found.id };
}

/** Remove the enlisted spouse/heir/citizen ally from the battle retinue. */
export function dismissAllySupport(campaign: CampaignState): CampaignState {
  return { ...campaign, activeAllySupport: null };
}

export function buildFamilyArgument(
  campaign: CampaignState,
  forcedTopic?: FamilyArgument['topic'],
  forcedSpeaker?: { name: string; relation: 'Spouse' | 'Child' }
): FamilyArgument | null {
  const speaker =
    forcedSpeaker ??
    (campaign.dynasty.spouseName
      ? { name: campaign.dynasty.spouseName, relation: 'Spouse' as const }
      : campaign.dynasty.heirs[0]
        ? { name: campaign.dynasty.heirs[0].name, relation: 'Child' as const }
        : null);

  if (!speaker) return null;

  const topic: FamilyArgument['topic'] =
    forcedTopic ??
    (campaign.dinarii < 160
      ? 'Money'
      : campaign.ethicalScore <= -20
        ? 'Morality'
        : 'Politics');

  if (topic === 'Money') {
    return {
      id: `arg_money_${Date.now()}`,
      speakerName: speaker.name,
      speakerRelation: speaker.relation,
      topic: 'Money',
      headline: `Household Dispute Over Imperial Spending`,
      dialogue: `“You pour Dinarii into schemes, arms, and foreign wars while ${campaign.dynasty.houseName} sits on only ${campaign.dinarii} DA! We need a stable household reserve—not reckless gambling.”`,
      choices: [
        {
          id: 'compromise_stipend',
          label: 'Set Aside 55 DA Household Reserve',
          effectHint: '-55 DA · +14 Affinity · +6 Ethics',
          dinariiDelta: -55,
          affinityDelta: 14,
          ethicalDelta: 6,
          outcomeText: `${speaker.name} softened after you funded ${campaign.dynasty.houseName}’s domestic stipend.`,
        },
        {
          id: 'explain_ams_strategy',
          label: 'Debate AMS Trade Strategy (Persuade)',
          effectHint: '+6 Affinity · +2 Ethics',
          dinariiDelta: 0,
          affinityDelta: 6,
          ethicalDelta: 2,
          outcomeText: `After a tense debate over ledgers, ${speaker.name} grudgingly respected your trade plan.`,
        },
        {
          id: 'pull_rank_money',
          label: '“The Vault Answers to Me Alone”',
          effectHint: '-14 Affinity · -8 Ethics',
          dinariiDelta: 0,
          affinityDelta: -14,
          ethicalDelta: -8,
          outcomeText: `${speaker.name} stormed out of the atrium, resenting your unilateral control of the treasury.`,
        },
      ],
    };
  }

  if (topic === 'Morality') {
    return {
      id: `arg_moral_${Date.now()}`,
      speakerName: speaker.name,
      speakerRelation: speaker.relation,
      topic: 'Morality',
      headline: `Confrontation Over Ruthless Methods (Ethics ${campaign.ethicalScore})`,
      dialogue: `“The Forum whispers _Schuld behind our backs! Extortion, thefts, and alley blood taint ${campaign.dynasty.houseName}. Is dominance worth becoming a tyrant?”`,
      choices: [
        {
          id: 'pledge_restraint',
          label: 'Promise Civic Restraint & Charity (40 DA)',
          effectHint: '-40 DA · +15 Affinity · +14 Ethics',
          dinariiDelta: -40,
          affinityDelta: 15,
          ethicalDelta: 14,
          outcomeText: `${speaker.name} embraced your pledge to restore honor to ${campaign.dynasty.houseName}.`,
        },
        {
          id: 'defend_militans',
          label: 'Cite §12.6 Ethica Militans Necessity',
          effectHint: '-4 Affinity · -3 Ethics',
          dinariiDelta: 0,
          affinityDelta: -4,
          ethicalDelta: -3,
          outcomeText: `${speaker.name} shook their head in uneasy silence at your stark realpolitik.`,
        },
        {
          id: 'embrace_fear',
          label: '“Better Feared Than Toppled”',
          effectHint: '-16 Affinity · -12 Ethics',
          dinariiDelta: 0,
          affinityDelta: -16,
          ethicalDelta: -12,
          outcomeText: `A cold rift opened at the dinner table; ${speaker.name} swore to oppose your darkest decrees.`,
        },
      ],
    };
  }

  return {
    id: `arg_pol_${Date.now()}`,
    speakerName: speaker.name,
    speakerRelation: speaker.relation,
    topic: topic === 'Mission Risk' ? 'Mission Risk' : 'Politics',
    headline:
      topic === 'Mission Risk'
        ? `Refusal to Join Your Mission`
        : `Heated Political Argument Over Imperial Doctrine`,
    dialogue:
      topic === 'Mission Risk'
        ? `“I have my own mind and convictions! Until you respect my counsel on how we rule Atlantis, I refuse to march blindly into your next skirmish.”`
        : `“Your political alignment is dividing the Council! Should ${campaign.dynasty.houseName} champion human-AI symbiosis or crush rival factions under iron laws?”`,
    choices: [
      {
        id: 'share_council_voice',
        label: 'Grant Equal Voice in House Policy',
        effectHint: '+14 Affinity · +6 Ethics',
        dinariiDelta: 0,
        affinityDelta: 14,
        ethicalDelta: 6,
        outcomeText: `${speaker.name} agreed to stand beside you once their political voice was respected.`,
      },
      {
        id: 'gift_token_peace',
        label: 'Offer 45 DA Diplomatic Peace Gift',
        effectHint: '-45 DA · +10 Affinity · +3 Ethics',
        dinariiDelta: -45,
        affinityDelta: 10,
        ethicalDelta: 3,
        outcomeText: `The political storm subsided over Falernian wine and shared ambition.`,
      },
      {
        id: 'demand_obedience',
        label: 'Demand Strict Doctrinal Obedience',
        effectHint: '-15 Affinity · -9 Ethics',
        dinariiDelta: 0,
        affinityDelta: -15,
        ethicalDelta: -9,
        outcomeText: `${speaker.name} refused to yield their convictions, turning more rebellious.`,
      },
    ],
  };
}

export function triggerFamilyArgument(
  campaign: CampaignState,
  topic?: FamilyArgument['topic']
): { state: CampaignState; ok: boolean; message: string } {
  const arg = buildFamilyArgument(campaign, topic);
  if (!arg) {
    return { state: campaign, ok: false, message: 'Marry a citizen or welcome an heir first to experience family debates.' };
  }
  return {
    ok: true,
    message: `${arg.speakerName} confronted you over ${arg.topic}!`,
    state: {
      ...campaign,
      dynasty: { ...campaign.dynasty, activeArgument: arg },
    },
  };
}

export function resolveFamilyArgument(
  campaign: CampaignState,
  choiceId: string
): { state: CampaignState; ok: boolean; message: string } {
  const arg = campaign.dynasty.activeArgument;
  if (!arg) return { state: campaign, ok: false, message: 'No active family argument.' };
  const choice = arg.choices.find((c) => c.id === choiceId);
  if (!choice) return { state: campaign, ok: false, message: 'Invalid response.' };

  if (choice.dinariiDelta < 0 && campaign.dinarii < Math.abs(choice.dinariiDelta)) {
    return {
      state: campaign,
      ok: false,
      message: `Need ${Math.abs(choice.dinariiDelta)} DA for that compromise.`,
    };
  }

  // Intellect + Charisma + Persuasion deepen a conciliatory outcome, but cannot
  // blunt a deliberately hostile choice.
  const strength = computePersuasionStrength(campaign);
  const affinityDelta =
    choice.affinityDelta > 0 ? Math.round(choice.affinityDelta * (1 + strength * 0.5)) : choice.affinityDelta;
  const wasEnhanced = affinityDelta !== choice.affinityDelta;

  const nextAgents = campaign.autonomousAgents.map((a) => {
    if (arg.speakerRelation === 'Spouse' && a.id === campaign.dynasty.spouseAgentId) {
      const nextAff = Math.max(-100, Math.min(100, a.relationship.affinity + affinityDelta));
      return {
        ...a,
        relationship: {
          ...a.relationship,
          affinity: nextAff,
          bondStatus: computeBondStatus(nextAff),
          lastInteraction: `Settled ${arg.topic} argument (${affinityDelta >= 0 ? `+${affinityDelta}` : affinityDelta} Aff)`,
        },
      };
    }
    return a;
  });

  const nextHeirs = campaign.dynasty.heirs.map((h) => {
    if (arg.speakerRelation === 'Child' && h.name === arg.speakerName) {
      const nextAff = Math.max(-100, Math.min(100, h.affinity + affinityDelta));
      const nextMood: DynastyHeir['autonomyMood'] =
        nextAff >= 75 ? 'Devoted' : nextAff >= 45 ? 'Harmonious' : nextAff >= 20 ? 'Restless' : 'Rebellious';
      return {
        ...h,
        affinity: nextAff,
        autonomyMood: nextMood,
        willingToJoinMission: nextAff >= 35,
      };
    }
    return h;
  });

  const chronEntry: PolityChronicleEntry = {
    id: `chron_arg_${Date.now()}`,
    cycle: campaign.cycle,
    tick: campaign.polityTick,
    speakers: [campaign.profile.name, arg.speakerName],
    kind: 'civic_life',
    headline: `House Debate (${arg.topic}): ${arg.speakerName}`,
    body: choice.outcomeText,
    clauseRef: 'Domus Imperii',
  };

  const outcomeText = wasEnhanced
    ? `${choice.outcomeText} Your eloquence (Intellect ${campaign.characterStats.intellect} · Charisma ${campaign.characterStats.charisma}) deepened the reconciliation.`
    : choice.outcomeText;

  return {
    ok: true,
    message: outcomeText,
    state: {
      ...campaign,
      dinarii: Math.max(0, campaign.dinarii + choice.dinariiDelta),
      ethicalScore: Math.max(-100, Math.min(100, campaign.ethicalScore + choice.ethicalDelta)),
      autonomousAgents: nextAgents,
      dynasty: {
        ...campaign.dynasty,
        heirs: nextHeirs,
        activeArgument: null,
      },
      polityChronicle: [chronEntry, ...campaign.polityChronicle].slice(0, 40),
      markusBriefing: `“${outcomeText}”`,
    },
  };
}

/**
 * Free-text (chat) family-dispute resolution. The player types their own words;
 * the outcome is scored by elaboration and by their Intellect + Charisma.
 * Deterministic, so it works offline and in tests.
 */
export function resolveFamilyArgumentByChat(
  campaign: CampaignState,
  text: string
): { state: CampaignState; ok: boolean; message: string } {
  const arg = campaign.dynasty.activeArgument;
  if (!arg) return { state: campaign, ok: false, message: 'No active family argument.' };
  const trimmed = (text ?? '').trim();
  if (trimmed.length < 8) {
    return { state: campaign, ok: false, message: 'Your response is too terse — elaborate so your household feels heard.' };
  }

  const strength = computePersuasionStrength(campaign);
  const wordCount = trimmed.split(/\s+/).length;
  const empathy = trimmed.length >= 120 ? 3 : trimmed.length >= 60 ? 2 : 1;
  const persuasion = Math.min(6, Math.floor(strength * 6));
  const affinityDelta = empathy + persuasion; // 1..9

  const speakerKey = arg.speakerRelation;
  const nextAgents = campaign.autonomousAgents.map((a) =>
    speakerKey === 'Spouse' && a.id === campaign.dynasty.spouseAgentId
      ? {
          ...a,
          relationship: {
            ...a.relationship,
            affinity: Math.max(-100, Math.min(100, a.relationship.affinity + affinityDelta)),
            bondStatus: computeBondStatus(a.relationship.affinity + affinityDelta),
            lastInteraction: `Heard out over ${arg.topic} (Cycle ${campaign.cycle})`,
          },
        }
      : a
  );
  const nextHeirs = campaign.dynasty.heirs.map((h) =>
    speakerKey === 'Child' && h.name === arg.speakerName
      ? {
          ...h,
          affinity: Math.max(-100, Math.min(100, h.affinity + affinityDelta)),
          autonomyMood: (h.affinity + affinityDelta >= 75 ? 'Devoted' : h.affinity + affinityDelta >= 45 ? 'Harmonious' : h.affinity + affinityDelta >= 20 ? 'Restless' : 'Rebellious') as DynastyHeir['autonomyMood'],
        }
      : h
  );

  const chronEntry: PolityChronicleEntry = {
    id: `chron_argchat_${Date.now()}`,
    cycle: campaign.cycle,
    tick: campaign.polityTick,
    speakers: [campaign.profile.name, arg.speakerName],
    kind: 'civic_life',
    headline: `House Reconciliation (${arg.topic}): ${arg.speakerName}`,
    body: `${campaign.profile.name} addressed ${arg.speakerName} personally: “${trimmed.slice(0, 180)}”`,
    clauseRef: 'Domus Imperii',
  };

  return {
    ok: true,
    message: `${arg.speakerName} listens to your ${wordCount}-word address. (+${affinityDelta} Affinity · Intellect ${campaign.characterStats.intellect} · Charisma ${campaign.characterStats.charisma})`,
    state: {
      ...campaign,
      autonomousAgents: nextAgents,
      dynasty: { ...campaign.dynasty, heirs: nextHeirs, activeArgument: null },
      polityChronicle: [chronEntry, ...campaign.polityChronicle].slice(0, 40),
      markusBriefing: `“You spoke with your own tongue, and ${arg.speakerName} relented.”`,
    },
  };
}

/**
 * Ask an autonomous Citizen NPC, Spouse, or Child to join your next combat mission.
 * Spouse and Children exercise genuine free will based on Affinity, Political Stance, and Morality — they can agree OR refuse and spark an argument!
 */
export function requestMissionAllySupport(
  campaign: CampaignState,
  target: { kind: 'citizen'; agentId: string } | { kind: 'child'; heirId: string }
): { state: CampaignState; accepted: boolean; message: string } {
  if (target.kind === 'citizen') {
    const agent = campaign.autonomousAgents.find((a) => a.id === target.agentId);
    if (!agent) return { state: campaign, accepted: false, message: 'Citizen not found.' };
    const isSpouse = campaign.dynasty.spouseAgentId === agent.id;

    // Free-will check: Spouse/Citizen refuses if affinity is too low or player is too evil for ethical councillors
    const moralClash =
      (agent.role === 'consiliarius_ethicorum' || agent.role === 'consiliarius_legalis') &&
      campaign.ethicalScore <= -40 &&
      agent.relationship.affinity < 75;
    const minAff = isSpouse ? 40 : 30;

    if (agent.relationship.affinity < minAff || moralClash) {
      const refusalReason = moralClash
        ? `${agent.name} REFUSED to join your mission, condemning your dark Ethical Score (${campaign.ethicalScore})!`
        : `${agent.name} REFUSED to risk their neck (Affinity ${agent.relationship.affinity} < ${minAff}).`;

      const arg = isSpouse
        ? buildFamilyArgument(campaign, moralClash ? 'Morality' : 'Mission Risk', {
            name: agent.name,
            relation: 'Spouse',
          })
        : campaign.dynasty.activeArgument;

      return {
        accepted: false,
        message: refusalReason,
        state: {
          ...campaign,
          dynasty: { ...campaign.dynasty, activeArgument: arg },
          markusBriefing: `“${refusalReason}”`,
        },
      };
    }

    return {
      accepted: true,
      message: `${agent.name} (${isSpouse ? 'Spouse' : agent.officeTitle}) AGREED to join your next battle as an allied combatant!`,
      state: {
        ...campaign,
        activeAllySupport: {
          id: agent.id,
          name: agent.name,
          roleTag: isSpouse ? `Consort · ${agent.officeTitle}` : agent.officeTitle,
          source: isSpouse ? 'Spouse' : 'Citizen',
          attack: 16 + Math.floor(agent.loyalty / 15),
          maxHp: 58 + Math.floor(agent.relationship.affinity / 4),
        },
        markusBriefing: `“${agent.name} has strapped on imperial steel and will fight beside you in the next encounter.”`,
      },
    };
  }

  // Child / Heir free-will evaluation
  const heir = campaign.dynasty.heirs.find((h) => h.id === target.heirId);
  if (!heir) return { state: campaign, accepted: false, message: 'Heir not found.' };

  const playerHeavyTyranny = campaign.alignment.tyranny > campaign.alignment.symbiosis + 15;
  const politicalClash = heir.politicalStance === 'Civic Reform' && playerHeavyTyranny && heir.affinity < 70;

  if (!heir.willingToJoinMission || heir.affinity < 35 || politicalClash) {
    const reason = politicalClash
      ? `${heir.name} REFUSED to join! They oppose your Iron Tyranny (${heir.politicalStance} conviction) and sparked a household argument.`
      : `${heir.name} REFUSED to march with you (Mood: ${heir.autonomyMood}, Affinity ${heir.affinity}).`;

    const arg = buildFamilyArgument(campaign, politicalClash ? 'Politics' : 'Mission Risk', {
      name: heir.name,
      relation: 'Child',
    });

    return {
      accepted: false,
      message: reason,
      state: {
        ...campaign,
        dynasty: { ...campaign.dynasty, activeArgument: arg },
        markusBriefing: `“${reason}”`,
      },
    };
  }

  return {
    accepted: true,
    message: `${heir.name} (Generation ${heir.generation} Heir) enthusiastically joined your retinue for the next battle!`,
    state: {
      ...campaign,
      activeAllySupport: {
        id: heir.id,
        name: heir.name,
        roleTag: `Heir · ${heir.doctrineFocus}`,
        source: 'Child',
        attack: 14 + heir.tutoringLevel * 3,
        maxHp: 52 + heir.tutoringLevel * 8,
      },
      markusBriefing: `“${heir.name} stands shoulder to shoulder with you—may ${campaign.dynasty.houseName} triumph!”`,
    },
  };
}
