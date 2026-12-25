// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { initialSpouseState } from './spouseDynamics';
import { normalizeCampaign } from './saveSystem';
import {
  EMPTY_CUP_OBSERVANCE_ID,
  asceticStreak,
  asceticVowOf,
  emptyCupBrokenThisCycle,
  keepObservance,
} from './asceticEngine';
import {
  addDrugDependence, assignLabWorker, bribeViceRegulators, buildDrugLab, buySubstance, consumeSubstance,
  CHEMIST_DOSE_DEPENDENCE, doseDependence,
  initialViceState, PLAYER_DOSE_HIGH_ENERGY, playerWithdrawalEnergyCost, sellSubstance, stepVice, treatDrugAddiction,
} from './viceEngine';
import type { AutonomousAgent, CampaignState, DynastyHeir, SubstanceId } from './types';

const PROFILE = {
  name: 'Nero Vex', gender: 'male' as const, roleId: 'magnate' as const,
  companionId: 'logician' as const, sigilId: 'eclipse' as const,
  traitIds: ['ruthless_machiavellian' as const, 'shadow_fingered' as const],
};

function withHousehold(base: CampaignState): CampaignState {
  const spouse: AutonomousAgent = {
    id: 'agent_spouse_vice', name: 'Drusilla Vex', gender: 'female',
    stats: { might: 4, agility: 5, intellect: 5, charisma: 5, cunning: 4, resilience: 4 },
    designation: 'CON-V', role: 'consiliarius_ethicorum', officeTitle: 'Consort',
    clauseRef: '§4.4', status: 'Living Civic Life', location: 'Domus',
    energy: 60, loyalty: 60, dinarii: 40, ethicalScore: 0,
    currentActivity: 'Unhappy.', activeMission: { id: 'am_v', title: 'Duty', kind: 'audit', targetNationId: 'europa', progress: 10, rewardDinarii: 30, summary: 'Audit.' },
    completedMissions: 0, relationship: { affinity: 35, bondStatus: 'Acquaintance', owedFavors: 0, lastInteraction: 'Silence.' },
  };
  return {
    ...base,
    vetting: { ...base.vetting, completed: true, duelWon: true },
    currentOfficeId: 'chemist',
    unlockedOfficeIds: ['aspirans', 'civis', 'vetting_agent', 'chemist'],
    dinarii: 3000,
    resources: { ...base.resources, promethium: 9, aetherCores: 9 },
    autonomousAgents: [spouse, ...base.autonomousAgents],
    dynasty: { ...base.dynasty, spouseAgentId: spouse.id, spouseName: spouse.name },
    spouseState: initialSpouseState(),
    slaves: [{
      id: 'slave_vice_1', name: 'Dren', gender: 'male', origin: 'Market Auction',
      capturedCycle: 1, stats: { might: 5, agility: 4, intellect: 3, charisma: 3, cunning: 4, resilience: 5 },
      working: false, health: 90, workRate: 40, rations: 'full',
    }],
    viceState: initialViceState(base),
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['vice availability follows the Imperator temperament', () => {
  const base = createInitialCampaign(PROFILE);
  const sadistic = initialViceState({ ...base, imperatorWickedness: 80 });
  const benevolent = initialViceState({ ...base, imperatorWickedness: -80 });
  assert.equal(sadistic.comfortDistrict, true);
  assert.ok(sadistic.dealers > benevolent.dealers);
  assert.equal(benevolent.comfortDistrict, false);
  assert.equal(benevolent.dealers, 0);
}],
  ['a chemist can build a lab, assign labour, produce and sell', () => {
  let campaign = withHousehold(createInitialCampaign(PROFILE));
  const built = buildDrugLab(campaign);
  assert.equal(built.ok, true, built.message);
  campaign = built.state;
  assert.equal(campaign.drugLabs?.length, 1);

  const assigned = assignLabWorker(campaign, campaign.drugLabs![0].id, 'slave', 'slave_vice_1');
  assert.equal(assigned.ok, true);
  campaign = assigned.state;

  const beforeStock = campaign.viceState!.substances.soma.stock;
  const stepped = stepVice({ ...campaign, cycle: 2 });
  assert.ok(stepped.viceState!.substances.soma.stock > beforeStock);
  assert.ok((stepped.slaves[0].drugAddiction ?? 0) > 0);

  const bought = buySubstance(stepped, 'soma', 3);
  assert.equal(bought.ok, true);
  const sold = sellSubstance(bought.state, 'soma', 2);
  assert.equal(sold.ok, true);
  assert.ok(sold.state.viceState!.heat > stepped.viceState!.heat);
}],
  ['family can be dosed, addicted and treated; regulators can be bribed', () => {
  let campaign = withHousehold(createInitialCampaign(PROFILE));
  const topUp = buySubstance(campaign, 'nectar', 3);
  assert.equal(topUp.ok, true);
  campaign = topUp.state;

  const dosed = consumeSubstance(campaign, 'nectar', 'spouse');
  assert.equal(dosed.ok, true);
  assert.ok((dosed.state.spouseState?.drugAddiction ?? 0) > 0);

  const treated = treatDrugAddiction(dosed.state, 'spouse');
  assert.equal(treated.ok, true);
  assert.ok((treated.state.spouseState?.drugAddiction ?? 0) < (dosed.state.spouseState?.drugAddiction ?? 0));

  const heat = campaign.viceState!.heat;
  const bribed = bribeViceRegulators(campaign);
  assert.equal(bribed.ok, true);
  assert.ok(bribed.state.viceState!.heat < heat);
}],
  ['dosing/treating a spouse with no spouse state is refused, not redirected to a slave', () => {
  const household = withHousehold(createInitialCampaign(PROFILE));
  const noSpouse: CampaignState = {
    ...household,
    dynasty: { ...household.dynasty, spouseAgentId: null, spouseName: null },
    spouseState: null,
    viceState: { ...household.viceState!, substances: { ...household.viceState!.substances, nectar: { stock: 5, price: 35, quality: 65 } } },
    slaves: household.slaves.map((s) => ({ ...s, drugAddiction: 10 })),
  };

  const dosed = consumeSubstance(noSpouse, 'nectar', 'spouse');
  assert.equal(dosed.ok, false, 'there is no spouse to dose');
  assert.equal(dosed.state.slaves[0].drugAddiction, 10, 'a slave is not dosed in their place');

  const treated = treatDrugAddiction(noSpouse, 'spouse');
  assert.equal(treated.ok, false, 'there is no spouse to treat');
  assert.equal(treated.state.dinarii, noSpouse.dinarii, 'no treatment fee is charged');
  assert.equal(treated.state.slaves[0].drugAddiction, 10, 'a slave is not treated in their place');
}],
  ['non-finite quantities cannot poison the vice economy with NaN', () => {
  const household = withHousehold(createInitialCampaign(PROFILE));
  const bought = buySubstance(household, 'soma', Number.NaN);
  assert.equal(bought.ok, false, 'a NaN purchase is refused');
  assert.equal(bought.state.dinarii, household.dinarii);
  assert.ok(Number.isFinite(bought.state.dinarii));

  const sold = sellSubstance(household, 'soma', Number.NaN);
  assert.equal(sold.ok, false, 'a NaN sale is refused');
  assert.equal(sold.state.dinarii, household.dinarii);
  assert.ok(Number.isFinite(sold.state.dinarii));
  assert.equal(sold.state.viceState!.substances.soma.stock, household.viceState!.substances.soma.stock);
}],
  ['non-finite in-memory dinarii, comfort fervor and slave health are repaired each cycle', () => {
  let campaign = withHousehold(createInitialCampaign(PROFILE));
  campaign = buildDrugLab(campaign).state;
  const labId = campaign.drugLabs![0].id;
  campaign = assignLabWorker(campaign, labId, 'slave', 'slave_vice_1').state;

  const corrupt: CampaignState = {
    ...campaign,
    dinarii: Number.NaN,
    slaves: campaign.slaves.map((s) => ({ ...s, health: Number.NaN })),
    // Open the comfort district so its per-cycle take is exercised as well.
    viceState: { ...campaign.viceState!, comfortDistrict: true },
    arenaRecord: {
      tournamentsHeld: 0,
      tournamentsWon: 0,
      spectacleHigh: 0,
      crowdFervor: Number.NaN,
    },
  };

  const stepped = stepVice({ ...corrupt, cycle: campaign.cycle + 1 });
  assert.equal(stepped.dinarii, 20, 'NaN purse and fervor are treated as 0 + the base 20 DA district take');
  assert.ok(Number.isFinite(stepped.dinarii));
  assert.ok(stepped.slaves.every((s) => Number.isFinite(s.health)), 'corrupt health is repaired, not propagated');
  assert.equal(
    stepped.slaves.find((s) => s.id === 'slave_vice_1')!.health,
    0,
    'non-finite health is treated as dead stock'
  );
}],
  ['corrupt drug labs and market listings are repaired into engine-safe shapes', () => {
  const base = withHousehold(createInitialCampaign(PROFILE));
  const corrupt = {
    ...base,
    marketListings: [{}, null, { id: 'listing_ok', item: { id: 'item_ok', name: 'Blade' }, stock: 2 }],
    drugLabs: [{}, { id: 'lab_broken', assignedSlaveIds: 'nope', produces: 'meth' }],
  } as unknown as CampaignState;

  const normalized = normalizeCampaign(corrupt);
  assert.equal(normalized.marketListings.length, 1, 'unusable listings are dropped');
  assert.deepEqual(normalized.marketListings[0].barterMaterials, {}, 'barterMaterials is iterable');
  assert.equal(normalized.drugLabs!.length, 1);
  assert.deepEqual(normalized.drugLabs![0].assignedSlaveIds, []);
  assert.deepEqual(normalized.drugLabs![0].assignedHeirIds, []);
  assert.equal(normalized.drugLabs![0].produces, 'soma');
  assert.doesNotThrow(() => stepVice(normalized), 'stepVice must survive repaired labs');
}],
  ['stepVice does not crash on a lab producing an unknown substance', () => {
  const household = withHousehold(createInitialCampaign(PROFILE));
  const built = buildDrugLab(household).state;
  const labId = built.drugLabs![0].id;
  const assigned = assignLabWorker(built, labId, 'slave', 'slave_vice_1').state;
  const beforeStock = assigned.viceState!.substances.soma.stock;

  // A hand-edited lab with an output no substance listing knows about.
  const corrupt: CampaignState = {
    ...assigned,
    drugLabs: assigned.drugLabs!.map((l) =>
      l.id === labId ? { ...l, produces: 'meth' as SubstanceId } : l
    ),
  };

  const stepped = stepVice({ ...corrupt, cycle: assigned.cycle + 1 });
  assert.equal(
    stepped.viceState!.substances.soma.stock,
    beforeStock,
    'no doses materialize from an unknown substance'
  );
  assert.ok(!('meth' in stepped.viceState!.substances), 'no phantom substance listing is created');
  assert.equal(
    stepped.drugLabs!.find((l) => l.id === labId)!.assignedSlaveIds.length,
    1,
    'the worker assignment survives the skipped cycle'
  );
}],
  ['the vice money printer is closed: a buy -> sell round trip is a loss', () => {
  const household = withHousehold(createInitialCampaign(PROFILE));
  const start = household.dinarii;
  const bought = buySubstance(household, 'soma', 5);
  assert.equal(bought.ok, true, bought.message);
  const sold = sellSubstance(bought.state, 'soma', 5);
  assert.equal(sold.ok, true, sold.message);
  assert.ok(sold.state.dinarii < start, 'selling back cannot exceed the purchase price');
}],
  ['street price moves with supply: buying lifts it, selling crashes it', () => {
  const household = withHousehold(createInitialCampaign(PROFILE));
  const basePrice = household.viceState!.substances.soma.price;
  const bought = buySubstance(household, 'soma', 5);
  assert.ok(
    bought.state.viceState!.substances.soma.price > basePrice,
    'buying tightens supply and lifts the price'
  );
  const boughtPrice = bought.state.viceState!.substances.soma.price;
  const sold = sellSubstance(bought.state, 'soma', 5);
  assert.ok(
    sold.state.viceState!.substances.soma.price < boughtPrice,
    'flooding the market crashes the price'
  );
}],
  ['a large buy cannot pump the street price and resell at a profit', () => {
  const household = withHousehold(createInitialCampaign(PROFILE));
  const start = household.dinarii;
  const bought = buySubstance(household, 'soma', 100);
  assert.equal(bought.ok, true, bought.message);
  assert.equal(bought.state.dinarii, start - Math.round(100 * ((18 + 36) / 2)), 'slippage is paid on the whole order');
  assert.equal(bought.state.viceState!.substances.soma.price, 36, 'the buy marks the price to its 2x-band ceiling');
  const sold = sellSubstance(bought.state, 'soma', 100);
  assert.equal(sold.ok, true, sold.message);
  assert.equal(
    sold.state.dinarii,
    bought.state.dinarii + Math.round(100 * ((36 + 18 * 0.6) / 2) * 0.72),
    'sell revenue is the average pre/post price times the 0.72 spread (floored at the 0.6x band)'
  );
  assert.ok(sold.state.dinarii < start, 'a 100-unit round trip is a loss — no price-pump printer');
}],
  ['single-unit round trips are losses for every compound', () => {
  const household = withHousehold(createInitialCampaign(PROFILE));
  for (const id of ['soma', 'nectar', 'dust'] as const) {
    const bought = buySubstance(household, id, 1);
    assert.equal(bought.ok, true, `${id}: ${bought.message}`);
    const sold = sellSubstance(bought.state, id, 1);
    assert.equal(sold.ok, true, `${id}: ${sold.message}`);
    assert.ok(sold.state.dinarii < household.dinarii, `${id}: a 1-unit round trip is a loss`);
  }
}],
  ['selling vice lowers Ethical Score; it is not a virtue printer', () => {
  const household = withHousehold(createInitialCampaign(PROFILE));
  const bought = buySubstance(household, 'soma', 5);
  assert.equal(bought.ok, true, bought.message);
  const sold = sellSubstance(bought.state, 'soma', 5);
  assert.equal(sold.ok, true, sold.message);
  assert.ok(
    sold.state.ethicalScore < bought.state.ethicalScore,
    'the compound trade stains the seller (morality is negative)'
  );
}],
  ['one worker can only run one lab: assignment moves between laboratories', () => {
  let campaign = withHousehold(createInitialCampaign(PROFILE));
  campaign = buildDrugLab(campaign).state;
  campaign = buildDrugLab(campaign).state;
  assert.equal(campaign.drugLabs!.length, 2);
  const [labA, labB] = campaign.drugLabs!;

  const first = assignLabWorker(campaign, labA.id, 'slave', 'slave_vice_1');
  assert.equal(first.ok, true, first.message);
  const moved = assignLabWorker(first.state, labB.id, 'slave', 'slave_vice_1');
  assert.equal(moved.ok, true, moved.message);
  assert.deepEqual(moved.state.drugLabs!.find((l) => l.id === labA.id)!.assignedSlaveIds, [], 'old lab loses the worker');
  assert.deepEqual(moved.state.drugLabs!.find((l) => l.id === labB.id)!.assignedSlaveIds, ['slave_vice_1']);
  assert.equal(moved.state.slaves[0].assignedLabId, labB.id, 'the slave points at the new lab');
}],
  ['auto assignment cycles through unassigned workers instead of rejecting repeats', () => {
  let campaign = withHousehold(createInitialCampaign(PROFILE));
  campaign = {
    ...campaign,
    slaves: [
      ...campaign.slaves,
      {
        id: 'slave_vice_2', name: 'Sera', gender: 'female', origin: 'Market Auction',
        capturedCycle: 1, stats: { might: 4, agility: 4, intellect: 4, charisma: 4, cunning: 4, resilience: 4 },
        working: false, health: 80, workRate: 40, rations: 'full',
      },
    ],
  };
  campaign = buildDrugLab(campaign).state;
  const labId = campaign.drugLabs![0].id;

  const first = assignLabWorker(campaign, labId, 'slave');
  assert.equal(first.ok, true, first.message);
  const second = assignLabWorker(first.state, labId, 'slave');
  assert.equal(second.ok, true, second.message);
  assert.deepEqual(
    [...second.state.drugLabs![0].assignedSlaveIds].sort(),
    ['slave_vice_1', 'slave_vice_2'],
    'the second call assigns the other slave rather than duplicating the first'
  );
  const third = assignLabWorker(second.state, labId, 'slave');
  assert.equal(third.ok, false, 'once every slave is assigned, the action refuses');
}],
  ['legacy saves with one worker in two labs are deduplicated on the next cycle', () => {
  let campaign = withHousehold(createInitialCampaign(PROFILE));
  campaign = buildDrugLab(campaign).state;
  campaign = buildDrugLab(campaign).state;
  const [labA, labB] = campaign.drugLabs!;
  const duped: CampaignState = {
    ...campaign,
    drugLabs: campaign.drugLabs!.map((l) => ({ ...l, assignedSlaveIds: ['slave_vice_1'] })),
  };
  const stepped = stepVice({ ...duped, cycle: 2 });
  const idsA = stepped.drugLabs!.find((l) => l.id === labA.id)!.assignedSlaveIds;
  const idsB = stepped.drugLabs!.find((l) => l.id === labB.id)!.assignedSlaveIds;
  assert.deepEqual(idsA, ['slave_vice_1'], 'the first lab keeps the worker');
  assert.deepEqual(idsB, [], 'the duplicate assignment is stripped from the later lab');
}],
  ['a dead or sold lab worker is pruned and stops producing', () => {
  let campaign = withHousehold(createInitialCampaign(PROFILE));
  campaign = buildDrugLab(campaign).state;
  const labId = campaign.drugLabs![0].id;
  campaign = assignLabWorker(campaign, labId, 'slave', 'slave_vice_1').state;
  const beforeStep = campaign.viceState!.substances.soma.stock;

  // The worker dies / is sold: the lab keeps the stale id, but no body remains.
  const emptyLab: CampaignState = { ...campaign, slaves: [] };
  const stepped = stepVice({ ...emptyLab, cycle: 2 });
  assert.equal(stepped.viceState!.substances.soma.stock, beforeStep, 'no ghost-worker production');
  assert.deepEqual(stepped.drugLabs![0].assignedSlaveIds, [], 'the stale id is pruned');

  // A corpse still on the roster (health 0) is dead labour and is pruned too.
  const deadInRoster: CampaignState = {
    ...campaign,
    slaves: campaign.slaves.map((s) => ({ ...s, health: 0 })),
  };
  const steppedDead = stepVice({ ...deadInRoster, cycle: 2 });
  assert.equal(steppedDead.viceState!.substances.soma.stock, beforeStep, 'a health-0 worker produces nothing');
  assert.deepEqual(steppedDead.drugLabs![0].assignedSlaveIds, [], 'the dead id is pruned');
}],
  ['a spouse can be moved between labs without being duplicated', () => {
  let campaign = withHousehold(createInitialCampaign(PROFILE));
  campaign = buildDrugLab(campaign).state;
  campaign = buildDrugLab(campaign).state;
  const [labA, labB] = campaign.drugLabs!;
  const spouseId = campaign.dynasty.spouseAgentId!;

  const first = assignLabWorker(campaign, labA.id, 'spouse');
  assert.equal(first.ok, true, first.message);
  assert.deepEqual(first.state.drugLabs!.find((l) => l.id === labA.id)!.assignedSpouseIds, [spouseId]);

  const moved = assignLabWorker(first.state, labB.id, 'spouse');
  assert.equal(moved.ok, true, moved.message);
  assert.deepEqual(moved.state.drugLabs!.find((l) => l.id === labA.id)!.assignedSpouseIds, [], 'the old lab loses the spouse');
  assert.deepEqual(moved.state.drugLabs!.find((l) => l.id === labB.id)!.assignedSpouseIds, [spouseId]);
  assert.equal(moved.state.ethicalScore, first.state.ethicalScore, 'moving an already-assigned spouse is not a fresh outrage');
}],
  ['a lab worker cannot be assigned twice; production counts unique workers', () => {
  let campaign = withHousehold(createInitialCampaign(PROFILE));
  campaign = buildDrugLab(campaign).state;
  const labId = campaign.drugLabs![0].id;

  const first = assignLabWorker(campaign, labId, 'slave', 'slave_vice_1');
  assert.equal(first.ok, true, first.message);
  const second = assignLabWorker(first.state, labId, 'slave', 'slave_vice_1');
  assert.equal(second.ok, false, 'the same slave is rejected on re-assignment');
  assert.equal(second.state.drugLabs![0].assignedSlaveIds.length, 1, 'no duplicate id is stored');

  // A hand-edited lab with a duplicate id must not double-produce vs one worker.
  const duped: CampaignState = {
    ...first.state,
    drugLabs: first.state.drugLabs!.map((l) =>
      l.id === labId ? { ...l, assignedSlaveIds: ['slave_vice_1', 'slave_vice_1'] } : l
    ),
  };
  const dupedStep = stepVice({ ...duped, cycle: 2 });
  const cleanStep = stepVice({ ...first.state, cycle: 2 });
  assert.equal(
    dupedStep.viceState!.substances.soma.stock,
    cleanStep.viceState!.substances.soma.stock,
    'a duplicated worker id scales production as a single worker, not two'
  );
}],
  ["the player's own habit can be taken, relieved, treated and refused when broke", () => {
  let campaign = withHousehold(createInitialCampaign(PROFILE));
  campaign = {
    ...campaign,
    viceState: { ...campaign.viceState!, dealers: 0, comfortDistrict: false },
  };
  const startStock = campaign.viceState!.substances.soma.stock;
  const taken = consumeSubstance(campaign, 'soma', 'player');
  assert.equal(taken.ok, true, taken.message);
  assert.equal(taken.state.viceState!.substances.soma.stock, startStock - 1);
  assert.equal(taken.state.ethicalScore, campaign.ethicalScore - 2);
  assert.equal(taken.state.viceState!.playerAddiction, 8);
  assert.equal(taken.state.viceState!.playerWithdrawal, 0);
  assert.match(taken.message, /You take the Soma/);

  const treated = treatDrugAddiction(taken.state, 'player');
  assert.equal(treated.ok, true, treated.message);
  assert.equal(treated.state.dinarii, taken.state.dinarii - 150);
  assert.equal(treated.state.viceState!.playerAddiction, 0);
  assert.equal(treated.state.viceState!.playerWithdrawal, 0);

  const broke = treatDrugAddiction({ ...taken.state, dinarii: 0 }, 'player');
  assert.equal(broke.ok, false);
  assert.equal(broke.state.dinarii, 0);
  assert.equal(broke.state.viceState!.playerAddiction, 8);
  assert.match(broke.message, /150 DA/);
}],
  ["a sovereign without supply withdraws and drains the Aether Grid; supply or a clean slate costs nothing", () => {
  let campaign = withHousehold(createInitialCampaign(PROFILE));
  campaign = {
    ...campaign,
    energyStockpile: 100,
    viceState: {
      ...campaign.viceState!,
      dealers: 0,
      comfortDistrict: false,
      playerAddiction: 0,
      playerWithdrawal: 0,
    },
  };
  const taken = consumeSubstance(campaign, 'soma', 'player').state;
  assert.equal(taken.viceState!.playerAddiction, 8);
  assert.equal(taken.energyStockpile, 100 + PLAYER_DOSE_HIGH_ENERGY.soma, 'the first dose of the cycle pays the high');

  const cycle1 = stepVice({ ...taken, cycle: taken.cycle + 1 });
  assert.equal(cycle1.viceState!.playerAddiction, 8, 'the habit itself does not grow without a dose');
  assert.equal(cycle1.viceState!.playerWithdrawal, 3, 'one unsupplied cycle raises withdrawal by 3');
  assert.equal(cycle1.energyStockpile, taken.energyStockpile - 1, 'withdrawal costs the grid at least 1 energy');

  const cycle2 = stepVice({ ...cycle1, cycle: cycle1.cycle + 1 });
  assert.equal(cycle2.viceState!.playerWithdrawal, 6);
  assert.equal(cycle2.energyStockpile, cycle1.energyStockpile - 1);

  const relieved = consumeSubstance(cycle1, 'soma', 'player');
  assert.equal(relieved.ok, true, relieved.message);
  assert.equal(relieved.state.viceState!.playerWithdrawal, 0, 'a dose eases the withdrawal');
  assert.equal(relieved.state.viceState!.playerAddiction, 16);

  const supplied = stepVice({
    ...taken,
    cycle: taken.cycle + 1,
    viceState: { ...taken.viceState!, dealers: 2 },
  });
  assert.equal(supplied.viceState!.playerWithdrawal, 0, 'with dealers, the craving does not worsen');
  assert.equal(supplied.energyStockpile, taken.energyStockpile, 'a supplied cycle does not charge the grid');

  const clean = stepVice({ ...campaign, cycle: campaign.cycle + 1 });
  assert.equal(clean.viceState!.playerAddiction, 0);
  assert.equal(clean.viceState!.playerWithdrawal, 0);
  assert.equal(clean.energyStockpile, 100);
}],
  ['withdrawal energy cost scales with habit and a corrupt player habit is repaired', () => {
  assert.equal(playerWithdrawalEnergyCost(100, 0), 0, 'no withdrawal, no cost');
  assert.equal(playerWithdrawalEnergyCost(100, 3), 5, 'one energy per 20 habit');
  assert.equal(playerWithdrawalEnergyCost(8, 3), 1, 'a single unsupplied cycle is still felt');
  assert.equal(playerWithdrawalEnergyCost(0, 30), 0, 'habit zero never charges the grid');

  let campaign = withHousehold(createInitialCampaign(PROFILE));
  campaign = {
    ...campaign,
    energyStockpile: 10,
    viceState: {
      ...campaign.viceState!,
      dealers: 0,
      comfortDistrict: false,
      playerAddiction: 100,
      playerWithdrawal: 0,
    },
  };
  for (let i = 0; i < 20; i += 1) {
    campaign = stepVice({ ...campaign, cycle: campaign.cycle + 1 });
  }
  assert.equal(campaign.viceState!.playerWithdrawal, 60, 'twenty unsupplied cycles add 60 withdrawal');
  assert.equal(campaign.viceState!.playerAddiction, 100);
  assert.equal(campaign.energyStockpile, 0, 'the grid floors at zero');
  for (let i = 0; i < 20; i += 1) {
    campaign = stepVice({ ...campaign, cycle: campaign.cycle + 1 });
  }
  assert.equal(campaign.viceState!.playerWithdrawal, 100, 'withdrawal caps at 100 over a long drift');
  assert.equal(campaign.viceState!.playerAddiction, 100);
  assert.ok(Number.isFinite(campaign.energyStockpile));

  const corrupt = {
    ...campaign,
    energyStockpile: Number.NaN,
    viceState: {
      ...campaign.viceState!,
      playerAddiction: Number.NaN,
      playerWithdrawal: Number.NaN,
      dealers: 0,
    },
  };
  const repaired = stepVice({ ...corrupt, cycle: corrupt.cycle + 1 });
  assert.equal(repaired.viceState!.playerAddiction, 0);
  assert.equal(repaired.viceState!.playerWithdrawal, 0);
  assert.ok(Number.isFinite(repaired.energyStockpile));
  const normalized = normalizeCampaign(corrupt);
  assert.equal(normalized.viceState!.playerAddiction, 0);
  assert.equal(normalized.viceState!.playerWithdrawal, 0);
}],
  ['Wave 88 — the shared dependence helper starts undefined at 0, caps at 100 and preserves siblings', () => {
  assert.equal(CHEMIST_DOSE_DEPENDENCE, 12);
  assert.equal(doseDependence(undefined, CHEMIST_DOSE_DEPENDENCE), CHEMIST_DOSE_DEPENDENCE);
  assert.equal(doseDependence(Number.NaN, 10), 10, 'a corrupt dependence starts at 0');
  assert.equal(doseDependence(95, CHEMIST_DOSE_DEPENDENCE), 100, 'dependence caps at 100');
  assert.equal(doseDependence(100, CHEMIST_DOSE_DEPENDENCE), 100, 'a maximum habit is not reduced');

  const before = { id: 's1', withdrawal: 44, drugAddiction: undefined as number | undefined };
  const after = addDrugDependence(before);
  assert.equal(after.drugAddiction, CHEMIST_DOSE_DEPENDENCE);
  assert.equal(after.withdrawal, 44, 'withdrawal is left alone');
  assert.equal(after.id, 's1');
  assert.equal(before.drugAddiction, undefined, 'the helper returns a new object and never mutates its subject');
  assert.equal(addDrugDependence(after, 14).drugAddiction, 26, 'doses accumulate in the shared ledger');
}],
  ['W2-CHEM-TARGET-87: dosing picks the selected slave; an unknown id fails instead of dosing slaves[0]', () => {
  let campaign = withHousehold(createInitialCampaign(PROFILE));
  campaign = {
    ...campaign,
    slaves: [
      ...campaign.slaves,
      {
        id: 'slave_vice_2', name: 'Sera', gender: 'female', origin: 'Market Auction',
        capturedCycle: 1, stats: { might: 4, agility: 4, intellect: 4, charisma: 4, cunning: 4, resilience: 4 },
        working: false, health: 80, workRate: 40, rations: 'full',
      },
    ],
  };
  const topUp = buySubstance(campaign, 'soma', 3);
  assert.equal(topUp.ok, true, topUp.message);
  campaign = topUp.state;

  // A valid id doses exactly the picked slave, not the first row of the roster.
  const targeted = consumeSubstance(campaign, 'soma', 'slave', 'slave_vice_2');
  assert.equal(targeted.ok, true, targeted.message);
  assert.equal(
    targeted.state.slaves.find((s) => s.id === 'slave_vice_2')!.drugAddiction,
    14,
    'the selected slave is the one dosed'
  );
  assert.equal(
    targeted.state.slaves.find((s) => s.id === 'slave_vice_1')!.drugAddiction ?? 0,
    0,
    'slaves[0] is not dosed in their place'
  );
  assert.equal(targeted.state.viceState!.substances.soma.stock, campaign.viceState!.substances.soma.stock - 1);

  // An unknown id fails cleanly: no dose is spent and nobody is dosed.
  const unknown = consumeSubstance(campaign, 'soma', 'slave', 'slave_ghost');
  assert.equal(unknown.ok, false, 'an unknown slave id is refused');
  assert.match(unknown.message, /Slave not found/);
  assert.equal(
    unknown.state.slaves.find((s) => s.id === 'slave_vice_1')!.drugAddiction ?? 0,
    0,
    'an unknown id does not fall back to slaves[0]'
  );
  assert.equal(
    unknown.state.viceState!.substances.soma.stock,
    campaign.viceState!.substances.soma.stock,
    'no dose is spent when the target id is unknown'
  );

  // Dropping the target id entirely no longer falls back to slaves[0] either.
  const untargeted = consumeSubstance(campaign, 'soma', 'slave');
  assert.equal(untargeted.ok, false, 'a slave dose without a picked id is refused');
  assert.equal(
    untargeted.state.slaves[0].drugAddiction ?? 0,
    0,
    'no slave is dosed when no id is given'
  );
}],
  ['W2-CHEM-TARGET-87: an unknown heir id fails like an unknown slave id', () => {
  const heir = (id: string, name: string): DynastyHeir => ({
    id, name, gender: 'male',
    stats: { might: 5, agility: 5, intellect: 6, charisma: 4, cunning: 5, resilience: 5 },
    generation: 2, bornCycle: 1, ageCycles: 4, parentSpouseName: 'Drusilla Vex', inheritedTraitIds: [],
    potentialStats: {}, doctrineFocus: 'Martial', isDesignatedHeir: id === 'heir_vice_1', tutoringLevel: 1,
    affinity: 40, politicalStance: 'Civic Reform', autonomyMood: 'Harmonious', willingToJoinMission: true,
  });
  const household = withHousehold(createInitialCampaign(PROFILE));
  const campaign: CampaignState = {
    ...household,
    dynasty: {
      ...household.dynasty,
      heirs: [heir('heir_vice_1', 'Aulus Vex'), heir('heir_vice_2', 'Caelia Vex')],
    },
  };

  const targeted = consumeSubstance(campaign, 'soma', 'heir', 'heir_vice_2');
  assert.equal(targeted.ok, true, targeted.message);
  assert.equal(
    targeted.state.dynasty.heirs.find((h) => h.id === 'heir_vice_2')!.drugAddiction,
    12,
    'the picked heir is dosed'
  );
  assert.equal(
    targeted.state.dynasty.heirs.find((h) => h.id === 'heir_vice_1')!.drugAddiction ?? 0,
    0,
    'heirs[0] is not dosed in their place'
  );

  const unknown = consumeSubstance(campaign, 'soma', 'heir', 'heir_ghost');
  assert.equal(unknown.ok, false, 'an unknown heir id is refused');
  assert.match(unknown.message, /Heir not found/);
  assert.equal(unknown.state.dynasty.heirs[0].drugAddiction ?? 0, 0, 'heirs[0] is not dosed in their place');
  assert.equal(
    unknown.state.viceState!.substances.soma.stock,
    campaign.viceState!.substances.soma.stock,
    'no dose is spent when the heir id is unknown'
  );
}],
  ["W2-PK-02: the sovereign's dose pays a real Aether high once per cycle; a second dose in the same cycle does not stack it", () => {
  const base = withHousehold(createInitialCampaign(PROFILE));
  const campaign: CampaignState = {
    ...base,
    cycle: 4,
    energyStockpile: 100,
    viceState: {
      ...base.viceState!,
      substances: {
        soma: { ...base.viceState!.substances.soma, stock: 5 },
        nectar: { ...base.viceState!.substances.nectar, stock: 5 },
        dust: { ...base.viceState!.substances.dust, stock: 5 },
      },
      dealers: 0,
      comfortDistrict: false,
      playerAddiction: 0,
      playerWithdrawal: 0,
      lastStepCycle: 4,
    },
  };

  const first = consumeSubstance(campaign, 'soma', 'player');
  assert.equal(first.ok, true, first.message);
  assert.ok(PLAYER_DOSE_HIGH_ENERGY.soma > 0, 'the high is a positive constant');
  assert.equal(first.state.energyStockpile, 100 + PLAYER_DOSE_HIGH_ENERGY.soma, 'the high is a real energy gain');
  assert.equal(first.state.viceState!.playerAddiction, 8, 'the habit is still charged');
  assert.equal(first.state.viceState!.playerWithdrawal, 0);
  assert.equal(first.state.viceState!.lastPlayerDoseCycle, 4);
  assert.match(first.message, /Aether/);

  const second = consumeSubstance(first.state, 'soma', 'player');
  assert.equal(second.ok, true, second.message);
  assert.equal(second.state.energyStockpile, first.state.energyStockpile, 'the second dose in the same cycle pays no high');
  assert.equal(second.state.viceState!.playerAddiction, 16, 'but the habit still deepens');

  // The stronger compounds pay a larger (still bounded) high.
  for (const id of ['soma', 'nectar', 'dust'] as SubstanceId[]) {
    const dosed = consumeSubstance(campaign, id, 'player');
    assert.equal(dosed.ok, true, dosed.message);
    assert.equal(dosed.state.energyStockpile, 100 + PLAYER_DOSE_HIGH_ENERGY[id], `${id} pays its own high`);
  }
  assert.ok(PLAYER_DOSE_HIGH_ENERGY.dust > PLAYER_DOSE_HIGH_ENERGY.nectar, 'dust is the strongest high');
  assert.ok(PLAYER_DOSE_HIGH_ENERGY.nectar > PLAYER_DOSE_HIGH_ENERGY.soma, 'soma is the mildest high');
}],
  ['W2-PK-02: the high is bounded by the Aether Grid capacity', () => {
  const base = withHousehold(createInitialCampaign(PROFILE));
  const at = (energyStockpile: number, researchedTechs: string[] = []) =>
    consumeSubstance(
      {
        ...base,
        cycle: 4,
        energyStockpile,
        researchedTechs,
        viceState: {
          ...base.viceState!,
          substances: { ...base.viceState!.substances, dust: { ...base.viceState!.substances.dust, stock: 5 } },
          dealers: 0,
          comfortDistrict: false,
          playerAddiction: 0,
          playerWithdrawal: 0,
        },
      },
      'dust',
      'player'
    );

  const partial = at(298);
  assert.equal(partial.ok, true, partial.message);
  assert.equal(partial.state.energyStockpile, 300, 'the gain stops at the 300 Aether capacity (only 2 of 14 paid)');

  const full = at(300);
  assert.equal(full.ok, true, full.message);
  assert.equal(full.state.energyStockpile, 300, 'a full grid gains nothing and keeps its charge');
  assert.equal(full.state.viceState!.playerAddiction, 8, 'the dose still costs its habit at the cap');
  assert.doesNotMatch(full.message, /Aether/);

  const extended = at(498, ['void_capacitor']);
  assert.equal(extended.state.energyStockpile, 500, 'void_capacitor raises the bound to 500 (only 2 of 14 paid)');
}],
  ['W2-PK-02: the high lasts one cycle — the next unsupplied cycle is the existing withdrawal crash', () => {
  const base = withHousehold(createInitialCampaign(PROFILE));
  const campaign: CampaignState = {
    ...base,
    cycle: 4,
    energyStockpile: 100,
    viceState: { ...base.viceState!, dealers: 0, comfortDistrict: false, playerAddiction: 0, playerWithdrawal: 0 },
  };
  const dosed = consumeSubstance(campaign, 'soma', 'player');
  assert.equal(dosed.ok, true, dosed.message);
  assert.equal(dosed.state.energyStockpile, 100 + PLAYER_DOSE_HIGH_ENERGY.soma);

  const crash = stepVice({ ...dosed.state, cycle: 5 });
  assert.equal(crash.viceState!.playerWithdrawal, 3, 'the crash: withdrawal returns the next cycle');
  assert.equal(crash.viceState!.playerAddiction, 8);
  assert.equal(
    crash.energyStockpile,
    dosed.state.energyStockpile - playerWithdrawalEnergyCost(8, 3),
    'the existing withdrawal drain claws the grid back'
  );
  assert.ok(crash.energyStockpile < dosed.state.energyStockpile, 'the high is not a permanent gain');
  assert.equal(playerWithdrawalEnergyCost(8, 3), 1, 'the crash gives back 1 of the 4 Aether soma paid');

  // A later cycle's first dose pays the high again — the bound is per cycle.
  const redosed = consumeSubstance(crash, 'soma', 'player');
  assert.equal(redosed.ok, true, redosed.message);
  assert.equal(redosed.state.energyStockpile, crash.energyStockpile + PLAYER_DOSE_HIGH_ENERGY.soma, 'a new cycle opens a new high');
  assert.equal(redosed.state.viceState!.playerWithdrawal, 0, 'the dose eases the withdrawal as before');
}],
  ['W2-PK-02: a corrupt or missing Aether stockpile neither crashes the dose nor leaks NaN', () => {
  const base = withHousehold(createInitialCampaign(PROFILE));
  const corrupt: CampaignState = {
    ...base,
    cycle: 2,
    energyStockpile: Number.NaN,
    viceState: {
      ...base.viceState!,
      dealers: 0,
      comfortDistrict: false,
      playerAddiction: Number.NaN,
      playerWithdrawal: Number.NaN,
    },
  };
  const dosed = consumeSubstance(corrupt, 'soma', 'player');
  assert.equal(dosed.ok, true, dosed.message);
  assert.ok(Number.isFinite(dosed.state.energyStockpile), 'a NaN stockpile is repaired, not propagated');
  assert.equal(dosed.state.energyStockpile, PLAYER_DOSE_HIGH_ENERGY.soma, 'a corrupt grid reads as empty, then the high lands');
  assert.equal(dosed.state.viceState!.playerAddiction, 8, 'a NaN habit reads as zero before the dose adds 8');
}],
  ['W2-CHEM-EMPTY-CUP-98: a Domus dose voids a kept Empty Cup this cycle — the vow is undone, the high still lands', () => {
    const start = withHousehold(createInitialCampaign(PROFILE));
    const clean: CampaignState = {
      ...start,
      cycle: 6,
      auctoritas: 20,
      ethicalScore: 10,
      asceticVow: { streak: 0, total: 0, lastCycle: -1 },
    };
    const kept = keepObservance(clean, EMPTY_CUP_OBSERVANCE_ID);
    assert.equal(kept.ok, true, kept.message);
    assert.equal(kept.state.auctoritas, 25);
    assert.equal(asceticStreak(kept.state), 1);

    const dosed = consumeSubstance(kept.state, 'soma', 'player');
    assert.equal(dosed.ok, true, dosed.message);
    assert.match(dosed.message, /You take the Soma/, 'the dose message is unchanged, the vow sentence appended');
    assert.match(dosed.message, /Vow of the Empty Cup/);
    assert.match(dosed.message, /void/);
    assert.equal(dosed.state.auctoritas, 20, 'the Empty Cup +5 is undone');
    assert.equal(asceticStreak(dosed.state), 0, 'the streak step is undone');
    assert.equal(asceticVowOf(dosed.state).total, 0);
    assert.equal(asceticVowOf(dosed.state).emptyCupKeep, undefined);
    assert.equal(emptyCupBrokenThisCycle(dosed.state), false);
    assert.equal(dosed.state.ethicalScore, 8, 'the free cup carried no ethics to claw back; the dose\'s own -2 stays');
    assert.equal(dosed.state.viceState!.lastPlayerDoseCycle, 6, 'the dose still stamps this cycle');
    assert.equal(dosed.state.viceState!.playerAddiction, 8, 'the high still lands: the dose is real');
    assert.equal(dosed.state.viceState!.substances.soma.stock, kept.state.viceState!.substances.soma.stock - 1);
  }],
  ['W2-CHEM-EMPTY-CUP-98: only the Empty Cup is voided by a Domus dose — alms keeps its Auctoritas and streak', () => {
    const start = withHousehold(createInitialCampaign(PROFILE));
    const clean: CampaignState = {
      ...start,
      cycle: 6,
      auctoritas: 20,
      ethicalScore: 10,
      asceticVow: { streak: 0, total: 0, lastCycle: -1 },
    };
    const alms = keepObservance(clean, 'vow-of-alms');
    assert.equal(alms.ok, true, alms.message);
    assert.equal(alms.state.auctoritas, 28);
    const dosed = consumeSubstance(alms.state, 'soma', 'player');
    assert.equal(dosed.ok, true, dosed.message);
    assert.equal(dosed.state.auctoritas, 28, 'a coin vow is not voided by a dose');
    assert.equal(asceticStreak(dosed.state), 1);
    assert.equal(asceticVowOf(dosed.state).coinVows, 1);
    assert.doesNotMatch(dosed.message, /Vow of the Empty Cup/);
    assert.equal(emptyCupBrokenThisCycle(dosed.state), false);
  }],
  ['a zero-argument buildDrugLab call still builds a Soma lab', () => {
    const household = withHousehold(createInitialCampaign(PROFILE));
    const built = buildDrugLab(household);
    assert.equal(built.ok, true, built.message);
    const lab = built.state.drugLabs![0];
    assert.equal(lab.produces, 'soma');
    assert.match(lab.name, /Soma/, 'the lab name names its substance');
    assert.equal(built.state.dinarii, household.dinarii - 600);
    assert.equal(built.state.resources.promethium, household.resources.promethium - 3);
    assert.equal(built.state.resources.aetherCores, household.resources.aetherCores - 2);
  }],
  ['a lab can be built for nectar or dust and produces that substance', () => {
    for (const substance of ['nectar', 'dust'] as const) {
      const household = withHousehold(createInitialCampaign(PROFILE));
      const built = buildDrugLab(household, substance);
      assert.equal(built.ok, true, `${substance}: ${built.message}`);
      const lab = built.state.drugLabs![0];
      assert.equal(lab.produces, substance);
      assert.match(lab.name, new RegExp(substance, 'i'), 'the lab name names its substance');

      const assigned = assignLabWorker(built.state, lab.id, 'slave', 'slave_vice_1');
      assert.equal(assigned.ok, true, `${substance}: ${assigned.message}`);
      const before = assigned.state.viceState!.substances;
      const stepped = stepVice({ ...assigned.state, cycle: assigned.state.cycle + 1 });
      const after = stepped.viceState!.substances;
      assert.ok(after[substance].stock > before[substance].stock, `${substance} stock rises`);
      const other = substance === 'nectar' ? 'dust' : 'nectar';
      assert.equal(after[other].stock, before[other].stock, `${other} stock is untouched`);
    }
  }],
  ['multiple labs each refine their own substance and carry its name', () => {
    const household = withHousehold(createInitialCampaign(PROFILE));
    const twoWorkers: CampaignState = {
      ...household,
      slaves: [
        ...household.slaves,
        { ...household.slaves[0], id: 'slave_vice_2', name: 'Caeso' },
      ],
    };
    const nectarLab = buildDrugLab(twoWorkers, 'nectar');
    assert.equal(nectarLab.ok, true, nectarLab.message);
    const dustLab = buildDrugLab(nectarLab.state, 'dust');
    assert.equal(dustLab.ok, true, dustLab.message);
    assert.equal(dustLab.state.drugLabs!.length, 2);
    const [labA, labB] = dustLab.state.drugLabs!;
    assert.equal(labA.produces, 'nectar');
    assert.equal(labB.produces, 'dust');
    assert.notEqual(labA.name, labB.name, 'each lab has a distinct name');

    let campaign = assignLabWorker(dustLab.state, labA.id, 'slave', 'slave_vice_1').state;
    campaign = assignLabWorker(campaign, labB.id, 'slave', 'slave_vice_2').state;
    const before = campaign.viceState!.substances;
    const stepped = stepVice({ ...campaign, cycle: campaign.cycle + 1 });
    const after = stepped.viceState!.substances;
    assert.ok(after.nectar.stock > before.nectar.stock, 'the nectar lab makes nectar');
    assert.ok(after.dust.stock > before.dust.stock, 'the dust lab makes dust');
    assert.equal(after.soma.stock, before.soma.stock, 'neither lab makes soma');
  }],
  ['building a lab for an unknown substance is refused without charging', () => {
    const household = withHousehold(createInitialCampaign(PROFILE));
    const refused = buildDrugLab(household, 'meth' as unknown as SubstanceId);
    assert.equal(refused.ok, false);
    assert.match(refused.message, /Unknown substance/);
    assert.equal(refused.state, household, 'the campaign is returned untouched');
    assert.equal(refused.state.dinarii, household.dinarii);
    assert.equal(refused.state.resources.promethium, household.resources.promethium);
    assert.equal(refused.state.resources.aetherCores, household.resources.aetherCores);
    assert.equal(refused.state.drugLabs?.length ?? 0, 0);
  }],
];





























test('viceEngine.test.ts — 33 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'viceEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
