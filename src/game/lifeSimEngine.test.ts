// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign, evaluateEnding } from './strategyEngine';
import {
  ascendAsHeir,
  barterMarketItem,
  buyMarketItem,
  designateHeir,
  ethicsRepairGain,
  getEffectiveBuyPrice,
  getStealSuccessScore,
  heirGenderForOrdinal,
  interactWithCitizen,
  nextHeirBirthOrdinal,
  proposeMarriage,
  stealMarketItem,
  tutorHeir,
  welcomeHeir,
} from './lifeSimEngine';
import type {
  AutonomousAgent,
  CampaignState,
  DynastyHeir,
  MarketListing,
} from './types';
import { isHeirFit } from './eugenicsEngine';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const DEFAULT_STATS = { might: 5, agility: 5, intellect: 5, charisma: 10, cunning: 5, resilience: 5 };
const DEFAULT_SKILLS = {
  brawling: 5,
  stealthThievery: 5,
  persuasion: 5,
  bartering: 5,
  blacksmithing: 5,
  jurisprudence: 5,
};

/** A campaign with controlled stats/skills so price and steal math is deterministic. */
function marketCampaign(overrides: Partial<CampaignState> = {}): CampaignState {
  return {
    ...createInitialCampaign(PROFILE),
    dinarii: 1000,
    ethicalScore: 50,
    characterStats: { ...DEFAULT_STATS },
    civicSkills: { ...DEFAULT_SKILLS },
    ...overrides,
  };
}

function listingFixture(overrides: Partial<MarketListing> = {}): MarketListing {
  return {
    id: 'mkt_test_gladius',
    vendorName: 'Ferrarius Testus',
    district: 'Test Iron-Stall',
    item: {
      id: 'item_test_gladius',
      name: 'Test Gladius',
      slot: 'weapon',
      rarity: 'Common',
      description: 'A plain test blade.',
      bonuses: { attack: 5 },
    },
    buyPrice: 100,
    barterMaterials: { promethium: 2 },
    stealDifficulty: 50,
    stock: 1,
    ...overrides,
  };
}

function agentFixture(overrides: Partial<AutonomousAgent> = {}): AutonomousAgent {
  return {
    id: 'agent_livia',
    name: 'Livia-Secunda',
    gender: 'female',
    stats: { might: 5, agility: 5, intellect: 8, charisma: 9, cunning: 6, resilience: 6 },
    designation: 'LEX-03',
    role: 'consiliarius_legalis',
    officeTitle: 'Consiliarius Legalis',
    clauseRef: '§2.2 Legal Council',
    status: 'Living Civic Life',
    location: 'Basilica of Precedent',
    energy: 80,
    loyalty: 60,
    dinarii: 300,
    ethicalScore: 40,
    currentActivity: 'Reviewing nuptial briefs',
    activeMission: {
      id: 'am_test',
      title: 'Codify Nuptial Brief',
      kind: 'law_draft',
      targetNationId: 'europa',
      progress: 40,
      rewardDinarii: 75,
      summary: 'Test mission.',
    },
    completedMissions: 0,
    relationship: { affinity: 70, bondStatus: 'Friend', owedFavors: 0, lastInteraction: 'Courted' },
    ...overrides,
  };
}

function heirFixture(overrides: Partial<DynastyHeir> = {}): DynastyHeir {
  return {
    id: 'heir_test_gaius',
    name: 'Gaius Minor',
    gender: 'male',
    stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
    generation: 2,
    bornCycle: 1,
    ageCycles: 1,
    parentSpouseName: 'Livia-Secunda',
    inheritedTraitIds: [],
    potentialStats: { might: 1 },
    doctrineFocus: 'Martial',
    isDesignatedHeir: true,
    tutoringLevel: 0,
    affinity: 60,
    politicalStance: 'Iron Tyranny',
    autonomyMood: 'Harmonious',
    willingToJoinMission: true,
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Market price math
// ---------------------------------------------------------------------------

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['getEffectiveBuyPrice applies a capped barter/charisma discount and floors at 40 DA', () => {
  const listing = listingFixture({ buyPrice: 100 });
  // bartering 5 → 10, charisma 10 → floor(12) = 12, so 22% discount → 78 DA.
  assert.equal(getEffectiveBuyPrice(listing, marketCampaign()), 78);

  // Discount is capped at 35%: bartering 20 (+40) alone saturates the cap.
  const maxed = marketCampaign({
    civicSkills: { ...DEFAULT_SKILLS, bartering: 20 },
    characterStats: { ...DEFAULT_STATS, charisma: 1 },
  });
  assert.equal(getEffectiveBuyPrice(listing, maxed), 65);

  // The effective price never drops below 40 DA even with a heavy discount.
  const cheap = listingFixture({ buyPrice: 50 });
  assert.equal(getEffectiveBuyPrice(cheap, maxed), 40);
}],
  ['getStealSuccessScore compares cunning + stealth + agility against the listing difficulty', () => {
  const listing = listingFixture({ stealDifficulty: 50 });
  const campaign = marketCampaign();
  const check = getStealSuccessScore(listing, campaign);
  // cunning 5*5 + stealthThievery 5*7 + agility 5*3 = 75.
  assert.equal(check.playerScore, 75);
  assert.equal(check.difficulty, 50);
  assert.equal(check.willSucceed, true);

  const weak = marketCampaign({
    characterStats: { ...DEFAULT_STATS, cunning: 0, agility: 0 },
    civicSkills: { ...DEFAULT_SKILLS, stealthThievery: 0 },
  });
  assert.equal(getStealSuccessScore(listing, weak).willSucceed, false);
}],
  ['buyMarketItem purchases cleanly, deducting the effective price and adding the item', () => {
  const listing = listingFixture({ buyPrice: 100 });
  const campaign = marketCampaign({ marketListings: [listing] });
  const price = getEffectiveBuyPrice(listing, campaign);

  const result = buyMarketItem(campaign, listing.id);
  assert.ok(result.ok);
  assert.equal(result.state.dinarii, campaign.dinarii - price);
  assert.equal(result.state.ethicalScore, Math.min(100, campaign.ethicalScore + 2));
  assert.equal(result.state.civicSkills.bartering, campaign.civicSkills.bartering + 1);
  assert.equal(result.state.inventory.length, campaign.inventory.length + 1);
  assert.equal(result.state.inventory[0].name, 'Test Gladius');
  assert.ok(result.state.inventory[0].id.startsWith('item_test_gladius_bought_'));
  assert.equal(result.state.marketListings[0].stock, 0);
}],
  ['buyMarketItem refuses out-of-stock and underfunded purchases without mutating state', () => {
  const outOfStock = marketCampaign({ marketListings: [listingFixture({ stock: 0 })] });
  const empty = buyMarketItem(outOfStock, 'mkt_test_gladius');
  assert.equal(empty.ok, false);
  assert.equal(empty.message, 'Item is out of stock.');
  assert.equal(empty.state, outOfStock);

  const broke = marketCampaign({ dinarii: 10, marketListings: [listingFixture({ buyPrice: 100 })] });
  const poor = buyMarketItem(broke, 'mkt_test_gladius');
  assert.equal(poor.ok, false);
  assert.match(poor.message, /Need .* DA to purchase/);
  assert.equal(poor.state, broke);
}],
  ['barterMarketItem trades resources without spending dinarii', () => {
  const listing = listingFixture({ barterMaterials: { promethium: 2, sovereignGold: 1 } });
  const campaign = marketCampaign({
    marketListings: [listing],
    resources: { promethium: 5, aetherCores: 0, sovereignGold: 5, voidShards: 0 },
  });

  const result = barterMarketItem(campaign, listing.id);
  assert.ok(result.ok);
  assert.equal(result.state.resources.promethium, 3);
  assert.equal(result.state.resources.sovereignGold, 4);
  assert.equal(result.state.dinarii, campaign.dinarii);
  assert.equal(result.state.ethicalScore, Math.min(100, campaign.ethicalScore + 3));
  assert.equal(result.state.civicSkills.bartering, campaign.civicSkills.bartering + 1);
  assert.equal(result.state.inventory.length, campaign.inventory.length + 1);
  assert.equal(result.state.marketListings[0].stock, 0);
}],
  ['barterMarketItem rejects empty stalls and missing materials', () => {
  const empty = marketCampaign({ marketListings: [listingFixture({ stock: 0 })] });
  const gone = barterMarketItem(empty, 'mkt_test_gladius');
  assert.equal(gone.ok, false);
  assert.equal(gone.message, 'Item is no longer available for barter.');

  const poor = marketCampaign({
    marketListings: [listingFixture({ barterMaterials: { promethium: 99 } })],
    resources: { promethium: 3, aetherCores: 0, sovereignGold: 0, voidShards: 0 },
  });
  const short = barterMarketItem(poor, 'mkt_test_gladius');
  assert.equal(short.ok, false);
  assert.match(short.message, /Insufficient promethium/);
  assert.equal(short.state, poor);
}],
  ['stealMarketItem succeeds with a high enough score, staining ethics and the shadow axis', () => {
  const listing = listingFixture({ stealDifficulty: 50 });
  const campaign = marketCampaign({ marketListings: [listing] });

  const result = stealMarketItem(campaign, listing.id);
  assert.ok(result.ok);
  assert.equal(result.state.ethicalScore, Math.max(-100, campaign.ethicalScore - 18));
  assert.equal(result.state.alignment.shadow, campaign.alignment.shadow + 8);
  assert.equal(result.state.alignment.ethicalDebt, Math.min(30, campaign.alignment.ethicalDebt + 1));
  assert.equal(result.state.stats.theftsPulled, campaign.stats.theftsPulled + 1);
  assert.equal(result.state.civicSkills.stealthThievery, campaign.civicSkills.stealthThievery + 1);
  assert.equal(result.state.inventory.length, campaign.inventory.length + 1);
  assert.ok(result.state.inventory[0].id.startsWith('item_test_gladius_stolen_'));
  assert.equal(result.state.marketListings[0].stock, 0);
}],
  ['stealMarketItem is caught on a low score, fining the player and leaving stock intact', () => {
  const listing = listingFixture({ stealDifficulty: 50 });
  const campaign = marketCampaign({
    marketListings: [listing],
    characterStats: { ...DEFAULT_STATS, cunning: 0, agility: 0 },
    civicSkills: { ...DEFAULT_SKILLS, stealthThievery: 0 },
  });

  const result = stealMarketItem(campaign, listing.id);
  assert.equal(result.ok, false);
  const fine = Math.min(campaign.dinarii, 50);
  assert.equal(result.state.dinarii, campaign.dinarii - fine);
  assert.equal(result.state.ethicalScore, Math.max(-100, campaign.ethicalScore - 14));
  assert.equal(result.state.alignment.ethicalDebt, Math.min(30, campaign.alignment.ethicalDebt + 2));
  assert.equal(result.state.civicSkills.stealthThievery, campaign.civicSkills.stealthThievery + 1);
  assert.equal(result.state.inventory.length, campaign.inventory.length);
  assert.equal(result.state.marketListings[0].stock, 1);
}],
  ['stealMarketItem reports an already-emptied stall', () => {
  const campaign = marketCampaign({ marketListings: [listingFixture({ stock: 0 })] });
  const result = stealMarketItem(campaign, 'mkt_test_gladius');
  assert.equal(result.ok, false);
  assert.equal(result.message, 'Stall rack is already empty.');
}],
  ['proposeMarriage refuses an unknown citizen', () => {
  const campaign = courtshipCampaign();
  const result = proposeMarriage(campaign, 'agent_unknown');
  assert.equal(result.ok, false);
  assert.equal(result.message, 'Citizen not found in the Polity.');
}],
  ['proposeMarriage blocks remarriage while already bound', () => {
  const agent = agentFixture();
  const campaign = courtshipCampaign({
    dynasty: {
      ...createInitialCampaign(PROFILE).dynasty,
      spouseAgentId: agent.id,
      spouseName: agent.name,
    },
  });
  const result = proposeMarriage(campaign, agent.id);
  assert.equal(result.ok, false);
  assert.match(result.message, /Already bound in matrimony/);
}],
  ['proposeMarriage requires genuine courtship before a proposal', () => {
  const campaign = courtshipCampaign({
    courtship: { agentId: 'agent_livia', progress: 30, giftsGiven: 1, chatRounds: 2 },
  });
  const result = proposeMarriage(campaign, 'agent_livia');
  assert.equal(result.ok, false);
  assert.match(result.message, /genuine courtship/);
}],
  ['proposeMarriage refuses a moral compass too opposed to the suitor', () => {
  const campaign = courtshipCampaign({
    ethicalScore: 0,
    autonomousAgents: [agentFixture({ ethicalScore: 60 })],
  });
  const result = proposeMarriage(campaign, 'agent_livia');
  assert.equal(result.ok, false);
  assert.match(result.message, /refuses/);
}],
  ['proposeMarriage requires at least 45 affinity', () => {
  const campaign = courtshipCampaign({
    autonomousAgents: [
      agentFixture({ relationship: { affinity: 20, bondStatus: 'Acquaintance', owedFavors: 0, lastInteraction: 'Met' } }),
    ],
  });
  const result = proposeMarriage(campaign, 'agent_livia');
  assert.equal(result.ok, false);
  assert.match(result.message, /45 Affinity/);
}],
  ['proposeMarriage seals the pact when courtship, alignment and affinity all pass', () => {
  const campaign = courtshipCampaign();
  const result = proposeMarriage(campaign, 'agent_livia');
  assert.ok(result.ok);
  assert.equal(result.state.dynasty.spouseAgentId, 'agent_livia');
  assert.equal(result.state.dynasty.spouseName, 'Livia-Secunda');
  assert.equal(result.state.dynasty.marriedCycle, campaign.cycle);
  assert.equal(result.state.ethicalScore, Math.min(100, campaign.ethicalScore + 10));
  assert.equal(result.state.spouseState?.mood, 'content');

  const spouse = result.state.autonomousAgents.find((a) => a.id === 'agent_livia');
  assert.ok(spouse);
  assert.equal(spouse.relationship.bondStatus, 'Sworn Partner');
  assert.equal(spouse.relationship.affinity, Math.min(100, 70 + 25));
}],
  ['welcomeHeir requires an existing marriage', () => {
  const campaign = { ...createInitialCampaign(PROFILE), dinarii: 1000 };
  const result = welcomeHeir(campaign, 'Gaius', 'Martial');
  assert.equal(result.ok, false);
  assert.equal(result.message, 'You must be married to a citizen before welcoming a dynastic heir.');
}],
  ['welcomeHeir respects the Order of Sterilization', () => {
  const campaign = marriedCampaign({ lineageLaws: ['sterilization'] });
  const result = welcomeHeir(campaign, 'Gaius', 'Martial');
  assert.equal(result.ok, false);
  assert.match(result.message, /Order of Sterilization/);
}],
  ['welcomeHeir requires a name and the registry endowment', () => {
  const unnamed = marriedCampaign();
  assert.equal(welcomeHeir(unnamed, '   ', 'Martial').ok, false);

  const broke = marriedCampaign({ dinarii: 10 });
  const poor = welcomeHeir(broke, 'Gaius', 'Martial');
  assert.equal(poor.ok, false);
  assert.match(poor.message, /Requires 50 DA/);
}],
  ['welcomeHeir enrolls a trimmed, generation-bumped first heir as designated', () => {
  const campaign = marriedCampaign();
  const result = welcomeHeir(campaign, '  Gaius  ', 'Martial');
  assert.ok(result.ok);
  assert.equal(result.state.dinarii, campaign.dinarii - 50);
  assert.equal(result.state.ethicalScore, Math.min(100, campaign.ethicalScore + 5));
  assert.equal(result.state.dynasty.heirs.length, campaign.dynasty.heirs.length + 1);

  const heir = result.state.dynasty.heirs[result.state.dynasty.heirs.length - 1];
  assert.equal(heir.name, 'Gaius');
  assert.equal(heir.generation, campaign.dynasty.generation + 1);
  assert.equal(heir.isDesignatedHeir, true);
  assert.equal(heir.tutoringLevel, 0);
  assert.equal(heir.doctrineFocus, 'Martial');
}],
  ['the Trait Standard reaches the birth: a rejected parent trait is never inherited', () => {
  // consiliarius_ethicorum → benevolent_steward; the sovereign carries silver_tongued.
  const campaign = marriedCampaign({
    autonomousAgents: [agentFixture({ role: 'consiliarius_ethicorum' })],
    eugenicsPolicy: {
      active: true,
      approvedTraits: ['silver_tongued'],
      rejectedTraits: ['benevolent_steward'],
    },
  });
  const result = welcomeHeir(campaign, 'Claudia Minor', 'Martial');
  assert.equal(result.ok, true, result.message);
  const heir = lastHeir(result.state);
  assert.ok(heir.inheritedTraitIds.includes('silver_tongued'), 'the approved parent trait is inherited');
  assert.ok(
    !heir.inheritedTraitIds.includes('benevolent_steward'),
    'a rejected parent trait is never inherited'
  );
  assert.equal(isHeirFit(heir, result.state.eugenicsPolicy), true);
}],
  ['the Trait Standard substitutes the first approved trait when neither parent trait is approved', () => {
  const base = marriedCampaign({
    autonomousAgents: [agentFixture({ role: 'consiliarius_ethicorum' })],
    eugenicsPolicy: {
      active: true,
      approvedTraits: ['silver_tongued'],
      rejectedTraits: ['ascetic_jurist', 'benevolent_steward'],
    },
  });
  const campaign: CampaignState = {
    ...base,
    profile: { ...base.profile, traitIds: ['ascetic_jurist'] },
  };
  const result = welcomeHeir(campaign, 'Marcus Minor', 'Jurisprudence');
  assert.equal(result.ok, true, result.message);
  const heir = lastHeir(result.state);
  assert.deepEqual(heir.inheritedTraitIds, ['silver_tongued'], 'both rejected traits are replaced by the approved one');
  assert.equal(isHeirFit(heir, result.state.eugenicsPolicy), true);
}],
  ['the Trait Standard picks the first approved trait in policy order', () => {
  const base = marriedCampaign({
    eugenicsPolicy: {
      active: true,
      approvedTraits: ['iron_blooded', 'shadow_fingered'],
      rejectedTraits: [],
    },
  });
  // Default parent pair: silver_tongued (sovereign) + ascetic_jurist (Consiliarius Legalis).
  const campaign: CampaignState = {
    ...base,
    profile: { ...base.profile, traitIds: ['ruthless_machiavellian'] },
  };
  const heir = lastHeir(welcomeHeir(campaign, 'Drusus Minor', 'Martial').state);
  assert.deepEqual(
    heir.inheritedTraitIds,
    ['ruthless_machiavellian', 'iron_blooded'],
    'the first approved trait replaces the second parent trait'
  );
  assert.equal(isHeirFit(heir, campaign.eugenicsPolicy), true);
}],
  ['an approved parent trait is kept beside a neutral parent trait', () => {
  const campaign = marriedCampaign({
    eugenicsPolicy: { active: true, approvedTraits: ['silver_tongued'], rejectedTraits: [] },
  });
  const result = welcomeHeir(campaign, 'Livia Minor', 'Commerce');
  assert.equal(result.ok, true, result.message);
  const heir = lastHeir(result.state);
  assert.deepEqual(heir.inheritedTraitIds, ['silver_tongued', 'ascetic_jurist']);
  assert.equal(isHeirFit(heir, result.state.eugenicsPolicy), true);
}],
  ['an inactive Trait Standard leaves the parent-trait pair unchanged', () => {
  const campaign = marriedCampaign({
    eugenicsPolicy: {
      active: false,
      approvedTraits: ['iron_blooded'],
      rejectedTraits: ['ascetic_jurist', 'silver_tongued'],
    },
  });
  const heir = lastHeir(welcomeHeir(campaign, 'Aemilius Minor', 'Martial').state);
  assert.deepEqual(
    heir.inheritedTraitIds,
    ['silver_tongued', 'ascetic_jurist'],
    'the old parent-trait pair is untouched while the standard is inactive'
  );
}],
  ['an active Trait Standard with no approved traits leaves the parent-trait pair unchanged', () => {
  const campaign = marriedCampaign({
    eugenicsPolicy: {
      active: true,
      approvedTraits: [],
      rejectedTraits: ['ascetic_jurist', 'silver_tongued'],
    },
  });
  const heir = lastHeir(welcomeHeir(campaign, 'Valeria Minor', 'Commerce').state);
  assert.deepEqual(heir.inheritedTraitIds, ['silver_tongued', 'ascetic_jurist']);
}],
  ['tutorHeir advances the focus stat, tutoring tier, and ethical standing', () => {
  const heir = heirFixture({ doctrineFocus: 'Martial', tutoringLevel: 0, stats: { ...heirFixture().stats }, potentialStats: { might: 1 } });
  const base = createInitialCampaign(PROFILE);
  const campaign: CampaignState = {
    ...base,
    dinarii: 1000,
    ethicalScore: 40,
    dynasty: { ...base.dynasty, heirs: [heir] },
  };

  const result = tutorHeir(campaign, heir.id);
  assert.ok(result.ok);
  assert.equal(result.state.dinarii, campaign.dinarii - 75);
  assert.equal(result.state.ethicalScore, Math.min(100, campaign.ethicalScore + 4));

  const tutored = result.state.dynasty.heirs[0];
  assert.equal(tutored.tutoringLevel, 1);
  assert.equal(tutored.stats.might, 6);
  assert.equal(tutored.potentialStats.might, 3);
}],
  ['tutorHeir adds a guardianship bonus under successor_guardianship law', () => {
  const heir = heirFixture({ doctrineFocus: 'Jurisprudence', tutoringLevel: 0, potentialStats: { intellect: 1 } });
  const base = createInitialCampaign(PROFILE);
  const campaign: CampaignState = {
    ...base,
    dinarii: 1000,
    lineageLaws: ['successor_guardianship'],
    dynasty: { ...base.dynasty, heirs: [heir] },
  };

  const result = tutorHeir(campaign, heir.id);
  assert.ok(result.ok);
  assert.match(result.message, /Guardianship/);
  assert.equal(result.state.dynasty.heirs[0].potentialStats.intellect, 4); // 1 + (2 + 1)
}],
  ['tutorHeir rejects unknown heirs, mastered heirs, and a thin purse', () => {
  const base = createInitialCampaign(PROFILE);
  const heir = heirFixture({ tutoringLevel: 0 });

  const unknown = tutorHeir({ ...base, dynasty: { ...base.dynasty, heirs: [heir] } }, 'heir_missing');
  assert.equal(unknown.ok, false);
  assert.equal(unknown.message, 'Heir not found in lineage.');

  const mastered = tutorHeir(
    { ...base, dinarii: 1000, dynasty: { ...base.dynasty, heirs: [heirFixture({ tutoringLevel: 3 })] } },
    'heir_test_gaius'
  );
  assert.equal(mastered.ok, false);
  assert.match(mastered.message, /mastered all 3 Tiers/);

  const broke = tutorHeir({ ...base, dinarii: 10, dynasty: { ...base.dynasty, heirs: [heir] } }, heir.id);
  assert.equal(broke.ok, false);
  assert.match(broke.message, /Need 75 DA/);
}],
  ['an imported agent without an active mission cannot crash a civic interaction', () => {
  const base = createInitialCampaign(PROFILE);
  const target = base.autonomousAgents[0];
  const noMission: CampaignState = {
    ...base,
    autonomousAgents: [
      { ...target, activeMission: undefined as unknown as AutonomousAgent['activeMission'] },
      ...base.autonomousAgents.slice(1),
    ],
  };

  const aid = interactWithCitizen(noMission, target.id, 'aid_mission');
  assert.equal(aid.success, false, 'there is no mission to aid');
  assert.equal(aid.state, noMission, 'a refused aid changes nothing');

  const converse = interactWithCitizen(noMission, target.id, 'converse');
  assert.equal(converse.success, true, 'ordinary conversation still works');
  assert.ok(Number.isFinite(converse.state.dinarii));
  assert.equal(
    converse.state.autonomousAgents.find((agent) => agent.id === target.id)!.activeMission,
    undefined,
    'no phantom mission is written'
  );
}],
  ['an heir inherits Fortune from both bloodlines', () => {
  const state = marriedCampaign();
  const res = welcomeHeir(state, 'Fortuna Minor', 'Jurisprudence');
  assert.equal(res.ok, true, res.message);

  const heir = res.state.dynasty.heirs[0];
  const spouse = res.state.autonomousAgents.find((a) => a.id === res.state.dynasty.spouseAgentId);
  const expected = Math.max(
    3,
    Math.min(
      12,
      Math.round(((res.state.characterStats.luck ?? 6) + (spouse?.stats?.luck ?? 6)) / 2)
    )
  );
  assert.equal(heir.stats.luck, expected, 'heir Fortune is the parental average, clamped 3–12');
  assert.ok(Number.isFinite(heir.stats.luck));
  assert.notEqual(heir.stats.luck, undefined, 'heirs no longer default to a flat Fortune');
}],
  ['only the Heres Designatus may receive the mantle once one exists', () => {
  let state = marriedCampaign();
  state = welcomeHeir(state, 'First Born', 'Martial').state;
  state = welcomeHeir(state, 'Second Born', 'Commerce').state;
  const [first, second] = state.dynasty.heirs;
  assert.equal(first.isDesignatedHeir, true, 'the first heir is designated automatically');

  const refused = ascendAsHeir(state, second.id);
  assert.equal(refused.ok, false);
  assert.match(refused.message, /Heres Designatus/i);

  state = designateHeir(state, second.id);
  const ascended = ascendAsHeir(state, second.id);
  assert.equal(ascended.ok, true, ascended.message);
  assert.equal(ascended.state.profile.name, 'Second Born');
}],
  ['legacy saves with no designated heir can still ascend (no soft-lock)', () => {
  const base = createInitialCampaign(PROFILE);
  const legacyHeir = heirFixture({ id: 'heir_legacy', name: 'Legacy Minor', isDesignatedHeir: false });
  const legacy: CampaignState = {
    ...base,
    dynasty: { ...base.dynasty, heirs: [legacyHeir] },
  };
  const res = ascendAsHeir(legacy, legacyHeir.id);
  assert.equal(res.ok, true, 'a legacy lineage with no designated heir still passes the mantle');
  assert.equal(res.state.profile.name, 'Legacy Minor');
}],
  ['ascension carries the heir’s inherited Fortune into the new sovereign', () => {
  const base = createInitialCampaign(PROFILE);
  const heir = heirFixture({
    id: 'heir_fortune_ascension',
    name: 'Fortunata Minor',
    stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5, luck: 10 },
  });
  const campaign: CampaignState = {
    ...base,
    characterStats: { ...base.characterStats, luck: 6 },
    dynasty: { ...base.dynasty, heirs: [heir] },
  };
  const res = ascendAsHeir(campaign, heir.id);
  assert.equal(res.ok, true, res.message);
  assert.equal(res.state.characterStats.luck, 10, 'the heir’s Fortune is inherited, not reset to neutral 6');

  // A legacy heir without a Luck value still ascends on the neutral baseline.
  const legacyHeir = heirFixture({ id: 'heir_fortune_legacy', name: 'Legacy Fortune' });
  const legacy: CampaignState = {
    ...base,
    dynasty: { ...base.dynasty, heirs: [legacyHeir] },
  };
  const legacyRes = ascendAsHeir(legacy, legacyHeir.id);
  assert.equal(legacyRes.ok, true, legacyRes.message);
  assert.equal(legacyRes.state.characterStats.luck, 6, 'missing legacy Fortune reads as neutral 6');
}],
  ['extort draws from the victim’s purse up to 115 DA and debits the same amount', () => {
  const thin = coercionCampaign({ dinarii: 40 });
  const taken = interactWithCitizen(thin, 'agent_livia', 'extort');
  assert.equal(taken.success, true);
  assert.equal(taken.state.dinarii, thin.dinarii + 40, 'only the 40 DA actually in the purse is paid');
  assert.equal(coercedAgentOf(taken.state).dinarii, 0);
  assert.equal(coercedAgentOf(taken.state).relationship.lastCoercedCycle, thin.cycle);

  const rich = coercionCampaign({ dinarii: 300 });
  const capped = interactWithCitizen(rich, 'agent_livia', 'extort');
  assert.equal(capped.success, true);
  assert.equal(capped.state.dinarii, rich.dinarii + 115, 'the payout is capped at 115 DA');
  assert.equal(coercedAgentOf(capped.state).dinarii, 185, 'the purse is debited by the same 115 DA');
}],
  ['pickpocket steals at most 80 DA from the purse and trains Stealth only on success', () => {
  const rich = coercionCampaign({ dinarii: 300 });
  const lifted = interactWithCitizen(rich, 'agent_livia', 'pickpocket');
  assert.equal(lifted.success, true);
  assert.equal(lifted.state.dinarii, rich.dinarii + 80);
  assert.equal(coercedAgentOf(lifted.state).dinarii, 220);
  assert.equal(lifted.state.civicSkills.stealthThievery, rich.civicSkills.stealthThievery + 1);
  assert.equal(lifted.state.stats.theftsPulled, rich.stats.theftsPulled + 1);

  const thin = coercionCampaign({ dinarii: 30 });
  const small = interactWithCitizen(thin, 'agent_livia', 'pickpocket');
  assert.equal(small.success, true);
  assert.equal(small.state.dinarii, thin.dinarii + 30, 'only the 30 DA in the purse is lifted');
  assert.equal(coercedAgentOf(small.state).dinarii, 0);
}],
  ['extort is once per citizen per cycle and the same-cycle refusal is a no-op', () => {
  const campaign = coercionCampaign({ dinarii: 300 });
  const first = interactWithCitizen(campaign, 'agent_livia', 'extort');
  assert.equal(first.success, true);

  const second = interactWithCitizen(first.state, 'agent_livia', 'extort');
  assert.equal(second.success, false);
  assert.match(second.summary, /already been preyed on this cycle/);
  assert.deepEqual(second.state, first.state);

  const nextCycle = interactWithCitizen(
    { ...first.state, cycle: first.state.cycle + 1 },
    'agent_livia',
    'extort'
  );
  assert.equal(nextCycle.success, true);
  assert.equal(nextCycle.state.dinarii, first.state.dinarii + 115);
  assert.equal(coercedAgentOf(nextCycle.state).dinarii, 300 - 115 - 115);
}],
  ['pickpocket is once per citizen per cycle and the same-cycle refusal is a no-op', () => {
  const campaign = coercionCampaign({ dinarii: 300 });
  const first = interactWithCitizen(campaign, 'agent_livia', 'pickpocket');
  assert.equal(first.success, true);

  const second = interactWithCitizen(first.state, 'agent_livia', 'pickpocket');
  assert.equal(second.success, false);
  assert.match(second.summary, /already been preyed on this cycle/);
  assert.deepEqual(second.state, first.state);

  const nextCycle = interactWithCitizen(
    { ...first.state, cycle: first.state.cycle + 1 },
    'agent_livia',
    'pickpocket'
  );
  assert.equal(nextCycle.success, true);
  assert.equal(nextCycle.state.dinarii, first.state.dinarii + 80);
  assert.equal(coercedAgentOf(nextCycle.state).dinarii, 300 - 80 - 80);
}],
  ['a dry purse refuses extort and pickpocket before ethics, debt, affinity or dinarii change', () => {
  const campaign = coercionCampaign({ dinarii: 0 });
  for (const action of ['extort', 'pickpocket'] as const) {
    const res = interactWithCitizen(campaign, 'agent_livia', action);
    assert.equal(res.success, false);
    assert.equal(res.state, campaign);
    assert.equal(res.state.ethicalScore, campaign.ethicalScore);
    assert.equal(res.state.alignment.ethicalDebt, campaign.alignment.ethicalDebt);
    assert.equal(res.state.dinarii, campaign.dinarii);
    assert.equal(coercedAgentOf(res.state).relationship.affinity, 70);
    assert.equal(coercedAgentOf(res.state).relationship.lastCoercedCycle, undefined);
    assert.equal(coercedAgentOf(res.state).dinarii, 0);
  }
}],
  ['the weakest default roll fails pickpocket and learns no Stealth from the failure', () => {
  const weak = createInitialCampaign({
    name: 'Tiro',
    gender: 'male',
    roleId: 'arbitrator',
    companionId: 'sentinel',
    sigilId: 'aquila',
    traitIds: [],
    statSeed: 4,
  });
  const power =
    weak.characterStats.cunning * 5 +
    weak.civicSkills.stealthThievery * 7 +
    weak.characterStats.agility * 3;
  assert.equal(power, 38, 'arbitrator, statSeed 4, no trait is the weakest default roll');

  const target = weak.autonomousAgents[0];
  const res = interactWithCitizen(weak, target.id, 'pickpocket');
  assert.equal(res.success, false);
  assert.equal(res.state.civicSkills.stealthThievery, weak.civicSkills.stealthThievery);
  assert.equal(res.state.stats.theftsPulled, weak.stats.theftsPulled);
  assert.equal(coercedAgentOf(res.state, target.id).dinarii, target.dinarii);
  assert.equal(coercedAgentOf(res.state, target.id).relationship.lastCoercedCycle, weak.cycle);
}],
  ['pickpocket difficulty scales with the victim’s cunning and a failed attempt costs Stealth gain', () => {
  const baseAgent = agentFixture();
  const make = (victimCunning: number) =>
    coercionCampaign(
      { stats: { ...baseAgent.stats!, cunning: victimCunning } },
      { characterStats: { ...DEFAULT_STATS } } // power 5*5 + 5*7 + 5*3 = 75
    );

  const easy = interactWithCitizen(make(2), 'agent_livia', 'pickpocket');
  assert.equal(easy.success, true, 'cunning 2 → difficulty 72 ≤ power 75');

  const hardCampaign = make(5);
  const caught = interactWithCitizen(hardCampaign, 'agent_livia', 'pickpocket');
  assert.equal(caught.success, false, 'cunning 5 → difficulty 90 > power 75');
  assert.equal(caught.state.civicSkills.stealthThievery, DEFAULT_SKILLS.stealthThievery);
  assert.equal(coercedAgentOf(caught.state).dinarii, 300, 'a caught thief lifts nothing');
  assert.equal(caught.state.dinarii, hardCampaign.dinarii - 45, 'the caught thief pays the 45 DA fine');
}],
  ['Wave 99 — manipulate takes at most the citizen’s purse and stamps the cycle', () => {
  const thin = coercionCampaign({ dinarii: 40 });
  const t = interactWithCitizen(thin, 'agent_livia', 'manipulate');
  assert.equal(t.success, true, t.summary);
  assert.equal(t.state.dinarii, thin.dinarii + 40, 'never more than the purse');
  assert.equal(coercedAgentOf(t.state).dinarii, 0, 'the citizen is left with nothing');
  assert.equal(coercedAgentOf(t.state).relationship.lastCoercedCycle, thin.cycle);
  const rich = coercionCampaign({ dinarii: 300 });
  const before = coercedAgentOf(rich);
  const r = interactWithCitizen(rich, 'agent_livia', 'manipulate');
  assert.equal(r.success, true, r.summary);
  assert.equal(r.state.dinarii, rich.dinarii + 55, 'capped at 55 DA');
  assert.equal(coercedAgentOf(r.state).dinarii, 245, 'the citizen really pays');
  assert.equal(coercedAgentOf(r.state).relationship.owedFavors, before.relationship.owedFavors + 1);
  assert.equal(r.state.civicSkills.persuasion, rich.civicSkills.persuasion + 1);
  assert.equal(r.state.stats.manipulationsPulled, rich.stats.manipulationsPulled + 1);
  assert.ok(r.state.ethicalScore < rich.ethicalScore, 'manipulation still costs Ethics');
  assert.match(r.summary, /and 55 DA/);
}],
  ['Wave 99 — manipulation is a once-per-cycle lock shared with extortion', () => {
  const baseCampaign = coercionCampaign({ dinarii: 300 });
  const first = interactWithCitizen(baseCampaign, 'agent_livia', 'manipulate');
  assert.equal(first.success, true, first.summary);
  const second = interactWithCitizen(first.state, 'agent_livia', 'manipulate');
  assert.equal(second.success, false);
  assert.match(second.summary, /already been preyed on this cycle/);
  assert.equal(second.state, first.state, 'a refused manipulation changes nothing');
  const blockedExtort = interactWithCitizen(first.state, 'agent_livia', 'extort');
  assert.equal(blockedExtort.success, false);
  assert.match(blockedExtort.summary, /already been preyed on this cycle/);
  const next = interactWithCitizen({ ...first.state, cycle: first.state.cycle + 1 }, 'agent_livia', 'manipulate');
  assert.equal(next.success, true, 'the lock lifts next cycle');
  // Extortion first locks manipulation too.
  const e = interactWithCitizen(baseCampaign, 'agent_livia', 'extort');
  assert.equal(e.success, true, e.summary);
  const blockedManipulate = interactWithCitizen(e.state, 'agent_livia', 'manipulate');
  assert.equal(blockedManipulate.success, false);
  assert.match(blockedManipulate.summary, /already been preyed on this cycle/);
  assert.equal(blockedManipulate.state, e.state);
}],
  ['Wave 99 — an empty purse refuses manipulation at no cost and a failed attempt grants no Persuasion', () => {
  const dry = coercionCampaign({ dinarii: 0 });
  const r = interactWithCitizen(dry, 'agent_livia', 'manipulate');
  assert.equal(r.success, false);
  assert.match(r.summary, /purse is empty/);
  assert.equal(r.state, dry, 'refusal leaves the campaign untouched');
  assert.equal(coercedAgentOf(r.state).relationship.lastCoercedCycle, undefined);
  const weak = coercionCampaign({ ethicalScore: 90 }, {
    ethicalScore: 50,
    characterStats: { ...DEFAULT_STATS, charisma: 0, cunning: 0 },
    civicSkills: { ...DEFAULT_SKILLS, persuasion: 0 },
  });
  const f = interactWithCitizen(weak, 'agent_livia', 'manipulate');
  assert.equal(f.success, false, 'power 0 fails the roll');
  assert.equal(f.state.civicSkills.persuasion, weak.civicSkills.persuasion, 'no Persuasion for a failure');
  assert.ok(f.state.ethicalScore < weak.ethicalScore, 'failure still costs Ethics');
  assert.equal(coercedAgentOf(f.state).relationship.owedFavors, 0);
  assert.equal(coercedAgentOf(f.state).dinarii, 300, 'a failure takes no DA');
  assert.equal(coercedAgentOf(f.state).relationship.lastCoercedCycle, undefined);
  assert.equal(f.state.stats.manipulationsPulled, weak.stats.manipulationsPulled);
}],
  ['Wave 102 — a successful manipulation accrues one Ethical Debt and a tithe cannot restore Ethics while it stands', () => {
  const start = coercionCampaign();
  assert.equal(start.alignment.ethicalDebt, 0);
  const dealt = interactWithCitizen(start, 'agent_livia', 'manipulate');
  assert.equal(dealt.success, true, dealt.summary);
  assert.equal(dealt.state.alignment.ethicalDebt, 1, 'each successful manipulation adds +1 Ethical Debt');
  assert.match(dealt.summary, /\+1 Ethical Debt/);

  const tithed = interactWithCitizen(dealt.state, 'agent_livia', 'donate');
  assert.equal(tithed.success, true, tithed.summary);
  assert.equal(tithed.state.ethicalScore, dealt.state.ethicalScore, 'the tithe restores ZERO Ethics while Ethical Debt stands');
  assert.equal(tithed.state.alignment.ethicalDebt, 0, 'the tithe services 2 debt');
  assert.equal(tithed.state.dinarii, dealt.state.dinarii - 35, 'the debt-servicing tithe still costs 35 DA');
  assert.equal(coercedAgentOf(tithed.state).relationship.affinity, 79, 'the tithe still adds +15 Affinity');

  const repaired = interactWithCitizen(tithed.state, 'agent_livia', 'donate');
  assert.equal(repaired.state.alignment.ethicalDebt, 0);
  assert.equal(repaired.state.ethicalScore, tithed.state.ethicalScore + 14, 'a clear lien restores the full 0.4/DA tithe at positive Ethics');

  const weak = coercionCampaign({}, {
    characterStats: { ...DEFAULT_STATS, charisma: 0, cunning: 0 },
    civicSkills: { ...DEFAULT_SKILLS, persuasion: 0 },
  });
  const failed = interactWithCitizen(weak, 'agent_livia', 'manipulate');
  assert.equal(failed.success, false, 'a failed manipulation is not a debt success');
  assert.equal(failed.state.alignment.ethicalDebt, weak.alignment.ethicalDebt, 'a failed roll adds no Ethical Debt');
}],
  ['Wave 102 — ethics repair is priced by the deficit and 24 unpaid manipulations reach Infamia', () => {
  assert.equal(ethicsRepairGain(35, 50), 14, 'no deficit keeps the 0.4/DA rate');
  assert.equal(ethicsRepairGain(35, 0), 14);
  assert.equal(ethicsRepairGain(35, -10), 7);
  assert.equal(ethicsRepairGain(35, -50), 2);
  assert.equal(ethicsRepairGain(35, -100), 1);
  assert.equal(ethicsRepairGain(0, 50), 0);
  assert.equal(ethicsRepairGain(35, Number.NaN), 14, 'a corrupt score is not a deficit');
  const pricePerPoint = (deficit: number) => 35 / ethicsRepairGain(35, -deficit);
  assert.ok(pricePerPoint(10) > 35 / 14, 'one restored point costs more at −10 than at 0');
  assert.ok(pricePerPoint(50) > pricePerPoint(10), 'the price keeps rising with the deficit');
  assert.ok(pricePerPoint(100) > pricePerPoint(50));

  const poor = coercionCampaign({}, { ethicalScore: -50 });
  const gift = interactWithCitizen(poor, 'agent_livia', 'donate');
  assert.equal(gift.success, true, gift.summary);
  assert.equal(gift.state.ethicalScore, -48, 'a 35 DA tithe restores +2 at a −50 deficit');
  assert.equal(gift.state.dinarii, 465);
  assert.equal(gift.state.alignment.ethicalDebt, 0);
  assert.match(gift.summary, /\+2 Ethical Score at a −50 deficit/);

  const agents = Array.from({ length: 21 }, (_, i) => agentFixture({
    id: `agent_${i + 1}`,
    name: `Citizen ${i + 1}`,
    relationship: { affinity: 70, bondStatus: 'Friend', owedFavors: 0, lastInteraction: 'Courted' },
  }));
  let state: CampaignState = { ...coercionCampaign(), autonomousAgents: agents };
  assert.equal(state.alignment.ethicalDebt, 0);
  for (const a of state.autonomousAgents) {
    const res = interactWithCitizen(state, a.id, 'manipulate');
    assert.equal(res.success, true, res.summary);
    state = res.state;
  }
  assert.equal(state.alignment.ethicalDebt, 21, 'a full 21-citizen roster of manipulations = 21 debt');
  assert.equal(evaluateEnding(state), null, '21 debt is not yet Infamia');
  state = { ...state, cycle: state.cycle + 1 };
  for (const a of state.autonomousAgents.slice(0, 3)) {
    const res = interactWithCitizen(state, a.id, 'manipulate');
    assert.equal(res.success, true, res.summary);
    state = res.state;
  }
  assert.equal(state.alignment.ethicalDebt, 24, 'three more next cycle reach the Infamia threshold');
  assert.equal(state.dominance, 18, 'manipulation alone does not lift Dominance over the ending gate');
  assert.equal(evaluateEnding(state), 'codex_infamiae_exile', '24 unpaid manipulations reach the Infamia ending');

  const capped = interactWithCitizen(
    { ...state, cycle: state.cycle + 1, alignment: { ...state.alignment, ethicalDebt: 30 } },
    'agent_1',
    'manipulate',
  );
  assert.equal(capped.success, true, capped.summary);
  assert.equal(capped.state.alignment.ethicalDebt, 30, 'Ethical Debt still caps at 30');
}],
  ['Wave 102 — a newborn folds both parents in: spouse stats shape the child and spouse identity is recorded', () => {
  const weakSpouse = agentFixture({ stats: { might: 1, agility: 1, intellect: 1, charisma: 1, cunning: 1, resilience: 1, luck: 4 } });
  const strongSpouse = agentFixture({ stats: { might: 20, agility: 20, intellect: 20, charisma: 20, cunning: 20, resilience: 20, luck: 12 } });
  const withSpouse = (agent: AutonomousAgent) => ({ ...marriedCampaign(), autonomousAgents: [agent] });
  const weak = welcomeHeir(withSpouse(weakSpouse), 'Gaius', 'Martial');
  const strong = welcomeHeir(withSpouse(strongSpouse), 'Gaius', 'Martial');
  assert.ok(weak.ok && strong.ok);
  const weakHeir = lastHeir(weak.state);
  const strongHeir = lastHeir(strong.state);
  const mainStats = ['might', 'agility', 'intellect', 'charisma', 'cunning', 'resilience'] as const;
  const total = (heir: DynastyHeir) => mainStats.reduce((sum, stat) => sum + heir.stats[stat], 0);
  assert.ok(
    total(strongHeir) > total(weakHeir),
    `a spouse with 20s must sire a stronger child than one with 1s (${total(strongHeir)} vs ${total(weakHeir)})`
  );
  for (const stat of mainStats) {
    assert.ok(strongHeir.stats[stat] > weakHeir.stats[stat], `${stat} follows the second parent's stats`);
  }
  assert.equal(weakHeir.parentSpouseName, 'Livia-Secunda', 'the second parent is recorded on the child');
  assert.equal(weakHeir.stats.luck, 5, 'Fortune stays the parental average');
  assert.equal(strongHeir.stats.luck, 9, 'a luckier spouse raises the child Fortune average');

  const gladiatorSpouse = agentFixture({ role: 'civis_gladiator' });
  const swapped = welcomeHeir(withSpouse(gladiatorSpouse), 'Gaius', 'Martial');
  assert.ok(swapped.ok);
  assert.deepEqual(
    lastHeir(swapped.state).inheritedTraitIds,
    ['silver_tongued', 'iron_blooded'],
    'the spouse identity (role) supplies the second inherited trait'
  );
}],
  ['Wave 102 — birth dice are keyed by a stable birth ordinal, never by the child name or roster parity', () => {
  const base = marriedCampaign();
  assert.equal(nextHeirBirthOrdinal(base), 1);
  assert.equal(heirGenderForOrdinal(1), 'female');
  assert.equal(heirGenderForOrdinal(2), 'male');
  const namedA = welcomeHeir(base, 'Aurelia', 'Martial');
  const namedB = welcomeHeir(base, 'Zosimus', 'Martial');
  assert.ok(namedA.ok && namedB.ok);
  const a = lastHeir(namedA.state);
  const b = lastHeir(namedB.state);
  assert.deepEqual(a.stats, b.stats, 'renaming a child does not reroll heredity');
  assert.equal(a.gender, 'female');
  assert.equal(b.gender, 'female');
  assert.equal((a as DynastyHeir & { birthOrdinal?: number }).birthOrdinal, 1, 'the birth ordinal is stamped on the heir');
  assert.equal((b as DynastyHeir & { birthOrdinal?: number }).birthOrdinal, 1);
  assert.equal((namedA.state.dynasty as { heirsBorn?: number }).heirsBorn, 1, 'the dynasty counter persists the ordinal');
  assert.equal((base.dynasty as { heirsBorn?: number }).heirsBorn, undefined, 'the input campaign is not mutated');
  assert.equal(nextHeirBirthOrdinal(namedA.state), 2);

  const second = welcomeHeir(namedA.state, 'Gaius', 'Martial');
  assert.ok(second.ok);
  const child2 = lastHeir(second.state);
  assert.equal((child2 as DynastyHeir & { birthOrdinal?: number }).birthOrdinal, 2);
  assert.equal(child2.gender, 'male');
  assert.equal(nextHeirBirthOrdinal(second.state), 3);

  const branded = { ...namedA.state, dynasty: { ...namedA.state.dynasty, heirs: [] as DynastyHeir[] } };
  const afterBrand = welcomeHeir(branded, 'Gaius', 'Martial');
  assert.ok(afterBrand.ok);
  assert.equal(lastHeir(afterBrand.state).gender, 'male', 'a branded daughter does not force the next child female');

  const legacy: CampaignState = {
    ...base,
    dynasty: {
      ...base.dynasty,
      heirs: [heirFixture(), heirFixture({ id: 'heir_legacy_2', name: 'Livia Minor', gender: 'female' })],
    },
  };
  assert.equal(nextHeirBirthOrdinal(legacy), 3, 'a legacy save without a counter resumes after its roster');
  const legacyBirth = welcomeHeir(legacy, 'Tertius', 'Martial');
  assert.ok(legacyBirth.ok);
  assert.equal((lastHeir(legacyBirth.state) as DynastyHeir & { birthOrdinal?: number }).birthOrdinal, 3);
  assert.equal((legacyBirth.state.dynasty as { heirsBorn?: number }).heirsBorn, 3);
}],
];









// ---------------------------------------------------------------------------
// Marriage gating
// ---------------------------------------------------------------------------

function courtshipCampaign(overrides: Partial<CampaignState> = {}): CampaignState {
  const agent = agentFixture();
  return {
    ...createInitialCampaign(PROFILE),
    ethicalScore: 40,
    autonomousAgents: [agent],
    courtship: { agentId: agent.id, progress: 80, giftsGiven: 2, chatRounds: 5 },
    ...overrides,
  };
}







// ---------------------------------------------------------------------------
// Heir ascension & tutoring
// ---------------------------------------------------------------------------

function marriedCampaign(overrides: Partial<CampaignState> = {}): CampaignState {
  const agent = agentFixture();
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    dinarii: 1000,
    autonomousAgents: [agent],
    dynasty: {
      ...base.dynasty,
      spouseAgentId: agent.id,
      spouseName: agent.name,
      marriedCycle: base.cycle,
    },
    ...overrides,
  };
}





function lastHeir(state: CampaignState): DynastyHeir {
  return state.dynasty.heirs[state.dynasty.heirs.length - 1];
}















// ---------------------------------------------------------------------------
// Coerce & Crime economics (W2-CRIME-ECON-91)
// ---------------------------------------------------------------------------

function coercionCampaign(
  agentOverrides: Partial<AutonomousAgent> = {},
  overrides: Partial<CampaignState> = {}
): CampaignState {
  const agent = agentFixture({
    dinarii: 300,
    relationship: { affinity: 70, bondStatus: 'Friend', owedFavors: 0, lastInteraction: 'Courted' },
    ...agentOverrides,
  });
  return {
    ...createInitialCampaign(PROFILE),
    cycle: 3,
    dinarii: 500,
    ethicalScore: 50,
    // cunning 10 → pickpocket power 10*5 + 5*7 + 5*3 = 100 against a cunning-6
    // victim's difficulty 60 + 6*6 = 96.
    characterStats: { ...DEFAULT_STATS, cunning: 10 },
    civicSkills: { ...DEFAULT_SKILLS },
    autonomousAgents: [agent],
    ...overrides,
  };
}

const coercedAgentOf = (state: CampaignState, id = 'agent_livia'): AutonomousAgent =>
  state.autonomousAgents.find((a) => a.id === id)!;








test('lifeSimEngine.test.ts — 47 cases', async () => {
  const failures: Array<{ caseName: string; error: unknown }> = [];
  for (const [caseName, run] of CASES) {
    try {
      await run();
    } catch (error) {
      failures.push({ caseName, error });
    }
  }
  if (failures.length === 0) return;
  const lines = failures.map(({ caseName, error }) => {
    const message = error instanceof Error ? error.message : String(error);
    return "  - " + caseName + ": " + message;
  });
  throw new Error(
    failures.length + " of " + CASES.length + " case(s) failed in " + 'lifeSimEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
