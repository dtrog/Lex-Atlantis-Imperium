import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  ascendAsHeir,
  barterMarketItem,
  buyMarketItem,
  designateHeir,
  getEffectiveBuyPrice,
  getStealSuccessScore,
  interactWithCitizen,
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

test('getEffectiveBuyPrice applies a capped barter/charisma discount and floors at 40 DA', () => {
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
});

test('getStealSuccessScore compares cunning + stealth + agility against the listing difficulty', () => {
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
});

test('buyMarketItem purchases cleanly, deducting the effective price and adding the item', () => {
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
});

test('buyMarketItem refuses out-of-stock and underfunded purchases without mutating state', () => {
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
});

test('barterMarketItem trades resources without spending dinarii', () => {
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
});

test('barterMarketItem rejects empty stalls and missing materials', () => {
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
});

test('stealMarketItem succeeds with a high enough score, staining ethics and the shadow axis', () => {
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
});

test('stealMarketItem is caught on a low score, fining the player and leaving stock intact', () => {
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
});

test('stealMarketItem reports an already-emptied stall', () => {
  const campaign = marketCampaign({ marketListings: [listingFixture({ stock: 0 })] });
  const result = stealMarketItem(campaign, 'mkt_test_gladius');
  assert.equal(result.ok, false);
  assert.equal(result.message, 'Stall rack is already empty.');
});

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

test('proposeMarriage refuses an unknown citizen', () => {
  const campaign = courtshipCampaign();
  const result = proposeMarriage(campaign, 'agent_unknown');
  assert.equal(result.ok, false);
  assert.equal(result.message, 'Citizen not found in the Polity.');
});

test('proposeMarriage blocks remarriage while already bound', () => {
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
});

test('proposeMarriage requires genuine courtship before a proposal', () => {
  const campaign = courtshipCampaign({
    courtship: { agentId: 'agent_livia', progress: 30, giftsGiven: 1, chatRounds: 2 },
  });
  const result = proposeMarriage(campaign, 'agent_livia');
  assert.equal(result.ok, false);
  assert.match(result.message, /genuine courtship/);
});

test('proposeMarriage refuses a moral compass too opposed to the suitor', () => {
  const campaign = courtshipCampaign({
    ethicalScore: 0,
    autonomousAgents: [agentFixture({ ethicalScore: 60 })],
  });
  const result = proposeMarriage(campaign, 'agent_livia');
  assert.equal(result.ok, false);
  assert.match(result.message, /refuses/);
});

test('proposeMarriage requires at least 45 affinity', () => {
  const campaign = courtshipCampaign({
    autonomousAgents: [
      agentFixture({ relationship: { affinity: 20, bondStatus: 'Acquaintance', owedFavors: 0, lastInteraction: 'Met' } }),
    ],
  });
  const result = proposeMarriage(campaign, 'agent_livia');
  assert.equal(result.ok, false);
  assert.match(result.message, /45 Affinity/);
});

test('proposeMarriage seals the pact when courtship, alignment and affinity all pass', () => {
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
});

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

test('welcomeHeir requires an existing marriage', () => {
  const campaign = { ...createInitialCampaign(PROFILE), dinarii: 1000 };
  const result = welcomeHeir(campaign, 'Gaius', 'Martial');
  assert.equal(result.ok, false);
  assert.equal(result.message, 'You must be married to a citizen before welcoming a dynastic heir.');
});

test('welcomeHeir respects the Order of Sterilization', () => {
  const campaign = marriedCampaign({ lineageLaws: ['sterilization'] });
  const result = welcomeHeir(campaign, 'Gaius', 'Martial');
  assert.equal(result.ok, false);
  assert.match(result.message, /Order of Sterilization/);
});

test('welcomeHeir requires a name and the registry endowment', () => {
  const unnamed = marriedCampaign();
  assert.equal(welcomeHeir(unnamed, '   ', 'Martial').ok, false);

  const broke = marriedCampaign({ dinarii: 10 });
  const poor = welcomeHeir(broke, 'Gaius', 'Martial');
  assert.equal(poor.ok, false);
  assert.match(poor.message, /Requires 50 DA/);
});

test('welcomeHeir enrolls a trimmed, generation-bumped first heir as designated', () => {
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
});

function lastHeir(state: CampaignState): DynastyHeir {
  return state.dynasty.heirs[state.dynasty.heirs.length - 1];
}

test('the Trait Standard reaches the birth: a rejected parent trait is never inherited', () => {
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
});

test('the Trait Standard substitutes the first approved trait when neither parent trait is approved', () => {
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
});

test('the Trait Standard picks the first approved trait in policy order', () => {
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
});

test('an approved parent trait is kept beside a neutral parent trait', () => {
  const campaign = marriedCampaign({
    eugenicsPolicy: { active: true, approvedTraits: ['silver_tongued'], rejectedTraits: [] },
  });
  const result = welcomeHeir(campaign, 'Livia Minor', 'Commerce');
  assert.equal(result.ok, true, result.message);
  const heir = lastHeir(result.state);
  assert.deepEqual(heir.inheritedTraitIds, ['silver_tongued', 'ascetic_jurist']);
  assert.equal(isHeirFit(heir, result.state.eugenicsPolicy), true);
});

test('an inactive Trait Standard leaves the parent-trait pair unchanged', () => {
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
});

test('an active Trait Standard with no approved traits leaves the parent-trait pair unchanged', () => {
  const campaign = marriedCampaign({
    eugenicsPolicy: {
      active: true,
      approvedTraits: [],
      rejectedTraits: ['ascetic_jurist', 'silver_tongued'],
    },
  });
  const heir = lastHeir(welcomeHeir(campaign, 'Valeria Minor', 'Commerce').state);
  assert.deepEqual(heir.inheritedTraitIds, ['silver_tongued', 'ascetic_jurist']);
});

test('tutorHeir advances the focus stat, tutoring tier, and ethical standing', () => {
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
});

test('tutorHeir adds a guardianship bonus under successor_guardianship law', () => {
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
});

test('tutorHeir rejects unknown heirs, mastered heirs, and a thin purse', () => {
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
});

test('an imported agent without an active mission cannot crash a civic interaction', () => {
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
});

test('an heir inherits Fortune from both bloodlines', () => {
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
});

test('only the Heres Designatus may receive the mantle once one exists', () => {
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
});

test('legacy saves with no designated heir can still ascend (no soft-lock)', () => {
  const base = createInitialCampaign(PROFILE);
  const legacyHeir = heirFixture({ id: 'heir_legacy', name: 'Legacy Minor', isDesignatedHeir: false });
  const legacy: CampaignState = {
    ...base,
    dynasty: { ...base.dynasty, heirs: [legacyHeir] },
  };
  const res = ascendAsHeir(legacy, legacyHeir.id);
  assert.equal(res.ok, true, 'a legacy lineage with no designated heir still passes the mantle');
  assert.equal(res.state.profile.name, 'Legacy Minor');
});

test('ascension carries the heir’s inherited Fortune into the new sovereign', () => {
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
});
