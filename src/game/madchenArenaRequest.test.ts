// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { madchenBloodlust, recordMadchenArenaVictory } from './madchenOperations';
import { madchenBeastmasteryUnlocked } from './madchenTraining';
import { madchenBloodRiteRecord, recordMadchenBloodRiteBout } from './madchenBloodRites';
import {
  MADCHEN_OPPONENT_BLOODLUST_COST,
  MADCHEN_OPPONENT_CLASSES,
  MADCHEN_STOCK_PET_NAMES,
  clearMadchenArenaRequest,
  isMadchenOpponentClass,
  madchenArenaRequestBoutSetup,
  madchenArenaRequestPending,
  madchenArenaRequestsForHeir,
  madchenOpponentClassUnlock,
  madchenOpponentClassUnlocked,
  madchenOpponentClassUnlocks,
  madchenOpponentPool,
  normalizeMadchenArenaRequests,
  requestMadchenOpponent,
} from './madchenArenaRequest';
import { ARENA_NON_CHAMPION_NAMES, ARENA_RIVAL_CHAMPIONS } from './arenaFoes';
import type { BeastCompanion, CampaignState, DynastyHeir, MadchenOpponentClass } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const ID = 'heir_blade';

function heir(overrides: Partial<DynastyHeir> = {}): DynastyHeir {
  return {
    id: ID,
    name: 'Sexta Vex',
    gender: 'female',
    stats: { might: 6, agility: 6, intellect: 5, charisma: 5, cunning: 4, resilience: 5 },
    generation: 2,
    bornCycle: 0,
    ageCycles: 4,
    parentSpouseName: 'Livia Vex',
    inheritedTraitIds: [],
    potentialStats: {},
    doctrineFocus: 'Martial',
    isDesignatedHeir: false,
    tutoringLevel: 0,
    affinity: 40,
    politicalStance: 'Civic Reform',
    autonomyMood: 'Harmonious',
    willingToJoinMission: true,
    psyche: 100,
    madchen: { enrolled: true, trainingCycles: 4, graduated: false, disciplines: { gladius: 4, silence: 0, venom: 0, beastmastery: 0 } },
    combatXp: 0,
    combatLevel: 1,
    ...overrides,
  };
}

function fresh(overrides: Partial<CampaignState> = {}): CampaignState {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    dinarii: 1000,
    dynasty: { ...base.dynasty, heirs: [heir()] },
    unterkind: [],
    arenaRecord: { tournamentsHeld: 0, tournamentsWon: 0, spectacleHigh: 0, crowdFervor: 10 },
    ...overrides,
  };
}

type MadchenPatch = Partial<NonNullable<DynastyHeir['madchen']>>;

/** Replace the fixture heir's `madchen` block with a patched copy. */
function withHeir(campaign: CampaignState, patch: MadchenPatch): CampaignState {
  return {
    ...campaign,
    dynasty: {
      ...campaign.dynasty,
      heirs: campaign.dynasty.heirs.map((h) =>
        h.id === ID ? { ...h, madchen: { ...h.madchen!, ...patch } } : h,
      ),
    },
  };
}

/** A graduated legend at tier 2 (15 successful ops) or tier 3 (30 successful ops). */
function legendCampaign(tier: 2 | 3): CampaignState {
  const count = tier === 3 ? 30 : 15;
  const operations = Array.from({ length: count }, (_, i) => ({
    id: `op_${i}`,
    kind: 'sabotage' as const,
    targetId: 'target',
    targetName: 'Target',
    cycle: 1,
    success: true,
  }));
  return withHeir(fresh({ pets: [] }), {
    graduated: true,
    firstBloodCycle: 2,
    bloodRites: { completed: 4, fatalities: 3, humiliations: 3 },
    operations,
  });
}

function petCompanion(id: string, name: string, origin: 'Pet' | 'Wild Beast', tamed: boolean): BeastCompanion {
  return {
    id,
    name,
    species: 'Hound',
    origin,
    summary: '',
    costDinarii: 10,
    tamed,
    loyalty: 60,
    stats: { maxHp: 20, attack: 5, armor: 2, moveRange: 3 },
    abilityId: 'bite',
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the five opponent tiers open exactly at their thresholds (bloodlust 30 / 50 / 75, Beastmastery, legend 2 / 3)', () => {
    const doors = (state: CampaignState) =>
      MADCHEN_OPPONENT_CLASSES.map((cls) => madchenOpponentClassUnlocked(state, ID, cls));
    assert.deepEqual(MADCHEN_OPPONENT_CLASSES, ['captives', 'beasts', 'pets', 'named_rivals', 'anything']);

    // No bloodlust, no discipline, not graduated: only the captives are open.
    assert.deepEqual(doors(withHeir(fresh(), { bloodlust: 0 })), [true, false, false, false, false]);
    assert.equal(madchenOpponentClassUnlocked(withHeir(fresh(), { bloodlust: 29 }), ID, 'beasts'), false);
    assert.equal(madchenOpponentClassUnlocked(withHeir(fresh(), { bloodlust: 30 }), ID, 'beasts'), true);
    assert.deepEqual(doors(withHeir(fresh(), { bloodlust: 30 })), [true, true, false, false, false]);

    // Beastmastery level 1 opens the pens at bloodlust 0.
    const beastmaster = withHeir(fresh(), {
      bloodlust: 0,
      disciplines: { gladius: 0, silence: 0, venom: 0, beastmastery: 1 },
    });
    assert.equal(madchenBeastmasteryUnlocked(beastmaster.dynasty.heirs[0]), true);
    assert.equal(madchenBloodlust(beastmaster.dynasty.heirs[0]), 0);
    assert.deepEqual(doors(beastmaster), [true, true, false, false, false]);

    assert.equal(madchenOpponentClassUnlocked(withHeir(fresh(), { bloodlust: 49 }), ID, 'pets'), false);
    assert.equal(madchenOpponentClassUnlocked(withHeir(fresh(), { bloodlust: 50 }), ID, 'pets'), true);
    assert.deepEqual(doors(withHeir(fresh(), { bloodlust: 50 })), [true, true, true, false, false]);

    assert.equal(madchenOpponentClassUnlocked(withHeir(fresh(), { bloodlust: 74 }), ID, 'named_rivals'), false);
    assert.equal(madchenOpponentClassUnlocked(withHeir(fresh(), { bloodlust: 75 }), ID, 'named_rivals'), true);
    assert.deepEqual(doors(withHeir(fresh(), { bloodlust: 75 })), [true, true, true, true, false]);

    // Legend tier 2 opens named rivals, but only tier 3 opens "anything".
    const tier2 = legendCampaign(2);
    assert.deepEqual(doors(withHeir(tier2, { bloodlust: 0 })), [true, false, false, true, false]);
    const tier3 = legendCampaign(3);
    assert.deepEqual(doors(withHeir(tier3, { bloodlust: 0 })), [true, false, false, true, true]);

    // The lock hint names the actual door; the view carries label, cost and pool.
    const lockedBeasts = madchenOpponentClassUnlock(withHeir(fresh(), { bloodlust: 0 }), ID, 'beasts');
    assert.equal(lockedBeasts.unlocked, false);
    assert.match(lockedBeasts.reason, /bloodlust of 30 or Beastmastery level 1/);
    assert.equal(lockedBeasts.bloodlustCost, 10);
    assert.equal(lockedBeasts.pool.length, 4);
    assert.match(madchenOpponentClassUnlock(withHeir(fresh(), { bloodlust: 0 }), ID, 'anything').reason, /legend rank Legend/);
    const views = madchenOpponentClassUnlocks(tier3, ID);
    assert.deepEqual(views.map((v) => v.id), ['captives', 'beasts', 'pets', 'named_rivals', 'anything']);
    assert.deepEqual(views.map((v) => v.unlocked), [true, false, false, true, true], 'legend 3 opens rivals and anything, not bloodlust doors');
    assert.ok(views.every((v) => v.reason.length > 0));
    assert.ok(madchenOpponentClassUnlocks(withHeir(tier3, { bloodlust: 50 }), ID).every((v) => v.unlocked));
  }],

  ['locked, unknown, non-enrolled and unknown-heir requests are refused without touching the campaign', () => {
    const locked = withHeir(fresh(), { bloodlust: 29 });
    const refused = requestMadchenOpponent(locked, ID, 'beasts');
    assert.equal(refused.ok, false);
    assert.equal(refused.state, locked, 'a refusal returns the same campaign object');
    assert.match(refused.reason ?? '', /bloodlust of 30/);
    assert.equal(refused.bloodlustBefore, 29);
    assert.equal(refused.bloodlustSpent, 0);
    assert.equal(refused.bloodlustAfter, 29);
    assert.equal(refused.opponent, undefined);
    assert.equal(madchenArenaRequestPending(locked, ID), null, 'no latch is written on a refusal');

    const untouched = fresh();
    const unknownClass = requestMadchenOpponent(untouched, ID, 'dragons' as never);
    assert.equal(unknownClass.ok, false);
    assert.equal(unknownClass.state, untouched);
    assert.match(unknownClass.reason ?? '', /Unknown opponent class/);
    assert.equal(isMadchenOpponentClass('dragons'), false);
    assert.equal(isMadchenOpponentClass('beasts'), true);
    assert.deepEqual(madchenOpponentPool(fresh(), ID, 'dragons' as never), []);

    const unenrolled = fresh({
      dynasty: { ...fresh().dynasty, heirs: [heir({ madchen: { enrolled: false, trainingCycles: 0, graduated: false } })] },
    });
    const noEnrol = requestMadchenOpponent(unenrolled, ID, 'captives');
    assert.equal(noEnrol.ok, false);
    assert.equal(noEnrol.state, unenrolled);
    assert.equal(noEnrol.reason, 'Enrol a daughter in the Atlantis Mädchen first.');
    assert.deepEqual(madchenOpponentPool(unenrolled, ID, 'captives'), []);
    assert.equal(madchenOpponentClassUnlocked(unenrolled, ID, 'captives'), false);

    const nobody = requestMadchenOpponent(fresh(), 'heir_ghost', 'captives');
    assert.equal(nobody.ok, false);
    assert.equal(nobody.bloodlustBefore, 0);
    assert.equal(madchenArenaRequestPending(fresh(), 'heir_ghost'), null);
    assert.equal(madchenOpponentClassUnlock(fresh(), 'heir_ghost', 'captives').unlocked, false);
  }],

  ['captives before First Blood resolve the Ludi male Unterkind and stage an unterkind_practice victim', () => {
    const female = { id: 'u_f', name: 'Branded Girl', ageCycles: 5, brand: 'Unterkind' as const, gender: 'female' as const };
    const male = { id: 'u_m', name: 'Branded Boy', ageCycles: 5, brand: 'Unterkind' as const, gender: 'male' as const };
    const base = fresh({ unterkind: [female, male] });
    const pool = madchenOpponentPool(base, ID, 'captives');
    assert.equal(pool.length, 1);
    assert.equal(pool[0].pool, 'unterkind');
    assert.equal(pool[0].firstBlood, true);
    assert.equal(pool[0].category, 'unterkind_practice');
    assert.equal(pool[0].id, male.id);
    assert.equal(pool[0].name, male.name);
    assert.equal(pool[0].fromRoster, true);

    const result = requestMadchenOpponent(base, ID, 'captives');
    assert.equal(result.ok, true);
    assert.equal(result.firstBlood, true);
    assert.equal(result.class, 'captives');
    assert.equal(result.bloodlustBefore, 0);
    assert.equal(result.bloodlustSpent, 0);
    assert.equal(result.bloodlustAfter, 0);
    assert.deepEqual(result.opponent, pool[0]);
    assert.match(result.message, /Branded Boy/);
    assert.equal(result.state.markusBriefing, result.message);

    const pending = madchenArenaRequestPending(result.state, ID);
    assert.equal(pending?.class, 'captives');
    assert.equal(pending?.opponentPool, 'unterkind');
    assert.equal(pending?.opponentId, male.id);
    assert.equal(pending?.opponentName, male.name);
    assert.equal(pending?.category, 'unterkind_practice');
    assert.equal(pending?.firstBlood, true);
    assert.equal(pending?.gloryClass, undefined);
    assert.equal(pending?.cycle, result.state.cycle);
    assert.equal(result.state.dynasty.heirs[0].madchen?.arenaRequests?.requests, 1);
    assert.equal(result.state.dynasty.heirs[0].madchen?.arenaRequests?.lastClass, 'captives');

    const setup = madchenArenaRequestBoutSetup(result.state, ID);
    assert.ok(setup);
    assert.equal(setup.class, 'captives');
    assert.equal(setup.category, 'unterkind_practice');
    assert.equal(setup.usesUnterkindVictim, true);
    assert.deepEqual(setup.fighter, { kind: 'madchen', id: ID, name: 'Sexta Vex', heirId: ID });
    assert.deepEqual(setup.victim, { kind: 'unterkind', id: male.id, name: male.name, gender: 'male' });
    assert.deepEqual(setup.opponent, { id: male.id, name: male.name, pool: 'unterkind', firstBlood: true });

    // No boy in the orphanage: the arena supplies the male fallback, never the girl.
    const fallback = requestMadchenOpponent(fresh({ unterkind: [female] }), ID, 'captives');
    assert.equal(fallback.ok, true);
    assert.equal(fallback.opponent?.id, 'arena_unterkind_orphan');
    assert.equal(fallback.opponent?.name, 'Unterkind Orphan');
    assert.equal(fallback.opponent?.fromRoster, undefined);
    assert.equal(fallback.firstBlood, true);
    assert.equal(madchenArenaRequestBoutSetup(fallback.state, ID)?.victim?.gender, 'male');

    assert.equal(madchenArenaRequestBoutSetup(fresh(), ID), null, 'no request, no bout');

    // Stage that card, win it: the victory seals First Blood, the latch is consumed and the captives pool flips.
    const won = recordMadchenArenaVictory(result.state, ID);
    assert.equal(won.dynasty.heirs[0].madchen?.firstBloodCycle !== undefined, true);
    const settled = recordMadchenBloodRiteBout(won, ID, 'slay', 'first-blood-request-bout');
    assert.equal(madchenBloodRiteRecord(settled.dynasty.heirs[0]).completed, 1);
    assert.equal(madchenArenaRequestPending(settled, ID), null);
    assert.equal(settled.arenaRecord?.crowdFervor, 10, 'the Unterkind slay adds no beast/pet glory');
    assert.deepEqual(
      madchenOpponentPool(settled, ID, 'captives').map((o) => o.name),
      ['Rival Captive', 'Mädchen Cadet'],
      'the requested captives pool opens exactly at First Blood',
    );
  }],

  ['after First Blood the captives rotate Rival Captive then Mädchen Cadet and each request spends its cost', () => {
    const sealed = withHeir(fresh(), {
      bloodlust: 10,
      firstBloodCycle: 2,
      bloodRites: { completed: 1, fatalities: 0, humiliations: 0 },
    });
    const pool = madchenOpponentPool(sealed, ID, 'captives');
    assert.deepEqual(pool.map((o) => o.name), ['Rival Captive', 'Mädchen Cadet']);
    assert.deepEqual(pool.map((o) => o.category), ['captivi_arena', 'captivi_arena']);
    assert.deepEqual(pool.map((o) => o.pool), ['captive', 'captive']);
    assert.ok(pool.every((o) => o.gloryClass === undefined && o.firstBlood === undefined));

    const first = requestMadchenOpponent(sealed, ID, 'captives');
    assert.equal(first.ok, true);
    assert.equal(first.firstBlood, false);
    assert.equal(first.opponent?.name, 'Rival Captive');
    assert.equal(first.bloodlustBefore, 10);
    assert.equal(first.bloodlustSpent, MADCHEN_OPPONENT_BLOODLUST_COST.captives);
    assert.equal(first.bloodlustAfter, 5);
    assert.equal(first.state.dynasty.heirs[0].madchen?.bloodlust, 5);
    assert.equal(first.state.dynasty.heirs[0].madchen?.arenaRequests?.requests, 1);
    assert.equal(madchenArenaRequestPending(first.state, ID)?.opponentName, 'Rival Captive');
    const firstSetup = madchenArenaRequestBoutSetup(first.state, ID);
    assert.equal(firstSetup?.usesUnterkindVictim, false);
    assert.equal(firstSetup?.victim, undefined);
    assert.equal(firstSetup?.category, 'captivi_arena');

    const second = requestMadchenOpponent(first.state, ID, 'captives');
    assert.equal(second.ok, true);
    assert.equal(second.opponent?.name, 'Mädchen Cadet');
    assert.equal(second.opponent?.category, 'captivi_arena');
    assert.equal(second.bloodlustBefore, 5);
    assert.equal(second.bloodlustSpent, 5);
    assert.equal(second.bloodlustAfter, 0);
    assert.equal(second.state.dynasty.heirs[0].madchen?.arenaRequests?.requests, 2);
    assert.deepEqual(madchenArenaRequestBoutSetup(second.state, ID)?.opponent, {
      id: second.opponent?.id ?? '',
      name: 'Mädchen Cadet',
      pool: 'captive',
      firstBlood: false,
    });
  }],

  ['each class spends its own bloodlust cost and a short purse simply drains to zero', () => {
    const rich = withHeir(legendCampaign(3), { bloodlust: 100 });
    const expected: Array<[MadchenOpponentClass, number]> = [
      ['captives', 5],
      ['beasts', 10],
      ['pets', 15],
      ['named_rivals', 20],
      ['anything', 25],
    ];
    for (const [cls, cost] of expected) {
      assert.equal(MADCHEN_OPPONENT_BLOODLUST_COST[cls], cost);
      const r = requestMadchenOpponent(rich, ID, cls);
      assert.equal(r.ok, true, `${cls} is unlocked at legend rank 3`);
      assert.equal(r.bloodlustBefore, 100);
      assert.equal(r.bloodlustSpent, cost);
      assert.equal(r.bloodlustAfter, 100 - cost);
      assert.equal(r.state.dynasty.heirs[0].madchen?.bloodlust, 100 - cost);
      assert.equal(r.pending?.class, cls);
      assert.match(r.message, new RegExp(`−${cost}`));
    }
    const broke = withHeir(fresh(), { bloodlust: 2 });
    const drain = requestMadchenOpponent(broke, ID, 'captives');
    assert.equal(drain.ok, true);
    assert.equal(drain.bloodlustBefore, 2);
    assert.equal(drain.bloodlustSpent, 2);
    assert.equal(drain.bloodlustAfter, 0);
    assert.equal(drain.state.dynasty.heirs[0].madchen?.bloodlust, 0);
    // A bloodlust above the cap reads as 100 and is written back normalized.
    const over = requestMadchenOpponent(withHeir(fresh(), { bloodlust: 130 }), ID, 'captives');
    assert.equal(over.bloodlustBefore, 100);
    assert.equal(over.bloodlustAfter, 95);
  }],

  ['a beast or pet slay adds crowd favour and still counts a fatality; spare, humiliate and named rivals do not', () => {
    let state = withHeir(fresh(), {
      bloodlust: 40,
      firstBloodCycle: 2,
      bloodRites: { completed: 1, fatalities: 0, humiliations: 0 },
    });
    state = { ...state, arenaRecord: { tournamentsHeld: 1, tournamentsWon: 1, spectacleHigh: 3, crowdFervor: 10 } };

    // Beasts: the pending request names a glory class; a slay adds +2 crowd favour.
    const beastReq = requestMadchenOpponent(state, ID, 'beasts');
    assert.equal(beastReq.ok, true);
    assert.equal(beastReq.opponent?.name, 'Starved Arena Wolf');
    assert.equal(beastReq.opponent?.gloryClass, 'beasts');
    assert.equal(beastReq.bloodlustAfter, 30);
    assert.equal(madchenArenaRequestPending(beastReq.state, ID)?.gloryClass, 'beasts');
    const settledBeast = recordMadchenBloodRiteBout(beastReq.state, ID, 'slay', 'bout-beast-1');
    assert.equal(settledBeast.arenaRecord?.crowdFervor, 12);
    assert.equal(settledBeast.arenaRecord?.tournamentsHeld, 1, 'other arena record fields survive');
    assert.equal(settledBeast.arenaRecord?.spectacleHigh, 3);
    assert.equal(madchenBloodRiteRecord(settledBeast.dynasty.heirs[0]).fatalities, 1);
    assert.equal(settledBeast.dynasty.heirs[0].madchen?.bloodRites?.fatalities, 1);
    assert.equal(madchenArenaRequestPending(settledBeast, ID), null, 'settlement consumes the pending request');
    assert.equal(settledBeast.dynasty.heirs[0].madchen?.arenaRequests?.requests, 1, 'the request count survives');
    assert.equal(settledBeast.dynasty.heirs[0].madchen?.arenaRequests?.lastClass, 'beasts');
    // Replaying the same bout id cannot add glory twice.
    assert.equal(recordMadchenBloodRiteBout(settledBeast, ID, 'slay', 'bout-beast-1'), settledBeast);
    assert.equal(settledBeast.arenaRecord?.crowdFervor, 12);

    // Humiliation on the next beast request: tally counts, no glory, no fatality.
    const beastReq2 = requestMadchenOpponent(settledBeast, ID, 'beasts');
    assert.equal(beastReq2.opponent?.name, 'Ravenous Dire Wolf');
    const humiliated = recordMadchenBloodRiteBout(beastReq2.state, ID, 'humiliate', 'bout-beast-2');
    assert.equal(humiliated.arenaRecord?.crowdFervor, 12);
    assert.equal(madchenBloodRiteRecord(humiliated.dynasty.heirs[0]).humiliations, 1);
    assert.equal(madchenBloodRiteRecord(humiliated.dynasty.heirs[0]).fatalities, 1);

    // An explicit class argument also feeds glory with no latch involved (here a pet slay).
    const petSlay = recordMadchenBloodRiteBout(humiliated, ID, 'slay', 'bout-pet', 'pets');
    assert.equal(petSlay.arenaRecord?.crowdFervor, 14);
    assert.equal(madchenBloodRiteRecord(petSlay.dynasty.heirs[0]).fatalities, 2);

    // Spare is bloodshed without the theatre: no tally and no glory.
    const spare = recordMadchenBloodRiteBout(petSlay, ID, 'spare', 'bout-spare', 'beasts');
    assert.equal(spare.arenaRecord?.crowdFervor, 14);
    assert.equal(madchenBloodRiteRecord(spare.dynasty.heirs[0]).fatalities, 2);
    // Crowd favour caps at 100.
    const hot = { ...spare, arenaRecord: { ...spare.arenaRecord!, crowdFervor: 99 } };
    assert.equal(recordMadchenBloodRiteBout(hot, ID, 'slay', 'bout-hot', 'beasts').arenaRecord?.crowdFervor, 100);

    // Named rivals: a slay counts the fatality but never adds crowd favour.
    const rivals = withHeir(spare, { bloodlust: 80 });
    const rivalReq = requestMadchenOpponent(rivals, ID, 'named_rivals');
    assert.equal(rivalReq.ok, true);
    assert.equal(rivalReq.opponent?.pool, 'named_rival');
    assert.equal(rivalReq.opponent?.gloryClass, undefined);
    assert.equal(madchenArenaRequestPending(rivalReq.state, ID)?.gloryClass, undefined);
    const rivalSlay = recordMadchenBloodRiteBout(rivalReq.state, ID, 'slay', 'bout-rival');
    assert.equal(rivalSlay.arenaRecord?.crowdFervor, 14);
    assert.equal(madchenBloodRiteRecord(rivalSlay.dynasty.heirs[0]).fatalities, 3);
  }],

  ['pets come from the tamed household roll, else stock; anything includes the Chimeric Arena Horror and every other pool', () => {
    const household = fresh({
      pets: [
        petCompanion('pet_b', 'Temple Cat', 'Pet', true),
        petCompanion('pet_wild', 'Tamed Wolf', 'Wild Beast', true),
        petCompanion('pet_a', 'Brutus (Molossian War Hound)', 'Pet', true),
        petCompanion('pet_untamed', 'Young Eagle', 'Pet', false),
      ],
    });
    const petPool = madchenOpponentPool(withHeir(household, { bloodlust: 50 }), ID, 'pets');
    assert.deepEqual(petPool.map((o) => o.id), ['pet:pet_a', 'pet:pet_b']);
    assert.deepEqual(petPool.map((o) => o.name), ['Brutus (Molossian War Hound)', 'Temple Cat']);
    assert.ok(petPool.every((o) => o.pool === 'pet' && o.gloryClass === 'pets' && o.category === 'beast_venatio' && o.fromRoster === true));

    const petReq = requestMadchenOpponent(withHeir(household, { bloodlust: 50 }), ID, 'pets');
    assert.equal(petReq.ok, true);
    assert.equal(petReq.opponent?.id, 'pet:pet_a');
    assert.equal(petReq.opponent?.gloryClass, 'pets');
    assert.equal(madchenArenaRequestPending(petReq.state, ID)?.gloryClass, 'pets');
    assert.equal(petReq.bloodlustAfter, 35);

    const stock = madchenOpponentPool(withHeir(fresh({ pets: [] }), { bloodlust: 50 }), ID, 'pets');
    assert.equal(stock.length, 3);
    assert.deepEqual(stock.map((o) => o.name), [...MADCHEN_STOCK_PET_NAMES]);
    assert.ok(stock.every((o) => o.fromRoster === undefined && o.gloryClass === 'pets' && o.category === 'beast_venatio'));

    // Beast names are real arenaFoes stock cards; all four are in the pool.
    const beastPool = madchenOpponentPool(withHeir(fresh(), { bloodlust: 30 }), ID, 'beasts');
    assert.equal(beastPool.length, 4);
    assert.deepEqual(beastPool.map((o) => o.category), ['beast_venatio', 'beast_venatio', 'poultry_spectacle', 'poultry_spectacle']);
    assert.ok(beastPool.every((o) => o.gloryClass === 'beasts' && o.pool === 'beast'));
    assert.ok(beastPool.every((o) => ARENA_NON_CHAMPION_NAMES.includes(o.name)));

    const rivalPool = madchenOpponentPool(withHeir(fresh(), { bloodlust: 75 }), ID, 'named_rivals');
    assert.deepEqual(rivalPool.map((o) => o.name), ARENA_RIVAL_CHAMPIONS.map((c) => c.name));
    assert.deepEqual(rivalPool.map((o) => o.id), ARENA_RIVAL_CHAMPIONS.map((c) => c.key));
    assert.ok(rivalPool.every((o) => o.pool === 'named_rival' && o.category === 'captivi_arena' && o.gloryClass === undefined));

    const anything = madchenOpponentPool(legendCampaign(3), ID, 'anything');
    const names = anything.map((o) => o.name);
    const chimeric = anything.find((o) => o.name === 'Chimeric Arena Horror');
    assert.equal(chimeric?.pool, 'chimeric_horror');
    assert.equal(chimeric?.category, 'monstrum_match');
    assert.equal(chimeric?.gloryClass, undefined);
    for (const champion of ARENA_RIVAL_CHAMPIONS) assert.ok(names.includes(champion.name), `${champion.name} stays in the anything pool`);
    for (const name of ARENA_NON_CHAMPION_NAMES) assert.ok(names.includes(name), `${name} stays in the anything pool`);
    for (const name of MADCHEN_STOCK_PET_NAMES) assert.ok(names.includes(name), `${name} stays in the anything pool`);
    assert.equal(new Set(names).size, names.length, 'no duplicate opponents in the anything pool');
    assert.equal(anything.length, 2 + 4 + 3 + 5 + 1);
  }],

  ['the persisted request record normalizes, replaces on re-request and clears without losing its count', () => {
    assert.deepEqual(normalizeMadchenArenaRequests(undefined), { requests: 0 });
    assert.deepEqual(normalizeMadchenArenaRequests('garbage'), { requests: 0 });
    assert.deepEqual(normalizeMadchenArenaRequests({ pending: 'garbage', requests: -3, lastClass: 'dragons' }), { requests: 0 });
    const good = normalizeMadchenArenaRequests({
      requests: 2,
      lastClass: 'beasts',
      pending: {
        class: 'beasts',
        opponentId: 'foe:starved-arena-wolf',
        opponentName: 'Starved Arena Wolf',
        opponentPool: 'beast',
        category: 'beast_venatio',
        firstBlood: false,
        gloryClass: 'beasts',
        cycle: 4,
      },
    });
    assert.deepEqual(good, {
      requests: 2,
      lastClass: 'beasts',
      pending: {
        class: 'beasts',
        opponentId: 'foe:starved-arena-wolf',
        opponentName: 'Starved Arena Wolf',
        opponentPool: 'beast',
        category: 'beast_venatio',
        firstBlood: false,
        gloryClass: 'beasts',
        cycle: 4,
      },
    });
    // A legacy heir without the field reads as no request.
    const legacy = fresh();
    assert.deepEqual(madchenArenaRequestsForHeir(legacy.dynasty.heirs[0]), { requests: 0 });
    assert.equal(madchenArenaRequestPending(legacy, ID), null);

    // Re-requesting replaces the single latch and advances the rotation.
    const base = withHeir(legendCampaign(3), { bloodlust: 100 });
    const first = requestMadchenOpponent(base, ID, 'beasts');
    const second = requestMadchenOpponent(first.state, ID, 'beasts');
    assert.equal(second.ok, true);
    assert.equal(second.opponent?.name, 'Ravenous Dire Wolf');
    assert.equal(second.state.dynasty.heirs[0].madchen?.arenaRequests?.requests, 2);
    assert.equal(madchenArenaRequestPending(second.state, ID)?.opponentName, 'Ravenous Dire Wolf');

    const cleared = clearMadchenArenaRequest(second.state, ID);
    assert.equal(madchenArenaRequestPending(cleared, ID), null);
    assert.equal(cleared.dynasty.heirs[0].madchen?.arenaRequests?.requests, 2, 'clear keeps the rotation count');
    assert.equal(cleared.dynasty.heirs[0].madchen?.arenaRequests?.lastClass, 'beasts');
    assert.equal(clearMadchenArenaRequest(cleared, ID), cleared, 'no pending request: nothing to clear');
    const ghostBase = fresh();
    assert.equal(clearMadchenArenaRequest(ghostBase, 'heir_ghost'), ghostBase);
    assert.equal(madchenArenaRequestBoutSetup(cleared, ID), null);

    // The cleared pool continues from the request count rather than resetting.
    const third = requestMadchenOpponent(cleared, ID, 'beasts');
    assert.equal(third.ok, true);
    assert.equal(third.opponent?.name, 'Starved Cockerel');
    assert.equal(third.state.dynasty.heirs[0].madchen?.arenaRequests?.requests, 3);
  }],
];

test('madchenArenaRequest.test.ts — 8 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'madchenArenaRequest.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
