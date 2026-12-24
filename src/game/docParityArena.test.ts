// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Arena guide-domain parity checks: every non-pure registry row owned by
 * `docs/arena-breeding-gambling.md` or `docs/arena-callings.md` (Wave 92 split of
 * `docParityRegistry.test.ts`, W2-PROGRAMMER-91-01). Each row still asserts the
 * guide wording and the engine value. The 43 value-free source-pin checks for
 * all guides live in one table in `docParityWorld.test.ts`.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { DOC_PARITY_REGISTRY } from './docParityRegistry';
import { SPECTACLE_PAYOUT_FLOOR, WAGER_LIMITS } from './arenaWager';
import { ARENA_BOUT_LEDGER_CAP, ARENA_TITLES, arenaTitle, nextArenaMilestone } from './arenaCareer';
import { BOUT_PURSES, BOUT_TITLES } from './combatEngine';
import { CROWD_DEMAND_KINDS, createCrowdDemand, crowdDemandPayout, evaluateCrowdDemand } from './crowdDemand';
import { DOCTRINAL_OFFICES } from './polityEngine';
import { SLAVE_MARKET_RESALE_CAP, slaveValue } from './slaveEconomyEngine';
import { CHAMPION_BOOST, brandChallengerChampion, challengeStakeEffect } from './championCourt';
import { ARENA_GEAR_WEAPON_KIND, arenaGearSummaryForCombat, arenaWeaponForUnit, isLudusFighterKey, normalizeArenaWeaponLoadouts, unequipArenaWeapon } from './arenaGear';
import { ARENA_WOUNDS, ARENA_WOUND_CHANCE, ARENA_WOUND_DEFEAT_CHANCE, ARENA_WOUND_MAX_ACTIVE, ARENA_WOUND_TREAT_COST, applyArenaWounds, getArenaWound, normalizeArenaWounds, planArenaWounds, tickArenaWounds, treatArenaWounds } from './arenaWounds';
import { ARENA_EPITHETS, ARENA_EPITHET_BOONS, ARENA_EPITHET_CROWD_WINS, ARENA_EPITHET_STREAK, ARENA_EPITHET_VETERAN_BOUTS, ARENA_LEGEND_BOARD_SIZE, arenaEpithetsForFighter, arenaBoonSummaryForCombat, arenaEpithetBoonForFighter, arenaEpithetBoonForKey, arenaEpithetBoonLabel, arenaLegendBoard, arenaTitleForFighter, arenaTitleForUnit, normalizeArenaCareers, recordArenaCareers, getArenaEpithetBoon } from './arenaHonour';
import { createCrowd, deriveCrowd } from './crowdMoodEngine';
import { gradeBout } from './spectacleGrade';
import { getFighterCombatStats, getFighterXpProgress } from './fighterProgression';
import { ARENA_TRAINING_LIMIT, ARENA_TRAINING_PER_CYCLE, ARENA_TRAINING_XP, arenaTrainingCost, arenaTrainingKey, arenaTrainingOptions, normalizeArenaTraining, trainArenaFighter } from './arenaTraining';
import { ARENA_FALLEN_FERVOR_CAP, ARENA_FALLEN_LIMIT, arenaFallenFervor, arenaFallenKeySet, normalizeArenaFallen, pruneFallenFighterState, recordArenaFallen } from './arenaFallen';
import { arenaLedger, arenaLedgerEntry } from './arenaLedger';
import { ARENA_NON_CHAMPION_NAMES, ARENA_RIVAL_CHAMPIONS, ARENA_RIVAL_LIMIT, ARENA_RIVAL_TITLES, arenaRivalBoard, arenaRivalBoonForName, arenaRivalCanonicalName, arenaRivalKeyForName, arenaRivalTitleForName, getArenaRivalBoon, isArenaRivalChampionName, isArenaRivalChampionUnit, normalizeArenaRivals, recordArenaRivals } from './arenaFoes';
import { ARENA_DIPLOMACY_DELTAS, ARENA_DIPLOMACY_TRIUMPH_SPECTACLE, ARENA_DIPLOMACY_WIN_SPECTACLE, ARENA_ENVOY_COUNT, arenaDiplomacyShifts, arenaEnvoys, arenaImpression } from './arenaDiplomacy';
import { ARENA_SEASON_CHAMPION_FERVOR, ARENA_SEASON_CHAMPION_PURSE, ARENA_SEASON_FORFEIT_FERVOR, ARENA_SEASON_HONOUR_CAP, ARENA_SEASON_PROGRAMME_CYCLES, ARENA_SEASON_RIVAL_COUNT, ARENA_SEASON_RUNNER_UP_FERVOR, ARENA_SEASON_RUNNER_UP_PURSE } from './arenaSeason';
import { RIVAL_COUNT, brandGladiatorRival, buildRivalRoster, rivalShowcaseLaurels } from './arenaRivals';
import { PATRON_FAILURE_FAVOR, PATRON_PAY_RANGE, PATRON_REQUEST_LIMIT, PATRON_SUCCESS_FAVOR, evaluatePatronRequest, lapsePatronRequestEffect, patronRequestEffect } from './arenaPatronage';
import { ARENA_STIPULATIONS, applyArenaStipulation, arenaStipulationStipend } from './arenaStipulations';
import { applyArenaRivalBoons, buildCombatOutcome, createCombatEncounter } from './combatEngine';
import { createInitialCampaign } from './strategyEngine';
import { normalizeCampaign } from './saveSystem';
import { beastPower } from './beastArenaEngine';
import { beastSalePrice, guildBeastSalePrice } from './beastLabEngine';
import { ARENA_CALLINGS, ARENA_CALLING_BOON_PER_TIER, ARENA_CALLING_BREEDER_STUD_BASE, ARENA_CALLING_CHEMIST_BASE, ARENA_CALLING_CHEMIST_ENERGY, ARENA_CALLING_EUGENICIST_BASE, ARENA_CALLING_EUGENICIST_PER_TIER, ARENA_CALLING_EXECUTIONER_BASE, ARENA_CALLING_EXECUTIONER_MAX_PRISONERS, ARENA_CALLING_EXECUTIONER_PER_PRISONER, ARENA_CALLING_LIBITINARIUS_BASE, ARENA_CALLING_LIBITINARIUS_MAX_REMAINS, ARENA_CALLING_LIBITINARIUS_PER_REMAIN, ARENA_CALLING_PSYCH_SHIELD_PER_TIER, ARENA_CALLING_IDS, ARENA_CALLING_PSYCH_BASE, ARENA_CALLING_PSYCH_HEAL, ARENA_CALLING_RANKS, ARENA_CALLING_SPECTACLE_PURSE, ARENA_CALLING_STANDING_MAX, ARENA_CALLING_STANDING_PER_SPECTACLE, ARENA_CALLING_STANDING_PER_TRADE, ARENA_CALLING_TRADE_BONUS_DIVISOR, applyArenaCallingBoon, arenaCallingBoon, arenaCallingBoonTier, arenaCallingOffer, arenaCallingProgressOf, arenaCallingRank, arenaCallingSpectacleSubjects, arenaCallingTradePayout, arenaCallingTradeSubjects, normalizeArenaCallings, performArenaCallingTrade, recordArenaCallingSpectacle } from './arenaCallings';
import { spectacleBuyMob } from './spectacleInterventions';
import { psychStateLabel, stateOf } from './officePractices';
import { arenaFavorPrizeMultiplier, resolveRace, startRace } from './raceEngine';
import { ARENA_SHOW_DAMAGE_SCALE, ARENA_SHOW_LIVE_BET_OPEN_CAP, ARENA_SHOW_LIVE_BET_STAKES, ARENA_SHOW_MOMENTUM_GAIN, ARENA_SHOW_PLAN_DEFAULTS, ARENA_SHOW_PLANS, ARENA_SHOW_STEP_MS, ARENA_SHOW_SURGE, ARENA_SHOW_SURGE_MESSAGE, ARENA_SHOW_TEAM_BUFF_MS, arenaShowMomentumOf, arenaShowPlanOf, setArenaShowPlan, startArenaShow } from './arenaShow';
import { ARENA_SFX_CUES, cueForArenaVisualEvent } from './arenaAudio';
import { ARENA_CAMERA_ANCHORS, BOX_SPOT_ABSENT_INTENSITY, BOX_SPOT_PRESENT_INTENSITY, BOX_SPOT_REACTION_PULSE, IMPERATOR_OBJECT_NAME, IMPERATOR_REACTION_DURATION, IMPERATOR_RIG_SCALE, PRAETORIAN_OBJECT_NAMES, PRAETORIAN_RIG_SCALE } from '../components/scene3d/arenaEnvironment';
import type { ArenaPatronRequest, ArenaRivalRecord, BoutNarrativeInput, ArenaRecord, AsylumInmate, BeastCompanion, CampaignState, CombatState, CrowdDemand, CrowdDemandKind, Prisoner, RemainsRecord, Slave, UnterkindChild } from './types';

// Guides and engine sources are read-only during a test run. Cache each file
// once so the hundreds of parity-row `source()` lookups do not re-read and
// re-decode the same markdown/TS from disk on every assertion.
const sourceCache = new Map<string, string>();
const source = (rel: string): string => {
  let text = sourceCache.get(rel);
  if (text === undefined) {
    text = readFileSync(join(process.cwd(), rel), 'utf8');
    sourceCache.set(rel, text);
  }
  return text;
};

/** A magistrate-era campaign with enough cash for a live-book ticket. */
function realTimeCampaign(): CampaignState {
  return {
    ...createInitialCampaign({
      name: 'Valerius Corvus',
      roleId: 'arbitrator',
      companionId: 'sentinel',
      sigilId: 'aquila',
    }),
    dinarii: 1000,
  };
}

/** A real `gladiator_games` card already started on the real-time clock. */
function realTimeShow(campaign: CampaignState): CombatState {
  const encounter = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign);
  return startArenaShow(encounter, campaign);
}

// ── Wave 12 fixtures: a magistrate-era campaign past the Trial of Spirit ──
const CALLING_PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

function callingCampaign(): CampaignState {
  const base = createInitialCampaign(CALLING_PROFILE);
  return {
    ...base,
    dinarii: 1000,
    vetting: { ...base.vetting, completed: true, duelWon: true },
    currentOfficeId: 'vetting_agent',
    unlockedOfficeIds: ['aspirans', 'civis', 'vetting_agent'],
  };
}

function callingSlave(id: string, overrides: Partial<Slave> = {}): Slave {
  return {
    id,
    name: `Slave ${id}`,
    gender: 'male',
    origin: 'Captive',
    capturedCycle: 1,
    stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
    working: false,
    health: 85,
    workRate: 40,
    rations: 'full',
    ...overrides,
  };
}

function callingBeast(id: string, overrides: Partial<BeastCompanion> = {}): BeastCompanion {
  return {
    id,
    name: `Beast ${id}`,
    species: 'Test Beast',
    origin: 'Wild Beast',
    summary: 'A test beast.',
    costDinarii: 100,
    tamed: true,
    loyalty: 70,
    stats: { maxHp: 60, attack: 10, armor: 2, moveRange: 3 },
    abilityId: 'beast_bite',
    ...overrides,
  };
}

function callingInmate(id: string, overrides: Partial<AsylumInmate> = {}): AsylumInmate {
  return {
    id,
    name: `Inmate ${id}`,
    originKind: 'citizen',
    originId: 'cit_1',
    psyche: 20,
    disorder: 'Test Melancholy',
    criminalRecord: 20,
    institutionalized: true,
    enslaved: false,
    tortured: false,
    committedCycle: 1,
    ...overrides,
  };
}

function callingPrisoner(id: string, overrides: Partial<Prisoner> = {}): Prisoner {
  return {
    id,
    name: `Prisoner ${id}`,
    originNationId: 'n_test',
    originNationName: 'Test Nation',
    source: 'siege',
    capturedCycle: 1,
    infoValue: 20,
    broken: false,
    ...overrides,
  };
}

function callingRemains(id: string, overrides: Partial<RemainsRecord> = {}): RemainsRecord {
  return {
    id,
    name: `Remains ${id}`,
    kind: 'slave',
    cause: 'Fell on the sand',
    cycle: 1,
    location: 'Amphitheatrum',
    ...overrides,
  };
}

function callingUnterkind(id: string, overrides: Partial<UnterkindChild> = {}): UnterkindChild {
  return {
    id,
    name: `Unterkind ${id}`,
    ageCycles: 1,
    brand: 'Unterkind',
    ...overrides,
  };
}

/** The master codex restates some owner-guide bounds; a drift must fail here too. */
const assertContractRestates = (...tokens: string[]): void => {
  const contract = source('DOCUMENTATION.md');
  for (const token of tokens) {
    assert.ok(contract.includes(token), `DOCUMENTATION.md must restate ${JSON.stringify(token)}`);
  }
};


const ENGINE_CHECKS: Record<string, (doc: string) => void> = {
  'arena-monstrum-card': () => {
    assert.equal(BOUT_PURSES.monstrum_match, 180, 'the Monstrorum purse is 180 DA');
    assert.match(BOUT_TITLES.monstrum_match, /Ludi Monstrorum/);
  },
  'arena-wager-limits-and-spectacle-floor': (doc) => {
    assert.equal(WAGER_LIMITS.min, 25, 'the purse asks at least 25 DA');
    assert.equal(WAGER_LIMITS.max, 500, 'the purse takes at most 500 DA on one bout');
    assert.equal(WAGER_LIMITS.maxShare, 0.25, 'the stake is at most a quarter of the purse');
    assert.equal(SPECTACLE_PAYOUT_FLOOR, 65, 'the spectacle market pays on a graded 65 or better');
    const engine = source('src/game/arenaWager.ts');
    assert.match(engine, /const WIN_ODDS = \{ min: 1\.4, max: 3\.5 \}/, 'win odds clamp 1.40-3.50');
    assert.match(
      engine,
      /const SPECTACLE_ODDS = \{ min: 1\.6, max: 2\.4 \}/,
      'spectacle odds clamp 1.60-2.40'
    );
    assert.ok(doc.includes('`spectacle >= 65`'), 'the arena guide states the spectacle floor');
    assert.ok(
      doc.includes('`round(stake × locked odds)`'),
      'the arena guide states the payout rounding'
    );
  },
  'arena-crowd-demand': (doc) => {
    assert.deepEqual(
      [...CROWD_DEMAND_KINDS],
      ['first_blood', 'butcher', 'showman', 'beast', 'swift_doom'],
      'the engine defines the five documented kinds in documented order'
    );
    const campaignFor = (seed: number): CampaignState =>
      ({
        cycle: seed,
        nations: [{ id: 'europa' }],
        arenaRecord: {
          tournamentsHeld: seed % 9,
          tournamentsWon: seed % 7,
          arenaFame: (seed * 13) % 101,
          crowdFervor: (seed * 7) % 101,
          streak: seed % 5,
        },
      }) as unknown as CampaignState;
    const combat = {
      units: [],
      missionType: 'gladiator_games',
      nationId: 'europa',
    } as unknown as CombatState;
    for (let seed = 0; seed < 64; seed += 1) {
      const demand = createCrowdDemand(campaignFor(seed), combat);
      assert.ok(
        demand.rewardDinarii >= 30 && demand.rewardDinarii <= 80,
        `coin band 30-80 DA at seed ${seed}`
      );
      assert.ok(
        demand.rewardFervor >= 6 && demand.rewardFervor <= 12,
        `fervor band 6-12 at seed ${seed}`
      );
      assert.ok(demand.rewardFame >= 2 && demand.rewardFame <= 4, `fame band 2-4 at seed ${seed}`);
      assert.ok(
        demand.failureBoredom >= 4 && demand.failureBoredom <= 8,
        `failure boredom band 4-8 at seed ${seed}`
      );
      assert.deepEqual(
        createCrowdDemand(campaignFor(seed), combat),
        demand,
        'the draw is deterministic for identical inputs'
      );
    }
    const demandOf = (kind: CrowdDemandKind): CrowdDemand => ({
      id: `crowd_demand_1_${kind}`,
      kind,
      label: '',
      line: '',
      rewardDinarii: 30,
      rewardFervor: 6,
      rewardFame: 2,
      failureBoredom: 4,
    });
    const state = (kind: CrowdDemandKind, extra: Record<string, unknown> = {}): CombatState =>
      ({
        crowdDemand: demandOf(kind),
        units: [],
        enemiesDefeated: 0,
        turn: 1,
        combosTriggered: 0,
        phase: 'player',
        ...extra,
      }) as unknown as CombatState;
    // The guide's table, checked at both sides of every boundary.
    assert.equal(
      evaluateCrowdDemand(state('first_blood', { enemiesDefeated: 1, turn: 3 })).met,
      true,
      'first blood on turn 3'
    );
    assert.equal(
      evaluateCrowdDemand(state('first_blood', { enemiesDefeated: 1, turn: 4 })).met,
      false,
      'first blood on turn 4 is too late'
    );
    assert.equal(evaluateCrowdDemand(state('butcher', { enemiesDefeated: 2 })).met, true, 'two bodies');
    assert.equal(
      evaluateCrowdDemand(state('butcher', { enemiesDefeated: 1 })).met,
      false,
      'one body is short of the toll'
    );
    assert.equal(
      evaluateCrowdDemand(state('showman', { combosTriggered: 1 })).met,
      true,
      'one elemental combo'
    );
    assert.equal(evaluateCrowdDemand(state('showman', {})).met, false, 'no combo, no show');
    assert.equal(
      evaluateCrowdDemand(state('beast', { units: [{ id: 'beast_unleashed_wolf' }] })).met,
      true,
      'a loosed beast satisfies the mob'
    );
    assert.equal(
      evaluateCrowdDemand(state('beast', { units: [{ id: 'pet_hound' }] })).met,
      false,
      'a tamed pet is not a loosed beast'
    );
    assert.equal(
      evaluateCrowdDemand(state('swift_doom', { phase: 'victory', turn: 5 })).met,
      true,
      'victory by turn 5'
    );
    assert.equal(
      evaluateCrowdDemand(state('swift_doom', { phase: 'victory', turn: 6 })).met,
      false,
      'victory on turn 6 is too slow'
    );
    assert.equal(
      evaluateCrowdDemand(state('swift_doom', { phase: 'defeat', turn: 5 })).met,
      false,
      'a defeat cannot be a swift doom'
    );
    assert.deepEqual(
      crowdDemandPayout(demandOf('first_blood'), true),
      { dinarii: 30, fervor: 6, fame: 2, boredom: 0 },
      'a met demand pays its coin, fervor and fame once'
    );
    assert.deepEqual(
      crowdDemandPayout(demandOf('first_blood'), false),
      { dinarii: 0, fervor: 0, fame: 0, boredom: 4 },
      'a failed demand pays no coin, only boredom'
    );
    assert.match(doc, /one demand from the mob/, 'the arena guide owns the one-demand-per-card rule');
  },
  'arena-title-ladder': (doc) => {
    assert.deepEqual(
      ARENA_TITLES.map((row) => `${row.title}|${row.minFame}|${row.minWins}|${row.minStreak ?? '-'}`),
      [
        'Sand-Rookie|0|0|-',
        "Crowd's Darling|20|3|-",
        'Champion of the Sands|40|0|3',
        'Pride of the Amphitheatre|65|0|-',
        'Legend of Atlantis|85|10|-',
      ],
      'the ladder thresholds match the arena guide table'
    );
    assert.deepEqual(
      ARENA_TITLES.map((row) => Boolean(row.requireAll)),
      [true, false, false, false, true],
      'only Sand-Rookie and Legend of Atlantis demand every threshold'
    );
    assert.equal(ARENA_BOUT_LEDGER_CAP, 6, 'the ledger keeps six bouts');
    const title = (record: Partial<ArenaRecord>): string => arenaTitle(record as ArenaRecord);
    assert.equal(title({}), 'Sand-Rookie', 'a legacy record reads as Sand-Rookie');
    assert.equal(title({ arenaFame: 20 }), "Crowd's Darling", '20 arena fame earns the darling');
    assert.equal(title({ tournamentsWon: 3 }), "Crowd's Darling", '3 wins earn the darling');
    assert.equal(title({ arenaFame: 40 }), 'Champion of the Sands', '40 arena fame earns the champion');
    assert.equal(title({ streak: 3 }), 'Champion of the Sands', 'a 3-bout streak earns the champion');
    assert.equal(title({ arenaFame: 65 }), 'Pride of the Amphitheatre', '65 arena fame earns the pride');
    assert.equal(
      title({ arenaFame: 85, tournamentsWon: 9 }),
      'Pride of the Amphitheatre',
      '85 fame alone is not the legend'
    );
    assert.equal(
      title({ arenaFame: 85, tournamentsWon: 10 }),
      'Legend of Atlantis',
      '85 arena fame and 10 wins earn the legend'
    );
    assert.equal(
      nextArenaMilestone(undefined),
      "Next: Crowd's Darling — 20 arena fame or 3 wins.",
      'the printed milestone line matches nextArenaMilestone'
    );
    const circuit = source('src/game/arenaCircuitEngine.ts');
    assert.match(circuit, /lastBouts: lastBoutsFrom\(record\)/, 'normalizeArenaRecord backfills the ledger');
    assert.match(circuit, /rows\.length >= ARENA_BOUT_LEDGER_CAP/, 'the loader caps the ledger');
    assert.match(
      source('src/game/strategyEngine.ts'),
      /\[bout, \.\.\.record\.lastBouts\]\.slice\(0, ARENA_BOUT_LEDGER_CAP\)/,
      'settlement prepends the bout, newest first'
    );
    assert.match(doc, /Arena Memory — Titles & the Bout Ledger/, 'the arena guide owns the title ladder');
  },
  'champion-court-stakes': (doc) => {
    assert.deepEqual(CHAMPION_BOOST, { hpMultiplier: 1.2, attack: 2, armor: 1 });
    assert.deepEqual(challengeStakeEffect('purse', true), { dinarii: 150, fervor: 0, dominance: 0 });
    assert.deepEqual(challengeStakeEffect('purse', false), { dinarii: -50, fervor: 0, dominance: 0 });
    assert.deepEqual(challengeStakeEffect('crowd_favour', true), { dinarii: 0, fervor: 8, dominance: 0 });
    assert.deepEqual(challengeStakeEffect('crowd_favour', false), { dinarii: 0, fervor: -6, dominance: 0 });
    assert.deepEqual(challengeStakeEffect('honour', true), { dinarii: 0, fervor: 0, dominance: 4 });
    assert.deepEqual(challengeStakeEffect('honour', false), { dinarii: 0, fervor: 0, dominance: -3 });
    assert.match(doc, /Champion's Court — living-world challenges/, 'the arena guide owns the stakes table');
    assert.match(
      readFileSync(join(process.cwd(), 'src/game/livingWorld/model.ts'), 'utf8'),
      /challengeStakeEffect\(dispatch\.payload\.stakes, won\)/,
      'settleArenaChallenge applies the stake table exactly once'
    );
  },
  'ludus-magni-programme-and-caps': () => {
    assert.equal(ARENA_SEASON_PROGRAMME_CYCLES, 3, 'the programme lasts three cycles');
    assert.equal(ARENA_SEASON_RIVAL_COUNT, 4, 'the season fields four rivals');
    assert.equal(RIVAL_COUNT, 4, 'the rival roster builder also defines four rivals');
    assert.equal(ARENA_SEASON_HONOUR_CAP, 6, 'honours are capped at six');
    assert.equal(PATRON_REQUEST_LIMIT, 4, 'the patron request constant is four');
    const season = source('src/game/arenaSeason.ts');
    assert.match(season, /const RIVAL_TITLE_CAP = 8/, 'eight titles per rival');
    assert.match(season, /const REQUEST_LEDGER_CAP = 8/, 'eight requests kept per season');
    assert.match(season, /const ACTIVE_REQUEST_CAP = 4/, 'four live requests at most');
    assert.match(season, /const qualified = playerRank <= 2/, 'the top two qualify');
    assertContractRestates('`3`-cycle programme', '`4` named rivals', '**top two**');
  },
  'ludus-magni-rival-showcases': () => {
    assert.equal(RIVAL_COUNT, 4);
    assert.equal(rivalShowcaseLaurels(true, 0), 3, 'a showcase win pays 3');
    assert.equal(rivalShowcaseLaurels(true, 79.9), 3, 'a win just under 80 pays 3');
    assert.equal(rivalShowcaseLaurels(true, 80), 4, 'a win at 80+ pays the extra laurel');
    assert.equal(rivalShowcaseLaurels(false, 60), 1, 'a loss at 60+ pays one');
    assert.equal(rivalShowcaseLaurels(false, 59.9), 0, 'a loss below 60 pays nothing');
    const rivals = source('src/game/arenaRivals.ts');
    assert.match(
      rivals,
      /'murmillo',\s*'retiarius',\s*'praetorian',\s*'barbarian_warlord'/,
      'the four style rigs are dealt in order'
    );
    assert.match(rivals, /rival_house_\$\{slot \+ 1\}/, 'the generated houses keep stable slot ids');
  },
  'ludus-magni-patron-terms': () => {
    assert.deepEqual(PATRON_PAY_RANGE, { min: 40, max: 90 });
    assert.equal(PATRON_SUCCESS_FAVOR, 4, 'success pays +4 favor');
    assert.equal(PATRON_FAILURE_FAVOR, 2, 'failure costs 2 favor');
    const patronage = source('src/game/arenaPatronage.ts');
    assert.match(
      patronage,
      /SPECTACLE_THRESHOLDS = \[60, 65, 70\]/,
      'the spectacle floors are 60/65/70'
    );
    assert.match(
      patronage,
      /CONDITIONS: readonly ArenaPatronCondition\[\] = \['victory', 'spectacle', 'crowd_demand'\]/,
      'the three victory-gated condition kinds'
    );
    const request = {
      patronKind: 'agent',
      patronId: 'agent_x',
      payDinarii: 55,
      favor: 4,
      condition: 'spectacle',
      minSpectacle: 65,
    } as ArenaPatronRequest;
    assert.equal(
      evaluatePatronRequest(request, { victory: true, spectacle: 65, crowdDemandMet: false }),
      true,
      'a spectacle win at the floor meets the request'
    );
    assert.equal(
      evaluatePatronRequest(request, { victory: true, spectacle: 64, crowdDemandMet: true }),
      false,
      'a spectacle win below the floor fails it'
    );
    assert.equal(
      evaluatePatronRequest(request, { victory: false, spectacle: 100, crowdDemandMet: true }),
      false,
      'every patron condition requires victory'
    );
    assert.deepEqual(
      patronRequestEffect(request, true),
      { player: { dinarii: 55 }, agent: { agentId: 'agent_x', loyalty: 4 } },
      'success pays the card and adds +4 agent loyalty'
    );
    assert.deepEqual(
      patronRequestEffect(request, false),
      { agent: { agentId: 'agent_x', loyalty: -2 } },
      'failure pays no coin and costs 2 loyalty'
    );
    assert.deepEqual(
      lapsePatronRequestEffect(request),
      { agent: { agentId: 'agent_x', loyalty: -2 } },
      'a lapse pays no coin and costs 2 favor'
    );
    const nationRequest = {
      ...request,
      patronKind: 'nation',
      patronId: 'europa',
    } as ArenaPatronRequest;
    assert.deepEqual(
      patronRequestEffect(nationRequest, true),
      { player: { dinarii: 55 }, relation: { aId: 'imperium', bId: 'europa', delta: 4 } },
      'a nation patron pays the same coin into the pair-relation ledger favor'
    );
    assertContractRestates(
      'patron pay `40–90 DA`',
      '`+4` favor on success',
      '`−2` on failure or lapse'
    );
  },
  'ludus-magni-stipends': () => {
    assert.deepEqual(
      ARENA_STIPULATIONS.map((entry) => [
        entry.id,
        entry.label,
        entry.effectLine,
        entry.stipendDinarii,
      ]),
      [
        ['burning_sand', 'The Burning Sand', 'Three dry lanes become oil trenches.', 25],
        ['beast_gate', 'The Beast Gate', 'A wild arena wolf joins the other side.', 35],
        ['no_quarter', 'No Quarter', 'Every enemy enters the sand with +2 attack.', 30],
      ],
      'the three stipulation rows match the engine catalog'
    );
    for (const entry of ARENA_STIPULATIONS) {
      assert.equal(
        arenaStipulationStipend(entry.id, true),
        entry.stipendDinarii,
        `${entry.id}: a victory pays the printed stipend`
      );
      assert.equal(arenaStipulationStipend(entry.id, false), 0, `${entry.id}: no pay on defeat`);
    }
    assert.equal(arenaStipulationStipend(undefined, true), 0, 'an unknown id pays nothing');
    const stipulations = source('src/game/arenaStipulations.ts');
    assert.match(stipulations, /hp: 52,[\s\S]{0,160}attack: 15,[\s\S]{0,60}armor: 2,/, 'wolf stats');
    assert.match(stipulations, /ap: 2,[\s\S]{0,30}maxAp: 2,/, 'wolf AP');
    assert.match(stipulations, /moveRange: 3,/, 'wolf move range');
    assertContractRestates('victory stipends `25`/`35`/`30 DA`');
  },
  'ludus-magni-finale-rewards': () => {
    assert.equal(ARENA_SEASON_CHAMPION_PURSE, 150, 'the champion purse is 150 DA');
    assert.equal(ARENA_SEASON_RUNNER_UP_PURSE, 60, 'the runner-up purse is 60 DA');
    assert.equal(ARENA_SEASON_CHAMPION_FERVOR, 10, 'the champion gains 10 fervor');
    assert.equal(ARENA_SEASON_RUNNER_UP_FERVOR, 2, 'the runner-up gains 2 fervor');
    assert.equal(ARENA_SEASON_FORFEIT_FERVOR, -5, 'a forfeit loses 5 fervor');
    assert.equal(ARENA_SEASON_HONOUR_CAP, 6, 'honours are capped at six');
    const season = source('src/game/arenaSeason.ts');
    assert.match(season, /const relationDelta = champion \? 3 : -3/, 'nation standing +3/-3');
    assert.match(season, /const loyaltyDelta = champion \? -2 : 2/, 'linked loyalty -2/+2');
    assert.match(season, /const RIVAL_TITLE_CAP = 8/, 'eight titles per rival');
    assert.match(
      season,
      /`Ludus Magnus, Season \$\{seasonIndex\}`/,
      'the champion title copy'
    );
    assert.match(
      season,
      /`Runner-up, Ludus Magnus Season \$\{state\.seasonIndex\}`/,
      'the runner-up title copy'
    );
    assertContractRestates(
      '`150 DA` and `+10` arena fervor to the champion',
      '`60 DA` and `+2` fervor to the runner-up',
      'forfeit `−5` fervor',
      'rival-nation standing `+3`/`−3`',
      'linked-citizen loyalty `−2`/`+2`',
      'honours capped at `6`',
      'rival titles at `8`'
    );
  },
  'arena-real-time-fixed-step': () => {
    assert.equal(ARENA_SHOW_STEP_MS, 50, 'the show steps every 50 ms');
    const engine = source('src/game/arenaShow.ts');
    assert.match(engine, /const ARENA_SHOW_MAX_ADVANCE_MS = 2000/, 'one advance caps at 2 s');
    assert.match(engine, /1 \+ Math\.floor\([^\n]*\/ 8000\)/, 'show turns are 8-second clocks');
    assertContractRestates('`50 ms` fixed step', '`2000 ms` per advance call');
  },
  'arena-real-time-show-ui-cadence': () => {
    const ui = source('src/components/CombatArena3D.tsx');
    assert.match(ui, /if \(acc < ARENA_SHOW_STEP_MS\) return;/, 'the cadence waits for one 50 ms step');
    assert.match(
      ui,
      /const dtMs = Math\.min\(2000, acc\);/,
      'the per-frame batch is capped at 2000 ms'
    );
    assert.match(
      ui,
      /onArenaShowTickRef\.current\?\.\(dtMs\);/,
      'the arena rAF loop calls App once per frame with the accumulated batch (engine substeps 50 ms)'
    );
    assert.equal(
      (ui.match(/onArenaShowTickRef\.current\?\.\(/g) ?? []).length,
      1,
      'one tick dispatch per frame, never a 4 x 50 ms loop that React can batch away'
    );
    assert.match(ui, /acc \+= elapsed \* speed/, 'the accumulator scales by the 1x/2x speed');
    assert.match(ui, /Math\.min\(250, now - last\)/, 'a long frame is clamped before accumulation');
  },
  'arena-real-time-tempo-and-history': (doc) => {
    assert.equal(ARENA_SHOW_DAMAGE_SCALE, 0.2, 'strike damage is scaled to 0.2 after mitigation');
    const engine = source('src/game/arenaShow.ts');
    assert.match(engine, /const ARENA_SHOW_DAMAGE_SCALE = 0\.2/, 'the tempo constant is 0.2');
    assert.match(
      engine,
      /Math\.round\(mitigated \* ARENA_SHOW_DAMAGE_SCALE\)/,
      'the multiplier is applied after armour mitigation'
    );
    const app = source('src/App.tsx');
    assert.match(app, /export const BOUT_EVENT_CAP = 300/, 'App keeps the newest 300 show events');
    assert.match(
      app,
      /setBoutEvents\(\(prev\) => \[\.\.\.prev, \.\.\.events\]\.slice\(-BOUT_EVENT_CAP\)\)/,
      'tick events are capped through BOUT_EVENT_CAP'
    );
    assert.ok(doc.includes('the newest **`300`** show events in `App`'));
  },
  'arena-real-time-hazards': () => {
    const engine = source('src/game/arenaShow.ts');
    assert.match(engine, /const HAZARD_TICK_MS = 900/, 'burning oil ticks every 900 ms');
    assert.match(engine, /radius: 0\.72,/, 'hazard radius 0.72');
    assert.match(engine, /nextTickAtMs: 900 \+ i \* 137,/, 'hazard phase offset');
    assert.match(engine, /damage: 5,/, 'hazard damage 5');
    const campaign = realTimeCampaign();
    const shaped = applyArenaStipulation(
      createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign),
      'burning_sand'
    );
    const hazards = startArenaShow(shaped, campaign).arenaShow?.hazards ?? [];
    assert.ok(hazards.length > 0, 'Burning Sand produces burning_oil hazards');
    hazards.forEach((hazard, index) => {
      assert.equal(hazard.kind, 'burning_oil');
      assert.equal(hazard.radius, 0.72);
      assert.equal(hazard.damage, 5);
      assert.equal(hazard.expiresAtMs, 0, 'oil lasts until the show ends');
      assert.equal(hazard.nextTickAtMs, 900 + index * 137);
    });
  },
  'arena-real-time-team-buff': () => {
    assert.equal(ARENA_SHOW_TEAM_BUFF_MS, 12000, 'the mob team buff lasts 12 s');
    const engine = source('src/game/arenaShow.ts');
    assert.match(engine, /const LAURELS_DAMAGE_BONUS = 0\.15/, 'laurels +15% damage');
    assert.match(engine, /const BUFF_MOVE_BONUS = 0\.15/, 'team buff +15% movement');
    assert.match(engine, /const CHANT_RATE_BONUS = 0\.2/, 'chant +20% attack speed');
    const campaign = realTimeCampaign();
    const show = realTimeShow(campaign);
    const elapsed = show.arenaShow?.elapsedMs ?? 0;
    const laurels = spectacleBuyMob(campaign, show, 'laurels');
    assert.equal(laurels.ok, true, laurels.message);
    assert.deepEqual(laurels.combat.arenaShow?.teamBuff, {
      kind: 'laurels',
      expiresAtMs: elapsed + ARENA_SHOW_TEAM_BUFF_MS,
    });
    const chant = spectacleBuyMob(campaign, show, 'chant');
    assert.equal(chant.ok, true, chant.message);
    assert.deepEqual(chant.combat.arenaShow?.teamBuff, {
      kind: 'chant',
      expiresAtMs: elapsed + ARENA_SHOW_TEAM_BUFF_MS,
    });
    assertContractRestates('`12 s` team buff');
  },
  'arena-real-time-live-book': () => {
    assert.deepEqual([...ARENA_SHOW_LIVE_BET_STAKES], [25, 50, 100, 250], 'live-book ticket chips');
    assert.equal(ARENA_SHOW_LIVE_BET_OPEN_CAP, 4, 'four unsettled live tickets at most');
    assert.equal(WAGER_LIMITS.min, 25, 'live tickets start at 25 DA');
    assert.equal(WAGER_LIMITS.max, 500, 'live tickets cap at 500 DA');
    assert.equal(WAGER_LIMITS.maxShare, 0.25, 'a live ticket never exceeds 25% of the treasury');
    const engine = source('src/game/arenaShow.ts');
    assert.match(engine, /const MAX_SETTLED_LIVE_BETS = 24/, 'settled live history caps at 24');
    assert.match(
      engine,
      /0\.75 \+ enemyPower \/ Math\.max\(1, housePower\), 1\.15, 4\.5/,
      'house live odds clamp 1.15-4.50'
    );
    assert.match(
      engine,
      /0\.75 \+ housePower \/ Math\.max\(1, enemyPower\), 1\.15, 4\.5/,
      'enemy live odds clamp 1.15-4.50'
    );
    assertContractRestates(
      '`25`–`500 DA`',
      '`25%` treasury cap',
      'at most `4` open',
      'odds clamped to `1.15`–`4.50`',
      '`round(amount × locked odds)`'
    );
  },
  'arena-real-time-sound': () => {
    const cues = new Set(ARENA_SFX_CUES.map((cue) => cue.id));
    for (const cue of [
      'swing_light',
      'blade_clash',
      'shield_block',
      'trident_thrust',
      'poleaxe_cleave',
      'beast_claw',
      'beast_roar',
      'combo_boom',
      'knockout_drum',
      'coin_stake',
      'coin_win',
      'war_horn',
      'victory_fanfare',
      'defeat_drone',
      'brazier_swell',
    ]) {
      assert.ok(cues.has(cue as never), `ARENA_SFX_CUES catalogues ${cue}`);
    }
    assert.ok(Array.isArray(cueForArenaVisualEvent({ kind: 'hit', unitId: 'u' })));
    assert.deepEqual(cueForArenaVisualEvent(null), [], 'a corrupt event maps safely');
  },
  'arena-fight-plan': () => {
    assert.deepEqual(
      ARENA_SHOW_PLANS.map((plan) => plan.id),
      ['balanced', 'ferocity', 'discipline', 'spectacle'],
      'the Fight Plan catalog order'
    );
    assert.deepEqual(ARENA_SHOW_PLANS.map((plan) => plan.label), [
      'Balanced',
      'Ferocity',
      'Discipline',
      'Spectacle',
    ]);
    assert.deepEqual(
      ARENA_SHOW_PLANS.map((plan) => plan.effectLine),
      [
        'No modifiers. The house fights as drilled.',
        '+22% house damage; the house takes +12% damage.',
        'The house takes −20% damage; −8% attack speed.',
        '+12% house attack speed; power strikes come one attack sooner (minimum every 2).',
      ],
      'the four effect lines match the guide'
    );
    assert.deepEqual(
      ARENA_SHOW_PLAN_DEFAULTS,
      {
        ferocityOutgoing: 1.22,
        ferocityIncoming: 1.12,
        disciplineIncoming: 0.8,
        disciplineAttackRate: 0.92,
        spectacleAttackRate: 1.12,
        spectaclePowerStrikeShift: 1,
      },
      'the exact Fight Plan multipliers and power-strike shift'
    );

    const engine = source('src/game/arenaShow.ts');
    assert.match(engine, /plan: 'balanced',/, 'startArenaShow initializes plan to balanced');
    assert.match(
      engine,
      /isHouse && plan === 'ferocity' \? ARENA_SHOW_PLAN_DEFAULTS\.ferocityOutgoing : 1/,
      'ferocity multiplies outgoing house damage by 1.22'
    );
    assert.match(
      engine,
      /if \(plan === 'ferocity'\) return ARENA_SHOW_PLAN_DEFAULTS\.ferocityIncoming;/,
      'ferocity multiplies incoming house damage by 1.12'
    );
    assert.match(
      engine,
      /if \(plan === 'discipline'\) return ARENA_SHOW_PLAN_DEFAULTS\.disciplineIncoming;/,
      'discipline multiplies incoming house damage by 0.80'
    );
    assert.match(engine, /ARENA_SHOW_PLAN_DEFAULTS\.disciplineAttackRate/, 'discipline uses the 0.92 rate');
    assert.match(engine, /ARENA_SHOW_PLAN_DEFAULTS\.spectacleAttackRate/, 'spectacle uses the 1.12 rate');
    assert.match(
      engine,
      /Math\.max\(\s*2,\s*baseEvery - ARENA_SHOW_PLAN_DEFAULTS\.spectaclePowerStrikeShift\s*\)/,
      'spectacle cuts a house power strike by 1, floor 2'
    );
    assert.match(
      engine,
      /fighter\.attackIntervalMs, 1000\)\) \* \(special \? 1\.35 : 1\)\) \/ rateMult/,
      'the house attack interval and cooldown divide by the plan rate'
    );

    const campaign = realTimeCampaign();
    const show = realTimeShow(campaign);
    assert.equal(arenaShowPlanOf(show), 'balanced', 'a fresh show starts balanced');
    const legacy = {
      ...show,
      arenaShow: { ...show.arenaShow! },
    };
    delete legacy.arenaShow.plan;
    assert.equal(arenaShowPlanOf(legacy), 'balanced', 'a legacy runtime without plan reads balanced');

    const ferocity = setArenaShowPlan(show, 'ferocity');
    assert.equal(ferocity.ok, true, ferocity.message);
    assert.equal(ferocity.combat.arenaShow?.plan, 'ferocity');
    const same = setArenaShowPlan(ferocity.combat, 'ferocity');
    assert.equal(same.ok, true, 'the same plan is a no-op');
    assert.equal(same.combat, ferocity.combat, 'the same plan returns the combat unchanged');
    const invalid = setArenaShowPlan(ferocity.combat, 'reckless' as never);
    assert.equal(invalid.ok, false, 'an unknown plan literal is refused');
    assert.equal(invalid.combat, ferocity.combat, 'a refusal leaves the combat unchanged');

    const sealedShow = {
      ...ferocity.combat,
      arenaShow: {
        ...ferocity.combat.arenaShow!,
        liveMarket: { ...ferocity.combat.arenaShow!.liveMarket, round: 1 },
      },
    };
    const sealed = setArenaShowPlan(sealedShow, 'discipline');
    assert.equal(sealed.ok, false, 'the first fall seals the plan');
    assert.match(sealed.message, /first fall has sealed the plan/i);
    assert.equal(sealed.combat, sealedShow, 'a sealed refusal leaves the combat unchanged');

    const finished = {
      ...ferocity.combat,
      arenaShow: { ...ferocity.combat.arenaShow!, finished: true },
    };
    assert.equal(setArenaShowPlan(finished, 'discipline').ok, false, 'a finished show is sealed');
    const ended = { ...ferocity.combat, phase: 'victory' as const };
    assert.equal(setArenaShowPlan(ended, 'discipline').ok, false, 'a non-player phase is sealed');
    const notArena = { ...show, arenaShow: undefined };
    assert.equal(setArenaShowPlan(notArena, 'balanced').ok, false, 'a non-arena combat has no plan to set');
    assert.equal(
      setArenaShowPlan(legacy, 'discipline').ok,
      true,
      'a legacy runtime can still pick a plan before the first fall'
    );
  },
  'arena-imperial-box': () => {
    assert.equal(IMPERATOR_REACTION_DURATION, 1.6, 'the reaction beat is 1.6 s');
    assert.equal(IMPERATOR_RIG_SCALE, 1.26, 'the Imperator scale is 1.26');
    assert.equal(PRAETORIAN_RIG_SCALE, 1.05, 'the Praetorian scale is 1.05');
    assert.equal(IMPERATOR_OBJECT_NAME, 'arena_imperator', 'the Imperator object name');
    assert.deepEqual(
      [...PRAETORIAN_OBJECT_NAMES],
      ['arena_praetorian_left', 'arena_praetorian_right'],
      'the two named Praetorian guards'
    );

    const env = source('src/components/scene3d/arenaEnvironment.ts');
    assert.match(env, /archetype: 'imperator',/, 'the Imperator uses the imperator archetype');
    assert.match(
      env,
      /archetype: 'imperator',[\s\S]*?visualTheme: 'imperial_gold',[\s\S]*?weaponKind: 'none',[\s\S]*?hasShield: false,[\s\S]*?scale: IMPERATOR_RIG_SCALE,/,
      'the Imperator is imperial gold, bare-handed, unshielded and scaled'
    );
    assert.match(
      env,
      /archetype: 'praetorian',[\s\S]*?visualTheme: 'imperial_gold',[\s\S]*?weaponKind: 'halberd',[\s\S]*?hasShield: true,[\s\S]*?scale: PRAETORIAN_RIG_SCALE,/,
      'each Praetorian is imperial gold with a halberd and shield'
    );
    assert.match(env, /const IMPERATOR_REST = \{ x: 0, y: 6\.24, z: 1\.45 \} as const;/, 'the Imperator box-local position');
    assert.match(
      env,
      /const PRAETORIAN_REST = \[\s*\{ x: -2\.6, y: 6\.24, z: 1\.32 \},\s*\{ x: 2\.6, y: 6\.24, z: 1\.32 \},\s*\] as const;/,
      'the two guards flank the Imperator at box-local x = ±2.6'
    );
    assert.match(env, /for \(let i = 0; i < 2; i \+= 1\) \{/, 'exactly two Praetorians are built');
    assert.match(env, /boxDais\.name = 'arena_imperial_dais';/, 'the court stands on the named dais');
    assert.match(env, /boxDais\.position\.set\(0, 5\.74, 1\.53\);/, 'the dais top is at the court rest height 6.24');
    assert.match(env, /boxSpot\.name = 'arena_box_spot';/, 'the existing box spotlight is named');
    assert.match(env, /boxSpot\.angle = 0\.68;/, 'the box spotlight cone widens to 0.68 rad for both guards');
    assert.match(env, /boxSpot\.castShadow = false;/, 'the box spotlight adds no shadow light');
    assert.match(env, /imperatorCtrl\.update\(dt, elapsed, reducedMotion\);/, 'the Imperator idles');
    assert.match(env, /guardCtrls\[0\]\.update\(dt, elapsed, reducedMotion\);/, 'guard 0 idles');
    assert.match(env, /guardCtrls\[1\]\.update\(dt, elapsed, reducedMotion\);/, 'guard 1 idles');
    assert.match(env, /imperatorCtrl\.dispose\(\);/, 'the Imperator animator is disposed');
    assert.match(env, /guardCtrls\[0\]\.dispose\(\);/, 'guard 0 is disposed');
    assert.match(env, /guardCtrls\[1\]\.dispose\(\);/, 'guard 1 is disposed');
  },
  'arena-imperator-reactions': () => {
    assert.match(
      source('src/components/scene3d/arenaEnvironment.ts'),
      /export type ImperatorReaction = 'approve' \| 'rage' \| 'awe';/,
      'the reaction kind union'
    );
    const env = source('src/components/scene3d/arenaEnvironment.ts');
    assert.match(
      env,
      /triggerImperatorReaction\(kind: ImperatorReaction\): void;/,
      'ArenaStadiumHandle exposes triggerImperatorReaction'
    );
    assert.match(
      env,
      /const triggerImperatorReaction = \(kind: ImperatorReaction\): void => \{\s*if \(disposed\) return;\s*if \(kind !== 'approve' && kind !== 'rage' && kind !== 'awe'\) return;/,
      'the reaction call is inert after dispose and ignores invalid kinds'
    );
    assert.match(
      env,
      /reactionKind = kind;\s*reactionTime = 0;\s*reactionPulse = 0;/,
      'the latest reaction overwrites the running beat'
    );
    assert.equal(BOX_SPOT_REACTION_PULSE, 85, 'the reaction pulse magnitude is 85');
    assert.match(
      env,
      /boxSpot\.intensity =\s*\(imperatorPresent \? BOX_SPOT_PRESENT_INTENSITY : BOX_SPOT_ABSENT_INTENSITY\) \+\s*reactionPulse \* BOX_SPOT_REACTION_PULSE;/,
      'the reaction pulses the box spotlight on top of the Wave 10 baseline'
    );
    assert.match(env, /imperatorHolo\.scale\.setScalar\(1 \+ reactionPulse \* 0\.22\);/, 'the reaction pulses the holo ring');

    const ui = source('src/components/CombatArena3D.tsx');
    assert.equal(
      (ui.match(/triggerImperatorReaction\?\.\(/g) ?? []).length,
      4,
      'exactly four optional reaction call sites (approve, rage, combo awe, surge awe)'
    );
    assert.match(
      ui,
      /if \(arenaShow\) \{\s*const fallenFaction =[\s\S]*?if \(fallenFaction === 'enemy'\) \{\s*sceneRef\.current\?\.stadium\.triggerImperatorReaction\?\.\('approve'\);/,
      'an enemy defeat triggers approve, gated to arena shows'
    );
    assert.match(
      ui,
      /else if \(fallenFaction === 'player'\) \{\s*sceneRef\.current\?\.stadium\.triggerImperatorReaction\?\.\('rage'\);/,
      'a house defeat triggers rage'
    );
    assert.match(
      ui,
      /const hasDefeatEvent = events\.some\(\(ev\) => ev\.kind === 'defeat'\);/,
      'the batch knows whether a fall is being handled'
    );
    assert.match(
      ui,
      /if \(arenaShow && !hasDefeatEvent\) \{\s*sceneRef\.current\?\.stadium\.triggerImperatorReaction\?\.\('awe'\);/,
      'a combo with no same-batch fall triggers awe'
    );
    assert.match(
      ui,
      /if \(surgeCount <= prev \|\| !arenaShowLive\) return;[\s\S]{0,500}?triggerImperatorReaction\?\.\('awe'\);/,
      'a new Crowd Surge fires a guarded Imperator awe from the surge beat'
    );
  },
  'arena-imperator-camera': () => {
    assert.deepEqual(
      ARENA_CAMERA_ANCHORS,
      {
        imperator: { position: [0, 8.6, -3.6], target: [0, 7.25, -14.0], fov: 36 },
        crowd: { position: [-11.5, 10.2, 7.0], target: [0.5, 4.8, -6.0], fov: 58 },
        inset: { width: 284, height: 152, margin: 12 },
      },
      'the Imperator, Crowd and inset anchor numbers/FOV'
    );

    const ui = source('src/components/CombatArena3D.tsx');
    assert.match(
      ui,
      /import \{ ARENA_CAMERA_ANCHORS \} from '\.\/scene3d\/arenaEnvironment';/,
      'the UI imports the shared anchors directly'
    );
    assert.match(
      ui,
      /type CameraPreset =\s*\| 'action'\s*\| 'tactical'\s*\| 'close'\s*\| 'imperator'\s*\| 'crowd'\s*\| 'overhead'\s*\| 'cinematic';/,
      'the camera preset union adds imperator and crowd'
    );
    assert.match(
      ui,
      /imperator: \{\s*fov: ARENA_CAMERA_ANCHORS\.imperator\.fov,\s*position: ARENA_CAMERA_ANCHORS\.imperator\.position,\s*target: ARENA_CAMERA_ANCHORS\.imperator\.target,\s*\},/,
      'the Imperator framing uses the shared anchor'
    );
    assert.match(
      ui,
      /crowd: \{\s*fov: ARENA_CAMERA_ANCHORS\.crowd\.fov,\s*position: ARENA_CAMERA_ANCHORS\.crowd\.position,\s*target: ARENA_CAMERA_ANCHORS\.crowd\.target,\s*\},/,
      'the Crowd framing uses the shared anchor'
    );
    assert.match(ui, /\['imperator', 'Imperator'\],/, 'the Imperator button label');
    assert.match(ui, /\['crowd', 'Crowd'\],/, 'the Crowd button label');
    assert.match(ui, /className="flex flex-wrap items-center gap-1"/, 'the camera bar flex-wraps');
    assert.match(ui, /data-testid=\{`camera-preset-\$\{id\}`\}/, 'each preset keeps its stable test id');
    assert.equal(
      (ui.match(/includeArenaPresets=\{Boolean\(arenaShow\)\}/g) ?? []).length,
      2,
      'both headers show the new presets only for an arena show'
    );
    assert.match(
      ui,
      /parsed\.preset === 'imperator' \|\|\s*parsed\.preset === 'crowd'/,
      'readArenaPrefs accepts the two new saved presets'
    );
    assert.match(
      ui,
      /if \(combat\.arenaShow\) \{\s*if \(prefs\.preset === 'tactical' \|\| prefs\.preset === 'close'\) \{\s*return \{ \.\.\.prefs, preset: 'action' \};/,
      'saved tactical/close normalizes to Action for arena shows while imperator/crowd reopen directly'
    );
    assert.match(ui, /directorFollowRef\.current = preset === 'action';/, 'Action is the only preset that re-arms the director');
    assert.match(ui, /ctx\.cameraAnimating = true;/, 'the new presets use the smooth camera move');
  },
  'arena-imperial-court': () => {
    assert.deepEqual(
      ARENA_CAMERA_ANCHORS.imperator,
      { position: [0, 8.6, -3.6], target: [0, 7.25, -14.0], fov: 36 },
      'the closer Wave 10 Imperator anchor numbers and FOV'
    );
    assert.equal(BOX_SPOT_PRESENT_INTENSITY, 165, 'the present box spotlight baseline is 165');
    assert.equal(BOX_SPOT_ABSENT_INTENSITY, 42, 'the absent box spotlight baseline is 42');
    assert.equal(BOX_SPOT_REACTION_PULSE, 85, 'the reaction pulse is 85');
    const env = source('src/components/scene3d/arenaEnvironment.ts');
    assert.match(env, /boxSpot\.angle = 0\.68;/, 'the box spotlight keeps its 0.68 rad cone');
    assert.match(env, /const lightBrazierIndices = \[0, 3\];/, 'two brazier point lights');
    assert.equal(
      (env.match(/new THREE\.SpotLight\(/g) ?? []).length,
      1,
      'one imperator box spot'
    );
    assert.equal(
      (env.match(/new THREE\.PointLight\(/g) ?? []).length,
      1,
      'one PointLight constructor inside the two-index brazier loop'
    );
    assert.match(
      env,
      /imperatorPresent \? BOX_SPOT_PRESENT_INTENSITY : BOX_SPOT_ABSENT_INTENSITY/,
      'the spotlight uses the exported present/absent baselines'
    );
  },
  'arena-mob-momentum': (doc) => {
    assert.deepEqual(
      ARENA_SHOW_MOMENTUM_GAIN,
      { houseFall: 55, houseCombo: 15, enemyFallLoss: 25 },
      'the Mob Momentum gain/loss constants'
    );
    assert.deepEqual(
      ARENA_SHOW_SURGE,
      {
        threshold: 100,
        durationMs: 8000,
        damageMultiplier: 1.15,
        attackRateMultiplier: 1.15,
        moveSpeedMultiplier: 1.1,
      },
      'the Crowd Surge threshold, duration and house multipliers'
    );
    assert.equal(
      ARENA_SHOW_SURGE_MESSAGE,
      'The mob is on its feet — CROWD SURGE! The house fights on the roar.',
      'the exact surge message'
    );
    assert.ok(doc.includes(ARENA_SHOW_SURGE_MESSAGE), 'the arena guide quotes the exact surge message');
    const engine = source('src/game/arenaShow.ts');
    assert.match(
      engine,
      /victim\.faction === 'enemy'\s*\?\s*ARENA_SHOW_MOMENTUM_GAIN\.houseFall\s*:\s*-ARENA_SHOW_MOMENTUM_GAIN\.enemyFallLoss/,
      'the shared fall path banks +55 for an enemy and -25 for the house'
    );
    assert.match(
      engine,
      /attacker && attacker\.faction === 'player'[\s\S]{0,140}?applyMomentum\(ARENA_SHOW_MOMENTUM_GAIN\.houseCombo\)/,
      'only a house attacker detonating a combo adds +15'
    );
    assert.match(
      engine,
      /while \(finiteOr\(rt\.momentum, 0\) >= ARENA_SHOW_SURGE\.threshold\) \{/,
      'every crossed threshold resolves'
    );
    assert.match(
      engine,
      /rt\.surgeUntilMs =\s*Math\.max\(Math\.max\(0, finiteOr\(rt\.surgeUntilMs, 0\)\), rt\.elapsedMs\) \+\s*ARENA_SHOW_SURGE\.durationMs;/,
      'a new surge extends an active one by 8 s'
    );
    assert.match(engine, /rt\.surgeCount = [^\n]*\+ 1;/, 'a surge increments surgeCount');
    assert.match(engine, /messages\.push\(ARENA_SHOW_SURGE_MESSAGE\);/, 'the engine pushes the exact surge message');
    assert.match(
      engine,
      /const surgeActive = isHouse && now < Math\.max\(0, finiteOr\(rt\.surgeUntilMs, 0\)\);/,
      'the surge is house-only and expires at the deadline'
    );
    assert.match(
      engine,
      /\(surgeActive \? ARENA_SHOW_SURGE\.moveSpeedMultiplier : 1\)/,
      'the surge applies its move-speed multiplier'
    );
    assert.match(
      engine,
      /\(surgeActive \? ARENA_SHOW_SURGE\.attackRateMultiplier : 1\)/,
      'the surge applies its attack-rate multiplier'
    );
    assert.match(
      engine,
      /const surgeOutgoing = surgeActive \? ARENA_SHOW_SURGE\.damageMultiplier : 1;/,
      'the surge reads its outgoing-damage multiplier when a strike is scheduled'
    );
    assert.match(
      engine,
      /surgeOutgoing \*/,
      'the outgoing-damage multiplier feeds the scheduled strike damage'
    );

    // The helper is total: fresh shows start at zero, legacy/corrupt data reads
    // zero, active surges count down, and finishing stops the clock.
    const show = realTimeShow(realTimeCampaign());
    assert.deepEqual(arenaShowMomentumOf(show), {
      momentum: 0,
      surgeActive: false,
      surgeRemainingMs: 0,
      surgeCount: 0,
    });
    const active = {
      ...show,
      arenaShow: { ...show.arenaShow!, momentum: 42, surgeUntilMs: 5000, surgeCount: 2, elapsedMs: 200 },
    } as CombatState;
    assert.deepEqual(arenaShowMomentumOf(active), {
      momentum: 42,
      surgeActive: true,
      surgeRemainingMs: 4800,
      surgeCount: 2,
    });
    const finished = { ...active, phase: 'victory' } as CombatState;
    assert.deepEqual(arenaShowMomentumOf(finished), {
      momentum: 42,
      surgeActive: false,
      surgeRemainingMs: 0,
      surgeCount: 2,
    });
    const legacy = { ...show, arenaShow: { elapsedMs: 100 } } as unknown as CombatState;
    assert.deepEqual(arenaShowMomentumOf(legacy), {
      momentum: 0,
      surgeActive: false,
      surgeRemainingMs: 0,
      surgeCount: 0,
    });
    const corrupt = {
      ...show,
      arenaShow: { momentum: Number.NaN, surgeUntilMs: Number.POSITIVE_INFINITY, surgeCount: -3 },
    } as unknown as CombatState;
    assert.deepEqual(arenaShowMomentumOf(corrupt), {
      momentum: 0,
      surgeActive: false,
      surgeRemainingMs: 0,
      surgeCount: 0,
    });
    assert.deepEqual(arenaShowMomentumOf({ ...show, arenaShow: undefined } as CombatState), {
      momentum: 0,
      surgeActive: false,
      surgeRemainingMs: 0,
      surgeCount: 0,
    });
    // Carried from the retired Wave 10 arenaDocParity paragraph test: the section
    // heading exists and the four guarded Imperator reaction call sites remain.
    assert.ok(doc.includes('### The Wave 10 Crowd Surge'), 'the Wave 10 Mob Momentum section exists');
    const arenaUi = source('src/components/CombatArena3D.tsx');
    assert.equal(
      (arenaUi.match(/triggerImperatorReaction\?\.\(/g) ?? []).length,
      4,
      'approve, rage, combo awe and surge awe are the four guarded reaction call sites'
    );
  },
  'arena-focus-mode': (doc) => {
    const ui = source('src/components/CombatArena3D.tsx');
    assert.match(ui, /const \[focusMode, setFocusMode\] = useState\(false\);/, 'the local focusMode state defaults off');
    assert.match(
      ui,
      /const arenaRootRef = useRef<HTMLDivElement \| null>\(null\);/,
      'the arena root ref exists'
    );
    assert.match(
      ui,
      /ref=\{arenaRootRef\}\s*\n\s*data-testid="combat-arena-3d"/,
      'arenaRootRef is attached to the combat-arena-3d root'
    );
    // The class is appended only to the spectacle root and only on arenaShow &&
    // focusMode; the non-spectacle (tactical) className stays untouched.
    const classAt = ui.indexOf("(arenaShow && focusMode ? ' arena-focus-mode' : '')");
    assert.ok(classAt > 0, 'the focus class is gated on arenaShow && focusMode');
    const aroundClass = ui.slice(classAt - 400, classAt + 150);
    assert.ok(aroundClass.includes('combat.spectacle'), 'the focus class is appended to the spectacle branch');
    assert.ok(aroundClass.includes("'space-y-3 select-none'"), 'the non-spectacle branch is unchanged');
    assert.equal(
      (ui.match(/\? ' arena-focus-mode' : ''/g) ?? []).length,
      1,
      'there is a single gated focus-class append'
    );

    const styleStart = ui.indexOf('{`\n        .arena-focus-mode');
    const styleEnd = ui.indexOf('`}</style>', styleStart);
    assert.ok(styleStart > 0 && styleEnd > styleStart, 'the inline scoped focus style exists');
    const styleBlock = ui.slice(styleStart, styleEnd);
    const hidden = [
      'arena-stipulation-banner',
      'arena-rival-banner',
      'arena-verdict',
      'arena-fight-plan',
      'arena-wager',
      'arena-live-book',
      'champion-court-banner',
      'crowd-demand',
      'arena-career',
      'combat-combo-banner',
      'arena-stage-bill',
      'crowd-meter',
      'barker-box',
    ];
    for (const testid of hidden) {
      assert.ok(
        styleBlock.includes(`.arena-focus-mode [data-testid='${testid}']`),
        `the scoped style hides ${testid}`
      );
    }
    assert.equal(
      (styleBlock.match(/\[data-testid='/g) ?? []).length,
      hidden.length,
      'the focus style hides exactly the thirteen listed focus-hidden testids (Wave 23 adds the stage bill, crowd meter and Barker\'s Box)'
    );
    assert.match(styleBlock, /display: none !important;/, 'hiding is display-only and important');
    for (const kept of ['arena-fighter-rail', 'arena-momentum', 'combat-arena-3d', 'canvas']) {
      assert.ok(!styleBlock.includes(kept), `focus mode keeps ${kept} visible`);
    }

    const buttonStart = ui.indexOf('data-testid="arena-focus-toggle"');
    assert.ok(buttonStart > 0, 'the Focus toggle exists');
    assert.match(
      ui,
      /\{arenaShow && \(\s*<button\s+type="button"\s+data-testid="arena-focus-toggle"\s+aria-pressed=\{focusMode\}/,
      'the toggle is a type=button with aria-pressed, rendered only when an arenaShow exists'
    );
    assert.match(
      ui,
      /onClick=\{\(\) => setFocusMode\(\(wasFocused\) => !wasFocused\)\}/,
      'the toggle flips the local focusMode state'
    );
    assert.match(ui, /\{focusMode \? 'Show Briefing' : 'Focus on the Sand'\}/, 'the off/on labels');
    assert.equal(
      (ui.match(
        /focusMode\s*\n\s*\?\s*'Show the Fight Plan, wagers and briefings'\s*\n\s*:\s*'Hide Fight Plan, wagers and briefings to watch the arena'/g
      ) ?? []).length,
      2,
      'both aria-label and title carry the off/on help copy'
    );
    const headerAt = ui.indexOf('showSpectacleHeader && (');
    const pauseAt = ui.indexOf('data-testid="spectacle-pause"');
    assert.ok(
      headerAt > 0 && buttonStart > headerAt && buttonStart < pauseAt,
      'the toggle sits in the sticky show-header action cluster beside Pause'
    );

    const effectStart = ui.indexOf('// Wave 11 — Focus on the Sand: when the briefing is folded away');
    assert.ok(effectStart > 0, 'the focus scroll effect exists');
    const effectEnd = ui.indexOf('}, [focusMode, hasArenaShow]);', effectStart);
    assert.ok(effectEnd > effectStart, 'the focus scroll effect deps are [focusMode, hasArenaShow]');
    const effect = ui.slice(effectStart, effectEnd + 36);
    assert.ok(effect.includes('if (!focusMode || !hasArenaShow) return;'), 'the effect only runs while focused on a show');
    assert.ok(effect.includes('const raf = window.requestAnimationFrame(() => {'), 'the scroll runs after layout in a rAF');
    assert.ok(effect.includes('arenaRootRef.current?.scrollTo({'), 'the root is scrolled');
    assert.ok(effect.includes('top: 0,'), 'the scroll target is the top');
    assert.ok(
      effect.includes("behavior: prefersReducedMotion() ? 'auto' : 'smooth',"),
      'reduced motion gets an instant auto jump, everyone else a smooth scroll'
    );
    assert.ok(effect.includes('return () => window.cancelAnimationFrame(raf);'), 'the rAF is cancelled in cleanup');
    assert.ok(!effect.includes('localStorage'), 'focus mode is local-only and never persisted');
    // Carried from the retired Wave 11 arenaDocParity paragraph test: the Wave 23
    // broadcast testids stay named in the focus section (the other ten were
    // already covered by the docParityRegistry `arena-focus-mode` entry).
    for (const testid of ['arena-stage-bill', 'crowd-meter', 'barker-box']) {
      assert.ok(doc.includes(`\`${testid}\``), `the focus section names the Wave 23 broadcast testid ${testid}`);
    }
    assertContractRestates('arena-focus-toggle', 'Focus on the Sand', 'SURGE_FERVOR_BOOST = 0.22');
  },
  'arena-surge-atmosphere': () => {
    const ui = source('src/components/CombatArena3D.tsx');
    assert.match(ui, /const SURGE_FERVOR_BOOST = 0\.22;/, 'the surge fervor boost constant is 0.22');
    assert.equal(
      (ui.match(/SURGE_FERVOR_BOOST/g) ?? []).length,
      2,
      'the boost is declared once and read once'
    );
    const syncAt = ui.indexOf('ctx.stadium.setCrowdFervor(');
    assert.ok(syncAt > 0, 'the existing crowd-fervor sync effect exists');
    const syncStart = ui.lastIndexOf('useEffect(() => {', syncAt);
    const depsAt = ui.indexOf('  }, [', syncAt);
    const depsEnd = ui.indexOf(']);', depsAt) + 3;
    const effect = ui.slice(syncStart, depsEnd);
    assert.ok(
      effect.includes('const surgeBoost = momentumView?.surgeActive ? SURGE_FERVOR_BOOST : 0;'),
      'the boost is applied only while momentumView.surgeActive is true'
    );
    assert.ok(
      effect.includes('ctx.baseFervor = Math.min(1, Math.max(0, fervor + surgeBoost));'),
      'the boost enters the clamped stadium display fervor'
    );
    assert.ok(
      effect.includes('ctx.stadium.setCrowdFervor('),
      'the boosted display fervor feeds the existing setCrowdFervor call'
    );
    const deps = effect.slice(effect.indexOf('  }, [', syncAt - syncStart));
    assert.ok(deps.includes('momentumView?.surgeActive,'), 'surgeActive is an effect dependency');
    for (const existing of [
      'combat.spectacle,',
      'combat.spectatorBout,',
      'combat.combosTriggered,',
      'combat.phase,',
      'combat.lastActionSeq,',
      'combat.spectator,',
      'crowd,',
    ]) {
      assert.ok(deps.includes(existing), `the existing dependency ${existing} is kept`);
    }
    // Display-only: the effect must not write the crowd/engine/save state or
    // add a render loop.
    assert.ok(!/crowd\.[A-Za-z_]+\s*=(?!=)/.test(effect), 'the surge boost never mutates the crowd meter');
    assert.ok(!/combat\.[A-Za-z_]+\s*=(?!=)/.test(effect), 'the surge boost never mutates combat state');
    assert.ok(!/arenaShow\.[A-Za-z_]+\s*=(?!=)/.test(effect), 'the surge boost never mutates the show runtime');
    assert.ok(!effect.includes('localStorage'), 'the surge boost is never persisted');
    assert.ok(!effect.includes('requestAnimationFrame'), 'no new render loop is added');
    const arenaEnv = source('src/components/scene3d/arenaEnvironment.ts');
    assert.ok(!/setSurge|surgeFervor|SURGE_FERVOR/.test(arenaEnv), 'no surge-specific stadium handle method is added');  },
  'arena-callings-standing-and-ranks': () => {
    assert.equal(ARENA_CALLING_STANDING_PER_TRADE, 8, 'a trade adds 8 standing');
    assert.equal(ARENA_CALLING_STANDING_PER_SPECTACLE, 12, 'an accepted spectacle adds 12 standing');
    assert.equal(ARENA_CALLING_STANDING_MAX, 100, 'calling standing caps at 100');
    assert.equal(ARENA_CALLING_TRADE_BONUS_DIVISOR, 200, 'standing 100 is +50% on the trade base');
    assert.equal(ARENA_CALLING_BREEDER_STUD_BASE, 20, 'the Stud Contract base is 20');
    assert.equal(ARENA_CALLING_PSYCH_BASE, 25, 'the Private Practice base is 25');
    assert.equal(ARENA_CALLING_PSYCH_HEAL, 12, 'Private Practice heals 12 psyche');
    assert.deepEqual(ARENA_CALLING_IDS, [
      'breeder',
      'slaver',
      'beastmaster',
      'psychiatrist',
      'executioner',
      'eugenicist',
      'chemist',
      'libitinarius',
    ]);
    assert.deepEqual(ARENA_CALLINGS.map((c) => c.id), [...ARENA_CALLING_IDS]);
    assert.deepEqual(
      ARENA_CALLINGS.map((c) => [c.name, c.latin, c.tradeName, c.spectacleName]),
      [
        ['Breeder', 'Vivarius', 'Stud Contract', 'Ludi Monstrorum'],
        ['Slaver', 'Manciparius', 'Auction Lot', 'The Slave Games'],
        ['Beastmaster', 'Bestiarius', 'Menagerie Sale', 'The Beast Hunt'],
        ['Psychiatrist', 'Medicus Mentis', 'Private Practice', 'Ludi Asyli'],
        ['Executioner', 'Carnifex Imperii', 'Deterrence Fee', 'Supplicium Gallinaceum'],
        ['Eugenicist', 'Magister Generis', 'Pedigree Assay', 'Ludi Monstrorum'],
        ['Chemist', 'Magister Chemiae', 'Tincture Batch', 'Ludi Captivorum'],
        ['Libitinarius', 'Undertaker of the Marble', 'Funeral Rites', 'Ludi Asyli'],
      ]
    );
    assert.deepEqual(
      ARENA_CALLING_RANKS.map((r) => [r.min, r.label]),
      [
        [0, 'Apprentice'],
        [30, 'Journeyman'],
        [60, 'Master'],
        [85, 'Grandmaster'],
      ]
    );
    assert.equal(arenaCallingRank(0).label, 'Apprentice');
    assert.equal(arenaCallingRank(0).nextAt, 30);
    assert.equal(arenaCallingRank(30).label, 'Journeyman');
    assert.equal(arenaCallingRank(60).label, 'Master');
    assert.equal(arenaCallingRank(85).label, 'Grandmaster');
    assert.equal(arenaCallingRank(100).nextAt, null);
    assert.equal(arenaCallingTradePayout(200, 0), 200);
    assert.equal(arenaCallingTradePayout(200, 100), 300);
    assert.equal(arenaCallingTradePayout(200, 50), 250);
    assert.equal(arenaCallingTradePayout(Number.NaN, Number.NaN), 0);
    assert.equal(arenaCallingProgressOf(callingCampaign(), 'breeder').standing, 0, 'no seeded standing');
    assertContractRestates(
      'arena-callings',
      'The Eight Callings of the Ludus',
      'arena-calling-trade-',
      'Five Doctrinal Office callings, three guild trades',
      'lg:col-span-12',
      'data-office'
    );
    // Carried from the retired Wave 12 arenaDocParity cross-link test.
    const arenaGuide = source('docs/arena-breeding-gambling.md');
    const sectionStart = arenaGuide.indexOf('### The Eight Callings of the Ludus (Wave 12)');
    assert.ok(sectionStart >= 0, 'the Wave 12 cross-link section exists in the arena guide');
    const nextHeading = arenaGuide.indexOf('\n## ', sectionStart + 1);
    const section = arenaGuide.slice(sectionStart, nextHeading < 0 ? undefined : nextHeading);
    for (const calling of ARENA_CALLINGS) {
      assert.ok(section.includes(calling.name), `the section names ${calling.name}`);
      assert.ok(section.includes(calling.tradeName), `the section names ${calling.tradeName}`);
      assert.ok(section.includes(calling.spectacleName), `the section names ${calling.spectacleName}`);
    }
    assert.ok(section.includes('docs/arena-callings.md'), 'the section links to the owner guide');
    for (const category of [
      'poultry_spectacle',
      'monstrum_match',
      'captivi_arena',
      'ludi_asyli',
      'slave_ludus',
      'beast_venatio',
    ]) {
      assert.ok(section.includes(category), `the section names the ${category} launch category`);
    }
    assert.ok(section.includes('round(base × (1 + standing / 200))'), 'the section restates the payout formula');
    assert.ok(section.includes('polity_arena'), 'the section restates the stage gate');
    assert.ok(section.includes('lg:col-span-12'), 'the section restates the full-width panel placement');
  },
  'arena-callings-trades-and-eligibility': () => {
    // Breeder — the best tamed generation 1+ beast; wild stock is ignored and the beast stays.
    const weak = callingBeast('bred_low', { generation: 1 });
    const best = callingBeast('bred_best', {
      generation: 2,
      stats: { maxHp: 120, attack: 20, armor: 4, moveRange: 3 },
    });
    const wild = callingBeast('wild', {
      generation: 0,
      stats: { maxHp: 200, attack: 40, armor: 10, moveRange: 4 },
    });
    const breederBase: CampaignState = { ...callingCampaign(), pets: [weak, best, wild], activePetId: best.id };
    const breederOffer = arenaCallingOffer(breederBase, 'breeder');
    assert.equal(breederOffer.trade.available, true);
    assert.equal(breederOffer.trade.assetId, best.id, 'the highest-beastPower tamed generation 1+ beast is chosen');
    assert.equal(breederOffer.trade.payout, 20 + beastPower(best));
    assert.equal(breederOffer.spectacle.available, false, 'no living tier-2+ spliced slave yet');
    const bred = performArenaCallingTrade(breederBase, 'breeder');
    assert.equal(bred.ok, true, bred.message);
    assert.deepEqual(bred.state.pets, breederBase.pets, 'the Stud Contract keeps the beast');
    assert.equal(arenaCallingProgressOf(bred.state, 'breeder').standing, ARENA_CALLING_STANDING_PER_TRADE);

    // Slaver — the lowest-valued healthy non-active slave; the strongest living slave stages the show.
    const active = callingSlave('active', { name: 'Active Livia' });
    const low = callingSlave('weak', { name: 'Weak Sabina', workRate: 30, health: 60 });
    const strong = callingSlave('strong', { name: 'Strong Corvus', workRate: 80, health: 95 });
    const slaverBase: CampaignState = {
      ...callingCampaign(),
      slaves: [active, strong, low],
      activeSlaveId: active.id,
    };
    const slaverOffer = arenaCallingOffer(slaverBase, 'slaver');
    assert.equal(slaverOffer.trade.assetId, low.id);
    assert.equal(slaverOffer.trade.payout, slaveValue(low));
    assert.equal(slaverOffer.spectacle.assetId, strong.id);
    const auctionStock = callingSlave('bought', {
      name: 'Auction Livia',
      origin: 'Market Auction',
      workRate: 100,
      health: 100,
    });
    const cappedBase: CampaignState = {
      ...callingCampaign(),
      cycle: 3,
      slaves: [auctionStock],
      arenaCallings: { slaver: { standing: 100, trades: 0, spectacles: 0 } },
    };
    assert.equal(SLAVE_MARKET_RESALE_CAP, 59);
    assert.equal(arenaCallingOffer(cappedBase, 'slaver').trade.payout, SLAVE_MARKET_RESALE_CAP);

    // Beastmaster — the cheapest non-active tamed beast; the active tamed beast stages the hunt.
    const activeBeast = callingBeast('active', { costDinarii: 500 });
    const cheap = callingBeast('cheap', { costDinarii: 20 });
    const pricey = callingBeast('pricey', {
      costDinarii: 500,
      stats: { maxHp: 150, attack: 30, armor: 6, moveRange: 3 },
    });
    const beastBase: CampaignState = {
      ...callingCampaign(),
      pets: [activeBeast, pricey, cheap],
      activePetId: activeBeast.id,
    };
    const beastOffer = arenaCallingOffer(beastBase, 'beastmaster');
    assert.equal(beastOffer.trade.assetId, cheap.id);
    assert.equal(beastOffer.trade.payout, guildBeastSalePrice(cheap, 0));
    assert.equal(beastOffer.trade.payout, beastSalePrice(cheap));
    assert.equal(beastOffer.spectacle.assetId, activeBeast.id);
    const clone = callingBeast('clone', {
      cloneOf: 'parent',
      costDinarii: 500,
      stats: { maxHp: 150, attack: 40, armor: 8, moveRange: 3 },
    });
    assert.ok(beastSalePrice(clone) <= 200, 'a vat copy never appraises above 200 DA');
    assert.equal(guildBeastSalePrice(clone, 100), 200, 'the standing bonus never lifts a clone above 200 DA');

    // Psychiatrist — the lowest-psyche non-enslaved inmate is healed, not removed; the show takes the first inmate.
    const distressed = callingInmate('distressed', { name: 'Livia of the Veil', psyche: 12 });
    const calm = callingInmate('calm', { name: 'Calm Corvus', psyche: 70 });
    const psychBase: CampaignState = { ...callingCampaign(), asylumInmates: [calm, distressed] };
    const psychOffer = arenaCallingOffer(psychBase, 'psychiatrist');
    assert.equal(psychOffer.trade.assetId, distressed.id);
    assert.equal(psychOffer.trade.payout, 25, 'Wave 79: the consulting fee is flat, whatever the psyche');
    assert.equal(psychOffer.spectacle.assetId, calm.id, 'the show uses asylumInmates[0], like launchSpectatorBout');
    const treated = performArenaCallingTrade(psychBase, 'psychiatrist');
    assert.equal(treated.ok, true, treated.message);
    assert.equal(treated.state.asylumInmates.length, 2, 'the patient stays in the asylum');
    assert.equal(treated.state.asylumInmates.find((i) => i.id === distressed.id)!.psyche, 24);
    const enslavedOnly: CampaignState = {
      ...callingCampaign(),
      asylumInmates: [callingInmate('enslaved', { psyche: 1, enslaved: true })],
    };
    assert.equal(arenaCallingOffer(enslavedOnly, 'psychiatrist').trade.available, false);
  },
  'arena-callings-cycle-gate-and-launch': () => {
    // The gate: an unvetted campaign sees every action locked by the Trial of Spirit.
    const fresh = createInitialCampaign(CALLING_PROFILE);
    for (const id of ARENA_CALLING_IDS) {
      const offer = arenaCallingOffer(fresh, id);
      assert.equal(offer.trade.available, false);
      assert.equal(offer.spectacle.available, false);
      assert.match(`${offer.trade.reason} ${offer.spectacle.reason}`, /Trial of Spirit/);
    }
    assert.equal(performArenaCallingTrade(fresh, 'breeder').ok, false);
    assert.equal(recordArenaCallingSpectacle(fresh, 'breeder').ok, false);

    // One trade per calling per cycle, +8 standing, + payout; the next cycle reopens it.
    const base: CampaignState = { ...callingCampaign(), pets: [callingBeast('bred', { generation: 1 })] };
    const tradeOffer = arenaCallingOffer(base, 'breeder');
    const traded = performArenaCallingTrade(base, 'breeder');
    assert.equal(traded.ok, true, traded.message);
    assert.equal(traded.state.dinarii, base.dinarii + tradeOffer.trade.payout!);
    const progress = arenaCallingProgressOf(traded.state, 'breeder');
    assert.equal(progress.standing, ARENA_CALLING_STANDING_PER_TRADE);
    assert.equal(progress.trades, 1);
    assert.equal(progress.lastTradeCycle, base.cycle);
    assert.equal(arenaCallingOffer(traded.state, 'breeder').trade.available, false);
    assert.match(arenaCallingOffer(traded.state, 'breeder').trade.reason, /Already traded this cycle/);
    assert.equal(performArenaCallingTrade(traded.state, 'breeder').ok, false);
    assert.equal(
      arenaCallingOffer({ ...traded.state, cycle: base.cycle + 1 }, 'breeder').trade.available,
      true
    );

    // Spectacle: the first living tier-2+ spliced slave; +12 standing and no coin; locked for the cycle.
    const spliced = callingSlave('spliced', { name: 'Livia Two-Souls', geneticTier: 2 });
    const showBase: CampaignState = {
      ...callingCampaign(),
      slaves: [
        callingSlave('weak', { health: 20 }),
        spliced,
        callingSlave('dead', { geneticTier: 3, health: 0 }),
      ],
    };
    const showOffer = arenaCallingOffer(showBase, 'breeder');
    assert.equal(showOffer.spectacle.available, true);
    assert.equal(showOffer.spectacle.assetId, spliced.id);
    const recorded = recordArenaCallingSpectacle(showBase, 'breeder');
    assert.equal(recorded.ok, true, recorded.message);
    assert.equal(recorded.state.dinarii, showBase.dinarii, 'no extra calling purse from a spectacle');
    const spec = arenaCallingProgressOf(recorded.state, 'breeder');
    assert.equal(spec.standing, ARENA_CALLING_STANDING_PER_SPECTACLE);
    assert.equal(spec.spectacles, 1);
    assert.equal(spec.lastSpectacleCycle, showBase.cycle);
    assert.equal(arenaCallingOffer(recorded.state, 'breeder').spectacle.available, false);
    assert.match(arenaCallingOffer(recorded.state, 'breeder').spectacle.reason, /Already staged this cycle/);
    assert.equal(recordArenaCallingSpectacle(recorded.state, 'breeder').ok, false);
    assert.equal(
      arenaCallingOffer({ ...recorded.state, cycle: showBase.cycle + 1 }, 'breeder').spectacle.available,
      true
    );
    assert.equal(
      arenaCallingOffer({ ...showBase, slaves: [callingSlave('weak', { health: 20 })] }, 'breeder').spectacle
        .available,
      false
    );

    // Beastmaster and Psychiatrist shows take the active tamed beast / first inmate, exactly as their launches do.
    const activeBeast = callingBeast('active_show');
    const beastShowBase: CampaignState = {
      ...callingCampaign(),
      pets: [callingBeast('other'), activeBeast],
      activePetId: activeBeast.id,
    };
    assert.equal(
      arenaCallingOffer(beastShowBase, 'beastmaster').spectacle.assetId,
      activeBeast.id
    );
    const inmateShow = arenaCallingOffer(
      { ...callingCampaign(), asylumInmates: [callingInmate('first'), callingInmate('second')] },
      'psychiatrist'
    );
    assert.equal(inmateShow.spectacle.assetId, 'first');
    // Slaver show takes the strongest living slave (combatLevel, then health), not the lowest-valued.
    const slaverShow = arenaCallingOffer(
      { ...callingCampaign(), slaves: [callingSlave('lv1'), callingSlave('lv3', { combatLevel: 3 })] },
      'slaver'
    );
    assert.equal(slaverShow.spectacle.assetId, 'lv3');

    // App launch wiring: each calling lands on its existing category, and standing is recorded only after launch.
    const app = source('src/App.tsx');
    assert.ok(app.includes("if (id === 'breeder') launched = launchSpectatorBout('monstrum_match', id, offer.spectacle.assetId);"));
    assert.ok(app.includes("else if (id === 'psychiatrist') launched = launchSpectatorBout('ludi_asyli', id, offer.spectacle.assetId);"));
    assert.ok(app.includes("else if (id === 'executioner') launched = launchSpectatorBout('poultry_spectacle', id, offer.spectacle.assetId);"));
    assert.ok(app.includes("else if (id === 'eugenicist') launched = launchSpectatorBout('monstrum_match', id, offer.spectacle.assetId);"));
    assert.ok(app.includes("else if (id === 'chemist') launched = launchSpectatorBout('captivi_arena', id, offer.spectacle.assetId);"));
    assert.ok(app.includes("else if (id === 'libitinarius') launched = launchSpectatorBout('ludi_asyli', id, offer.spectacle.assetId);"));
    assert.ok(app.includes("else if (id === 'beastmaster') launched = launchOwnFighterBout('beast_venatio', undefined, id);"));
    assert.ok(app.includes("launched = launchOwnFighterBout('slave_ludus', offer.spectacle.assetId, id);"));
    assert.ok(app.includes('if (!launched) return;'), 'no standing when the launch is rejected');
    assert.ok(app.includes('if (recorded.ok) setCampaign(recorded.state);'));
    const spectatorFn = app.slice(
      app.indexOf('const launchSpectatorBout = useCallback('),
      app.indexOf('const launchOwnFighterBout = useCallback(')
    );
    const ownFn = app.slice(
      app.indexOf('const launchOwnFighterBout = useCallback('),
      app.indexOf('/** Wave 12–14 — the arena callings')
    );
    assert.ok(
      spectatorFn.includes('return false;') && spectatorFn.includes('return true;'),
      'launchSpectatorBout reports success and rejection'
    );
    assert.ok(
      ownFn.includes('return false;') && ownFn.includes('return true;'),
      'launchOwnFighterBout reports success and rejection'
    );
    assert.ok(app.includes('arenaCallingOffer(campaign, id, undefined, preferredSpectacleAssetId)'), 'stageArenaCalling passes the spectacle preference as the fourth offer argument');
    assert.ok(app.includes('(id: ArenaCallingId, preferredSpectacleAssetId?: string) =>'), 'stageArenaCalling takes the optional preferred spectacle subject');
    assert.ok(spectatorFn.includes('subjectId?: string'), 'launchSpectatorBout takes an optional trailing subject id');
    assert.ok(
      spectatorFn.includes("const hasSubject = typeof subjectId === 'string' && subjectId.length > 0;"),
      'launchSpectatorBout treats a supplied subject id as strict'
    );
    for (const token of [
      'const selectedInmate = hasSubject',
      'const selectedPrisoner = hasSubject',
      'const selectedUnterkind = hasSubject',
      'const selectedSpliced = hasSubject',
      "const inmate = hasSubject ? selectedInmate : campaign.asylumInmates[0];",
      "const prisoner = hasSubject ? selectedPrisoner : campaign.prisoners[0];",
      "category === 'ludi_asyli' && inmate",
      "category === 'captivi_arena' && prisoner",
      "category === 'monstrum_match' && spliced",
      "{ kind: 'asylum' as const, id: selectedInmate.id, name: selectedInmate.name }",
      "{ kind: 'prisoner' as const, id: selectedPrisoner.id, name: selectedPrisoner.name }",
      "{ kind: 'unterkind' as const, id: selectedUnterkind.id, name: selectedUnterkind.name }",
      "{ kind: 'slave' as const, id: spliced.id, name: spliced.name }",
      "showToast('No one from that roster is available for the sand.');",
    ]) {
      assert.ok(spectatorFn.includes(token), `launchSpectatorBout must use the strict selected subject branch: ${token}`);
    }
  },
  'arena-callings-ui': () => {
    const panel = source('src/components/ArenaCallingsPanel.tsx');
    for (const token of [
      'data-testid="arena-callings"',
      'data-calling={offer.id}',
      'data-standing={progress.standing}',
      "data-office={definition.officeId ?? 'free'}",
      'arena-calling-trade-${offer.id}',
      'arena-calling-spectacle-${offer.id}',
      'disabled={!tradeAvailable}',
      'disabled={!spectacleAvailable}',
      'if (!tradeAvailable) return;',
      'if (!spectacleAvailable) return;',
      'onTradeArenaCalling(offer.id, selectedSubjectId)',
      'onStageArenaCalling(offer.id, selectedSpectacleId)',
      'arenaCallingTradeSubjects(campaign, calling.id)',
      'arenaCallingOffer(campaign, calling.id, selectedSubjectId, selectedSpectacleId)',
      'const [tradeChoices, setTradeChoices] = useState<Partial<Record<ArenaCallingId, string>>>({});',
      'subjects.some((subject) => subject.id === preferred)',
      'subjects[0]?.id',
      'subjects.length > 1',
      'data-testid={`arena-calling-trade-subject-${offer.id}`}',
      'aria-label={`${definition.name} trade subject`}',
      '{subject.name} — {subject.detail}',
      "value={selectedSubjectId ?? ''}",
      'setTradeChoices((prev) => ({ ...prev, [offer.id]: event.target.value }))',
      'arenaCallingSpectacleSubjects(campaign, calling.id)',
      'const [spectacleChoices, setSpectacleChoices] = useState<Partial<Record<ArenaCallingId, string>>>({});',
      'spectacleSubjects.some((subject) => subject.id === preferredSpectacle)',
      'spectacleSubjects[0]?.id',
      'spectacleSubjects.length > 1',
      'data-testid={`arena-calling-spectacle-subject-${offer.id}`}',
      'aria-label={`${definition.name} spectacle subject`}',
      'Choose spectacle subject',
      "value={selectedSpectacleId ?? ''}",
      'setSpectacleChoices((prev) => ({ ...prev, [offer.id]: event.target.value }))',
      'role="progressbar"',
      'aria-valuemin={0}',
      'aria-valuemax={100}',
      'aria-valuenow={progress.standing}',
      'Trade unavailable',
      'Stage Spectacle',
      'Spectacle unavailable',
      'ARENA_CALLINGS.map',
    ]) {
      assert.ok(panel.includes(token), `ArenaCallingsPanel must render ${token}`);
    }
    assert.ok(panel.includes('The Eight Callings of the Ludus'));
    assert.ok(panel.includes('Five Doctrinal Office callings, three guild trades'));
    assert.ok(panel.includes('Doctrinal Office'));
    assert.ok(panel.includes('grid-cols-1 gap-2 xl:grid-cols-2'));
    assert.ok(panel.includes('Collegia of the Sand'));
    assert.ok(panel.includes('data-testid={`arena-calling-trade-${offer.id}`}'));
    assert.ok(panel.includes('data-testid={`arena-calling-spectacle-${offer.id}`}'));
    assert.equal(ARENA_CALLINGS.length, 8, 'the panel maps all eight callings');

    // Mounted full-width after both Arena columns with both callbacks forwarded.
    const polity = source('src/components/PolityView.tsx');
    assert.ok(polity.includes("import { ArenaCallingsPanel } from './ArenaCallingsPanel';"));
    assert.ok(polity.includes('onTradeArenaCalling: (id: ArenaCallingId, preferredTradeAssetId?: string) => void;'));
    assert.ok(polity.includes('onStageArenaCalling: (id: ArenaCallingId, preferredSpectacleAssetId?: string) => void;'));
    assert.ok(polity.indexOf('<ArenaSeasonBoard') > 0, 'the season board mounts in Arena');
    assert.ok(
      polity.indexOf('<ArenaCallingsPanel') > polity.indexOf('<ArenaSeasonBoard'),
      'the callings panel mounts after the season board'
    );
    const panelMountAt = polity.indexOf('<ArenaCallingsPanel');
    const mountContext = polity.slice(Math.max(0, panelMountAt - 400), panelMountAt);
    assert.ok(mountContext.includes('lg:col-span-12'), 'the callings panel is a full-width lg:col-span-12 block');
    assert.ok(mountContext.includes('<div'), 'the panel follows both Arena columns rather than sitting inside one');
    assert.match(
      polity,
      /<ArenaCallingsPanel\s+campaign=\{campaign\}\s+onTradeArenaCalling=\{onTradeArenaCalling\}\s+onStageArenaCalling=\{onStageArenaCalling\}\s*\/>/
    );

    // App callbacks feed the pure engine and route the panel ids through the offer model.
    const app = source('src/App.tsx');
    assert.ok(app.includes('performArenaCallingTrade(campaign, id, preferredTradeAssetId)'));
    assert.ok(app.includes('tradeArenaCalling = useCallback('));
    assert.ok(app.includes('(id: ArenaCallingId, preferredTradeAssetId?: string) =>'));
    assert.ok(app.includes('recordArenaCallingSpectacle(campaign, id, offer.spectacle.assetId)'));
    assert.ok(app.includes('arenaCallingOffer(campaign, id, undefined, preferredSpectacleAssetId)'));
    assert.ok(app.includes('onTradeArenaCalling={tradeArenaCalling}'));
    assert.ok(app.includes('onStageArenaCalling={stageArenaCalling}'));
    assertContractRestates('arena-callings', 'arena-calling-spectacle-', 'arena-calling-trade-');
  },
  'arena-callings-trade-subjects': () => {
    const weakSlave = callingSlave('weak', { name: 'Weak Slave', health: 60, workRate: 20, geneticTier: 0 });
    const strongSlave = callingSlave('strong', { name: 'Strong Slave', health: 95, workRate: 90, geneticTier: 2 });
    const activeSlave = callingSlave('active', { name: 'Active Slave', health: 85, workRate: 40 });
    const weakBeast = callingBeast('weak_beast', { name: 'Weak Beast', generation: 1, stats: { maxHp: 40, attack: 5, armor: 1, moveRange: 3 } });
    const strongBeast = callingBeast('strong_beast', { name: 'Strong Beast', generation: 2, stats: { maxHp: 160, attack: 25, armor: 5, moveRange: 3 } });
    const wildBeast = callingBeast('wild_beast', { name: 'Wild Beast', generation: 0 });
    const activeBeast = callingBeast('active_beast', { name: 'Active Beast', generation: 0 });
    const lowPatient = callingInmate('low_patient', { name: 'Low Patient', psyche: 12 });
    const calmPatient = callingInmate('calm_patient', { name: 'Calm Patient', psyche: 70 });
    const enslavedPatient = callingInmate('enslaved_patient', { name: 'Enslaved Patient', psyche: 1, enslaved: true });
    const base: CampaignState = {
      ...callingCampaign(),
      pets: [strongBeast, weakBeast, wildBeast, activeBeast],
      activePetId: activeBeast.id,
      slaves: [weakSlave, strongSlave, activeSlave],
      activeSlaveId: activeSlave.id,
      asylumInmates: [calmPatient, lowPatient, enslavedPatient],
      prisoners: [callingPrisoner('p_one', { name: 'Prisoner One' }), callingPrisoner('p_two', { name: 'Prisoner Two' })],
      remains: [callingRemains('r_one', { name: 'Remains One' }), callingRemains('r_two', { name: 'Remains Two' })],
    };

    // Option lists: eligibility, order (first = default) and exact details.
    const breeder = arenaCallingTradeSubjects(base, 'breeder');
    assert.deepEqual(breeder.map((s) => s.id), ['strong_beast', 'weak_beast'], 'breeder lists generation 1+ tamed beasts highest power first');
    assert.equal(breeder[0].name, 'Strong Beast');
    assert.equal(breeder[0].detail, `generation 2 · power ${beastPower(strongBeast)}`);
    assert.equal(breeder[1].detail, `generation 1 · power ${beastPower(weakBeast)}`);

    const beastmaster = arenaCallingTradeSubjects(base, 'beastmaster');
    assert.deepEqual(beastmaster.map((s) => s.id), ['weak_beast', 'wild_beast', 'strong_beast'], 'beastmaster lists non-active tamed beasts cheapest first');
    assert.equal(beastmaster.some((s) => s.id === activeBeast.id), false);
    assert.equal(beastmaster[0].detail, `${beastSalePrice(weakBeast)} DA`);

    const slaver = arenaCallingTradeSubjects(base, 'slaver');
    assert.deepEqual(slaver.map((s) => s.id), ['weak', 'strong'], 'slaver lists healthy non-active slaves lowest appraisal first');
    assert.equal(slaver.some((s) => s.id === activeSlave.id), false);
    assert.equal(slaver[0].detail, `appraisal ${slaveValue(weakSlave)} DA`);

    const psych = arenaCallingTradeSubjects(base, 'psychiatrist');
    assert.deepEqual(psych.map((s) => s.id), ['low_patient', 'calm_patient'], 'psychiatrist lists non-enslaved inmates lowest psyche first');
    assert.equal(psych.some((s) => s.id === enslavedPatient.id), false);
    assert.equal(psych[0].detail, 'psyche 12');

    const exec = arenaCallingTradeSubjects(base, 'executioner');
    assert.deepEqual(exec.map((s) => s.id), ['p_one', 'p_two'], 'executioner lists all prisoners in roster order');
    assert.equal(exec[0].detail, 'war captive');

    const eug = arenaCallingTradeSubjects(base, 'eugenicist');
    assert.deepEqual(eug.map((s) => s.id), ['strong', 'active', 'weak'], 'eugenicist lists living slaves by geneticTier, workRate, id');
    assert.equal(eug[0].detail, 'genetic tier 2 · workRate 90');
    assert.equal(eug[2].detail, 'genetic tier 0 · workRate 20');
    const tieA = callingSlave('tie_a', { geneticTier: 2, workRate: 50, health: 80 });
    const tieB = callingSlave('tie_b', { geneticTier: 2, workRate: 50, health: 80 });
    assert.deepEqual(
      arenaCallingTradeSubjects({ ...callingCampaign(), slaves: [tieB, tieA] }, 'eugenicist').map((s) => s.id),
      ['tie_a', 'tie_b'],
      'equal eugenicist subjects break ties by ascending id'
    );

    const lib = arenaCallingTradeSubjects(base, 'libitinarius');
    assert.deepEqual(lib.map((s) => s.id), ['r_one', 'r_two'], 'libitinarius lists all remains in roster order');
    assert.equal(lib[0].detail, 'awaiting the rites');
    assert.deepEqual(arenaCallingTradeSubjects(base, 'chemist'), [], 'chemist trades energy, not a subject');

    // Default pick preserved; an eligible preferred id selects that subject; payout/detail follow it.
    assert.equal(arenaCallingOffer(base, 'breeder').trade.assetId, 'strong_beast');
    assert.equal(arenaCallingOffer(base, 'breeder').trade.payout, 20 + beastPower(strongBeast));
    const breederChosen = arenaCallingOffer(base, 'breeder', 'weak_beast');
    assert.equal(breederChosen.trade.assetId, 'weak_beast');
    assert.equal(breederChosen.trade.assetName, 'Weak Beast');
    assert.equal(breederChosen.trade.payout, 20 + beastPower(weakBeast));
    assert.ok(breederChosen.trade.detail.includes('Weak Beast'));

    assert.equal(arenaCallingOffer(base, 'beastmaster').trade.assetId, 'weak_beast');
    const bmChosen = arenaCallingOffer(base, 'beastmaster', 'strong_beast');
    assert.equal(bmChosen.trade.assetId, 'strong_beast');
    assert.equal(bmChosen.trade.payout, guildBeastSalePrice(strongBeast, 0));

    assert.equal(arenaCallingOffer(base, 'slaver').trade.assetId, 'weak');
    assert.equal(arenaCallingOffer(base, 'slaver', 'strong').trade.assetId, 'strong');
    assert.equal(arenaCallingOffer(base, 'slaver', 'strong').trade.payout, slaveValue(strongSlave));

    assert.equal(arenaCallingOffer(base, 'psychiatrist', 'calm_patient').trade.assetId, 'calm_patient');
    assert.equal(arenaCallingOffer(base, 'psychiatrist', 'calm_patient').trade.payout, 25, 'Wave 79: a calm patient pays the same flat fee');

    const execDefault = arenaCallingOffer(base, 'executioner');
    const execChosen = arenaCallingOffer(base, 'executioner', 'p_two');
    assert.equal(execChosen.trade.assetId, 'p_two');
    assert.equal(execChosen.trade.payout, execDefault.trade.payout, 'the fee still counts the whole prisoner roster');
    assert.ok(execChosen.trade.detail.includes('Prisoner Two'));

    const libDefault = arenaCallingOffer(base, 'libitinarius');
    const libChosen = arenaCallingOffer(base, 'libitinarius', 'r_two');
    assert.equal(libChosen.trade.assetId, 'r_two');
    assert.equal(libChosen.trade.payout, libDefault.trade.payout, 'the fee still counts the whole remains roster');
    assert.ok(libChosen.trade.detail.includes('Remains Two'));

    assert.equal(arenaCallingOffer(base, 'eugenicist', 'weak').trade.payout, 20 + Math.floor(20 / 10));
    assert.ok(arenaCallingOffer(base, 'eugenicist', 'weak').trade.detail.includes('genetic tier 0'));

    // Invalid, foreign-category and stale preferences fall back to the first/default option.
    assert.equal(arenaCallingOffer(base, 'slaver', 'strong_beast').trade.assetId, 'weak', 'a foreign-category id is ignored');
    assert.equal(arenaCallingOffer(base, 'slaver', 'not_a_subject').trade.assetId, 'weak', 'an unknown id falls back');
    assert.equal(arenaCallingOffer(base, 'breeder', 'weak').trade.assetId, 'strong_beast', 'a slave id never selects a beast');
    const beastmasterTraded = performArenaCallingTrade(base, 'beastmaster', 'strong_beast');
    assert.equal(beastmasterTraded.ok, true, beastmasterTraded.message);
    const nextCycle: CampaignState = { ...beastmasterTraded.state, cycle: beastmasterTraded.state.cycle + 1 };
    assert.equal(
      arenaCallingOffer(nextCycle, 'beastmaster', 'strong_beast').trade.assetId,
      'weak_beast',
      'a consumed/stale preferred id falls back to the next default'
    );

    // Performing with a preference touches only the chosen subject and pays its quoted amount.
    const slaverTraded = performArenaCallingTrade(base, 'slaver', 'strong');
    assert.equal(slaverTraded.ok, true, slaverTraded.message);
    assert.deepEqual(slaverTraded.state.slaves.map((s) => s.id), ['weak', 'active'], 'only the chosen slave leaves');
    assert.equal(slaverTraded.state.dinarii, base.dinarii + arenaCallingOffer(base, 'slaver', 'strong').trade.payout!);
    assert.ok(slaverTraded.message.includes('Strong Slave'));
    const slaverDefault = performArenaCallingTrade(base, 'slaver');
    assert.equal(slaverDefault.state.slaves.some((s) => s.id === 'weak'), false);
    assert.equal(slaverDefault.state.slaves.some((s) => s.id === 'strong'), true, 'the default still sells the first option');

    assert.deepEqual(beastmasterTraded.state.pets.map((p) => p.id), ['weak_beast', 'wild_beast', 'active_beast']);
    const psychTraded = performArenaCallingTrade(base, 'psychiatrist', 'calm_patient');
    assert.equal(psychTraded.ok, true, psychTraded.message);
    assert.equal(psychTraded.state.asylumInmates.find((i) => i.id === 'calm_patient')!.psyche, 82);
    assert.equal(psychTraded.state.asylumInmates.find((i) => i.id === 'low_patient')!.psyche, 12, 'the default patient is untouched');
    const execTraded = performArenaCallingTrade(base, 'executioner', 'p_two');
    assert.equal(execTraded.ok, true, execTraded.message);
    assert.equal(execTraded.state.prisoners.length, 2, 'the fee still consumes no prisoner');
    assert.ok(execTraded.message.includes('Prisoner Two'));
    const eugTraded = performArenaCallingTrade(base, 'eugenicist', 'weak');
    assert.equal(eugTraded.ok, true, eugTraded.message);
    assert.equal(eugTraded.state.slaves.length, 3);
    assert.equal(eugTraded.state.dinarii, base.dinarii + 22);
    const libTraded = performArenaCallingTrade(base, 'libitinarius', 'r_two');
    assert.equal(libTraded.ok, true, libTraded.message);
    assert.equal(libTraded.state.remains?.length, 2);
    assert.ok(libTraded.message.includes('Remains Two'));

    // Chemist ignores any preference and spends energy only.
    const chemBase: CampaignState = { ...base, energyStockpile: 50 };
    const chemOffer = arenaCallingOffer(chemBase, 'chemist', 'p_one');
    assert.equal(chemOffer.trade.available, true);
    assert.equal(chemOffer.trade.assetId, undefined, 'chemist has no subject asset');
    const chemTraded = performArenaCallingTrade(chemBase, 'chemist', 'p_one');
    assert.equal(chemTraded.ok, true, chemTraded.message);
    assert.equal(chemTraded.state.energyStockpile, 30);
    assert.equal(chemTraded.state.prisoners.length, 2);

    // Spectacles keep auto-selecting their asset in this pass, whatever the trade preference.
    for (const calling of ARENA_CALLINGS) {
      const subjects = arenaCallingTradeSubjects(base, calling.id);
      const preferred = subjects[1]?.id ?? subjects[0]?.id;
      const withPreference = arenaCallingOffer(base, calling.id, preferred);
      assert.deepEqual(
        withPreference.spectacle,
        arenaCallingOffer(base, calling.id).spectacle,
        `${calling.id} spectacle selection is unaffected by the trade subject preference`
      );
    }

    // No save change: the choice is not persisted and the calling record keeps its old shape.
    assert.deepEqual(Object.keys(slaverTraded.state.arenaCallings ?? {}), ['slaver']);
    assert.deepEqual(arenaCallingProgressOf(slaverTraded.state, 'slaver'), {
      standing: 8,
      trades: 1,
      spectacles: 0,
      lastTradeCycle: base.cycle,
    });
    assert.deepEqual(normalizeArenaCallings(slaverTraded.state.arenaCallings), slaverTraded.state.arenaCallings);
  },
  'arena-callings-trade-subjects-ui': () => {
    const panel = source('src/components/ArenaCallingsPanel.tsx');
    for (const token of [
      'arenaCallingTradeSubjects(campaign, calling.id)',
      'const [tradeChoices, setTradeChoices] = useState<Partial<Record<ArenaCallingId, string>>>({});',
      'subjects.some((subject) => subject.id === preferred)',
      'subjects[0]?.id',
      'arenaCallingOffer(campaign, calling.id, selectedSubjectId, selectedSpectacleId)',
      'subjects.length > 1',
      'data-testid={`arena-calling-trade-subject-${offer.id}`}',
      'aria-label={`${definition.name} trade subject`}',
      "value={selectedSubjectId ?? ''}",
      'disabled={!tradeAvailable}',
      '{subject.name} — {subject.detail}',
      'setTradeChoices((prev) => ({ ...prev, [offer.id]: event.target.value }))',
      'onTradeArenaCalling(offer.id, selectedSubjectId)',
    ]) {
      assert.ok(panel.includes(token), `ArenaCallingsPanel must render the subject selector ${token}`);
    }
    assert.ok(panel.includes('{subjects.length > 1 && ('), 'the selector renders only with more than one subject');
    assert.deepEqual(arenaCallingTradeSubjects(callingCampaign(), 'chemist'), [], 'Chemist never gets a selector');
    const polity = source('src/components/PolityView.tsx');
    assert.ok(polity.includes('onTradeArenaCalling: (id: ArenaCallingId, preferredTradeAssetId?: string) => void;'));
    const app = source('src/App.tsx');
    assert.match(
      app,
      /const tradeArenaCalling = useCallback\(\s*\(id: ArenaCallingId, preferredTradeAssetId\?: string\) => \{\s*const res = performArenaCallingTrade\(campaign, id, preferredTradeAssetId\);/
    );
  },
  'arena-callings-spectacle-subjects': () => {
    const veteran = callingSlave('vet', { name: 'Veteran', health: 80, geneticTier: 3, combatLevel: 3 });
    const rookie = callingSlave('rookie', { name: 'Rookie', health: 60, geneticTier: 2, combatLevel: 1 });
    const plain = callingSlave('plain', { name: 'Plain', health: 95, geneticTier: 0, combatLevel: 2 });
    const dead = callingSlave('dead', { name: 'Dead', health: 0, geneticTier: 4, combatLevel: 9 });
    const activeSlave = callingSlave('active_slave', { name: 'Active', health: 85, geneticTier: 2, combatLevel: 4 });
    const calm = callingInmate('calm', { name: 'Calm Corvus', psyche: 70 });
    const low = callingInmate('low', { name: 'Low Livia', psyche: 12, enslaved: true });
    const prisonerOne = callingPrisoner('p1', { name: 'Prisoner One' });
    const prisonerTwo = callingPrisoner('p2', { name: 'Prisoner Two' });
    const under = callingUnterkind('under_one', { name: 'Unterkind One' });
    const activeBeast = callingBeast('active_beast', { name: 'Active Beast' });
    const otherBeast = callingBeast('other_beast', { name: 'Other Beast' });
    const base: CampaignState = {
      ...callingCampaign(),
      pets: [activeBeast, otherBeast],
      activePetId: activeBeast.id,
      slaves: [veteran, rookie, plain, dead, activeSlave],
      activeSlaveId: activeSlave.id,
      asylumInmates: [calm, low],
      prisoners: [prisonerOne, prisonerTwo],
      unterkind: [under],
    };

    // Option lists: eligibility, order (first = default) and exact details.
    for (const id of ['breeder', 'eugenicist'] as const) {
      const options = arenaCallingSpectacleSubjects(base, id);
      assert.deepEqual(
        options.map((s) => s.id),
        ['vet', 'rookie', 'active_slave'],
        `${id} lists living tier-2+ slaves in roster order`
      );
      assert.equal(options[0].name, 'Veteran');
      assert.equal(options[0].detail, 'genetic tier 3 · health 80');
      assert.equal(options[2].detail, 'genetic tier 2 · health 85');
    }
    const slaverOptions = arenaCallingSpectacleSubjects(base, 'slaver');
    assert.deepEqual(
      slaverOptions.map((s) => s.id),
      ['active_slave', 'vet', 'plain', 'rookie'],
      'slaver sorts living slaves by combatLevel desc, health desc, id asc'
    );
    assert.equal(slaverOptions[0].detail, 'combat level 4 · health 85');
    assert.equal(slaverOptions[2].detail, 'combat level 2 · health 95');
    const tieA = callingSlave('tie_a', { combatLevel: 2, health: 70 });
    const tieB = callingSlave('tie_b', { combatLevel: 2, health: 70 });
    assert.deepEqual(
      arenaCallingSpectacleSubjects({ ...callingCampaign(), slaves: [tieB, tieA] }, 'slaver').map((s) => s.id),
      ['tie_a', 'tie_b'],
      'equal slaver subjects break ties by ascending id'
    );
    const mental = arenaCallingSpectacleSubjects(base, 'psychiatrist');
    assert.deepEqual(
      mental.map((s) => [s.id, s.detail]),
      [
        ['calm', 'psyche 70 · Steady — no arena effect'],
        ['low', 'psyche 12 · Steady — no arena effect'],
      ],
      'psychiatrist lists all asylum inmates in roster order, enslaved included, with the Wave 26 psych-state label'
    );
    assert.deepEqual(
      arenaCallingSpectacleSubjects(base, 'libitinarius').map((s) => [s.id, s.detail]),
      [['calm', 'psyche 70'], ['low', 'psyche 12']],
      'libitinarius shares the asylum roster list but keeps the bare psyche detail'
    );
    assert.deepEqual(
      arenaCallingSpectacleSubjects(base, 'executioner').map((s) => [s.id, s.detail]),
      [
        ['calm', 'asylum inmate'],
        ['low', 'asylum inmate'],
        ['p1', 'war captive'],
        ['p2', 'war captive'],
        ['under_one', 'Unterkind'],
      ],
      'executioner keeps launcher precedence: inmates, then prisoners, then Unterkind'
    );
    assert.deepEqual(
      arenaCallingSpectacleSubjects(base, 'chemist').map((s) => [s.id, s.detail]),
      [['p1', 'war captive'], ['p2', 'war captive']],
      'chemist lists all prisoners in roster order'
    );
    assert.deepEqual(
      arenaCallingSpectacleSubjects(base, 'beastmaster'),
      [{ id: 'active_beast', name: 'Active Beast', detail: 'active beast' }],
      'beastmaster exposes only the active tamed beast'
    );
    assert.deepEqual(
      arenaCallingSpectacleSubjects({ ...base, pets: [] }, 'beastmaster'),
      [],
      'no active beast means no beastmaster option'
    );

    // Defaults unchanged: each offer's spectacle asset is the first option, or absent with no subject.
    for (const calling of ARENA_CALLINGS) {
      const first = arenaCallingSpectacleSubjects(base, calling.id)[0];
      const offer = arenaCallingOffer(base, calling.id);
      assert.equal(offer.spectacle.available, Boolean(first), `${calling.id} availability follows the subject list`);
      assert.equal(offer.spectacle.assetId, first?.id, `${calling.id} default is the first spectacle subject`);
    }

    // An eligible fourth argument wins; trade and spectacle preferences are independent.
    const slaverChosen = arenaCallingOffer(base, 'slaver', 'vet', 'rookie');
    assert.equal(slaverChosen.trade.assetId, 'vet');
    assert.equal(slaverChosen.spectacle.assetId, 'rookie');
    assert.equal(slaverChosen.spectacle.assetName, 'Rookie');
    assert.match(slaverChosen.spectacle.detail, /Rookie/);
    assert.equal(
      arenaCallingOffer(base, 'slaver', 'vet').spectacle.assetId,
      'active_slave',
      'the trade preference never changes the spectacle default'
    );
    const slaverSpectacleOnly = arenaCallingOffer(base, 'slaver', undefined, 'plain');
    assert.equal(slaverSpectacleOnly.spectacle.assetId, 'plain');
    assert.equal(slaverSpectacleOnly.trade.assetId, 'rookie', 'the spectacle preference never changes the trade default');
    for (const id of ['breeder', 'eugenicist'] as const) {
      assert.equal(arenaCallingOffer(base, id, undefined, 'rookie').spectacle.assetId, 'rookie');
      assert.equal(arenaCallingOffer(base, id).spectacle.assetId, 'vet');
    }
    for (const id of ['psychiatrist', 'libitinarius'] as const) {
      assert.equal(arenaCallingOffer(base, id, undefined, 'low').spectacle.assetId, 'low');
      assert.equal(arenaCallingOffer(base, id).spectacle.assetId, 'calm');
    }
    assert.equal(arenaCallingOffer(base, 'executioner', undefined, 'p2').spectacle.assetId, 'p2');
    assert.match(arenaCallingOffer(base, 'executioner', undefined, 'p2').spectacle.detail, /Prisoner Two/);
    assert.equal(arenaCallingOffer(base, 'executioner', undefined, 'under_one').spectacle.assetId, 'under_one');
    assert.equal(arenaCallingOffer(base, 'chemist', undefined, 'p2').spectacle.assetId, 'p2');

    // Invalid, foreign-category and stale preferences fall back to the default at preview.
    assert.equal(arenaCallingOffer(base, 'slaver', undefined, 'active_beast').spectacle.assetId, 'active_slave');
    assert.equal(arenaCallingOffer(base, 'breeder', undefined, 'plain').spectacle.assetId, 'vet');
    assert.equal(arenaCallingOffer(base, 'chemist', undefined, 'nobody').spectacle.assetId, 'p1');
    assert.equal(arenaCallingOffer(base, 'beastmaster', undefined, 'other_beast').spectacle.assetId, 'active_beast');
    assert.equal(
      arenaCallingOffer({ ...base, slaves: [plain, rookie] }, 'slaver', undefined, 'vet').spectacle.assetId,
      'plain',
      'a stale spectacle preference falls back to the next default'
    );

    // Spectacle availability follows the eligibility list.
    assert.equal(arenaCallingOffer({ ...base, slaves: [plain] }, 'breeder').spectacle.available, false);
    assert.equal(arenaCallingOffer({ ...base, slaves: [dead] }, 'slaver').spectacle.available, false);
    assert.equal(arenaCallingOffer({ ...base, asylumInmates: [] }, 'psychiatrist').spectacle.available, false);
    assert.equal(
      arenaCallingOffer({ ...base, asylumInmates: [], prisoners: [], unterkind: [] }, 'executioner').spectacle.available,
      false
    );
    assert.equal(arenaCallingOffer({ ...base, prisoners: [] }, 'chemist').spectacle.available, false);
    assert.equal(arenaCallingOffer({ ...base, pets: [] }, 'beastmaster').spectacle.available, false);

    // The rank boon depends on standing only, never on the chosen subject.
    for (const calling of ARENA_CALLINGS) {
      const subjects = arenaCallingSpectacleSubjects(base, calling.id);
      if (subjects.length < 2) continue;
      const campaign: CampaignState = {
        ...base,
        arenaCallings: { [calling.id]: { standing: 60, trades: 0, spectacles: 0 } },
      };
      assert.deepEqual(
        arenaCallingOffer(campaign, calling.id, undefined, subjects[1].id).boon,
        arenaCallingOffer(campaign, calling.id).boon,
        `${calling.id} boon is identical whichever subject is chosen`
      );
    }

    // Recording is unchanged: no subject id needed, no new persisted field.
    const recorded = recordArenaCallingSpectacle(base, 'slaver');
    assert.equal(recorded.ok, true, recorded.message);
    assert.deepEqual(Object.keys(recorded.state.arenaCallings ?? {}), ['slaver']);
    assert.equal('spectacleChoices' in (recorded.state as unknown as Record<string, unknown>), false);
    assert.deepEqual(
      normalizeArenaCallings(recorded.state.arenaCallings),
      recorded.state.arenaCallings,
      'the calling record keeps its Wave 12 shape'
    );
  },
  'arena-callings-spectacle-subjects-ui': () => {
    const panel = source('src/components/ArenaCallingsPanel.tsx');
    for (const token of [
      'arenaCallingSpectacleSubjects(campaign, calling.id)',
      'const [spectacleChoices, setSpectacleChoices] = useState<Partial<Record<ArenaCallingId, string>>>({});',
      'spectacleSubjects.some((subject) => subject.id === preferredSpectacle)',
      'spectacleSubjects[0]?.id',
      'arenaCallingOffer(campaign, calling.id, selectedSubjectId, selectedSpectacleId)',
      'spectacleSubjects.length > 1',
      'data-testid={`arena-calling-spectacle-subject-${offer.id}`}',
      'aria-label={`${definition.name} spectacle subject`}',
      'Choose spectacle subject',
      "value={selectedSpectacleId ?? ''}",
      'disabled={!spectacleAvailable}',
      '{spectacleSubjects.map((subject) => (',
      '{subject.name} — {subject.detail}',
      'setSpectacleChoices((prev) => ({ ...prev, [offer.id]: event.target.value }))',
      'onStageArenaCalling(offer.id, selectedSpectacleId)',
    ]) {
      assert.ok(panel.includes(token), `ArenaCallingsPanel must render the spectacle subject selector ${token}`);
    }
    assert.ok(
      panel.includes('{spectacleSubjects.length > 1 && ('),
      'the spectacle selector renders only when there is more than one subject'
    );
    const polity = source('src/components/PolityView.tsx');
    assert.ok(polity.includes('onStageArenaCalling: (id: ArenaCallingId, preferredSpectacleAssetId?: string) => void;'));
    const app = source('src/App.tsx');
    assert.match(
      app,
      /const stageArenaCalling = useCallback\(\s*\(id: ArenaCallingId, preferredSpectacleAssetId\?: string\) => \{\s*const offer = arenaCallingOffer\(campaign, id, undefined, preferredSpectacleAssetId\);/
    );
    for (const token of [
      "if (id === 'breeder') launched = launchSpectatorBout('monstrum_match', id, offer.spectacle.assetId);",
      "else if (id === 'psychiatrist') launched = launchSpectatorBout('ludi_asyli', id, offer.spectacle.assetId);",
      "else if (id === 'executioner') launched = launchSpectatorBout('poultry_spectacle', id, offer.spectacle.assetId);",
      "else if (id === 'eugenicist') launched = launchSpectatorBout('monstrum_match', id, offer.spectacle.assetId);",
      "else if (id === 'chemist') launched = launchSpectatorBout('captivi_arena', id, offer.spectacle.assetId);",
      "else if (id === 'libitinarius') launched = launchSpectatorBout('ludi_asyli', id, offer.spectacle.assetId);",
      "else if (id === 'beastmaster') launched = launchOwnFighterBout('beast_venatio', undefined, id);",
      "launched = launchOwnFighterBout('slave_ludus', offer.spectacle.assetId, id);",
    ]) {
      assert.ok(app.includes(token), `stageArenaCalling maps ${token}`);
    }

    // Single-subject and empty lists (Beastmaster, one prisoner/inmate) get no selector.
    const beastOnly: CampaignState = {
      ...callingCampaign(),
      pets: [callingBeast('only', { tamed: true })],
      activePetId: 'only',
    };
    assert.equal(arenaCallingSpectacleSubjects(beastOnly, 'beastmaster').length, 1);
    assert.equal(arenaCallingSpectacleSubjects({ ...beastOnly, pets: [] }, 'beastmaster').length, 0);
    assert.equal(
      arenaCallingSpectacleSubjects({ ...callingCampaign(), slaves: [callingSlave('solitary', { geneticTier: 2 })] }, 'breeder').length,
      1
    );
    assert.equal(
      arenaCallingSpectacleSubjects({ ...callingCampaign(), prisoners: [callingPrisoner('only')] }, 'chemist').length,
      1
    );
  },
  'arena-callings-save-compatibility': () => {
    assert.deepEqual(normalizeArenaCallings(undefined), {});
    assert.deepEqual(normalizeArenaCallings(null), {});
    assert.deepEqual(normalizeArenaCallings('garbage'), {});
    assert.deepEqual(normalizeArenaCallings({ bogus: { standing: 100 } }), {});
    assert.equal(normalizeArenaCallings({ breeder: 'garbage' }).breeder, undefined);
    assert.deepEqual(
      normalizeArenaCallings({
        breeder: { standing: 250, trades: 3, spectacles: 2, lastTradeCycle: 4.8, lastSpectacleCycle: -2 },
        slaver: { standing: Number.NaN, trades: -5, spectacles: 'x' },
        bogus: { standing: 100 },
      }),
      {
        breeder: { standing: 100, trades: 3, spectacles: 2, lastTradeCycle: 4, lastSpectacleCycle: 0 },
        slaver: { standing: 0, trades: 0, spectacles: 0 },
      }
    );

    const campaign: CampaignState = {
      ...callingCampaign(),
      arenaCallings: {
        breeder: { standing: 16, trades: 2, spectacles: 1, lastTradeCycle: 1, lastSpectacleCycle: 1 },
        psychiatrist: { standing: 8, trades: 1, spectacles: 0 },
      },
    };
    const loaded = normalizeCampaign(JSON.parse(JSON.stringify(campaign)) as CampaignState);
    assert.deepEqual(loaded.arenaCallings, normalizeArenaCallings(campaign.arenaCallings));
    assert.deepEqual(
      normalizeCampaign(JSON.parse(JSON.stringify(loaded))).arenaCallings,
      loaded.arenaCallings
    );
    const legacy = normalizeCampaign({ ...campaign, arenaCallings: undefined } as unknown as CampaignState);
    assert.deepEqual(legacy.arenaCallings, {}, 'legacy saves gain an empty calling map');
    assert.equal(arenaCallingProgressOf(legacy, 'breeder').standing, 0);
    const corrupt: CampaignState = {
      ...campaign,
      arenaCallings: {
        breeder: { standing: 999, trades: -4, spectacles: 1, lastTradeCycle: -3 },
      },
    };
    const recovered = arenaCallingProgressOf(corrupt, 'breeder');
    assert.equal(recovered.standing, 100);
    assert.equal(recovered.trades, 0);
    assert.equal(recovered.lastTradeCycle, 0);

    assert.ok(
      source('src/game/saveSystem.ts').includes('arenaCallings: (value) => normalizeArenaCallings(value)'),
      'saveSystem normalizes the optional calling map'
    );
    assert.ok(source('src/game/types.ts').includes('arenaCallings?: ArenaCallingsState;'));
    assert.ok(
      source('src/game/arenaCallings.ts').includes(
        'export function normalizeArenaCallings(value: unknown): ArenaCallingsState'
      )
    );
  },
  'arena-callings-rank-boons': () => {
    assert.equal(ARENA_CALLING_BOON_PER_TIER, 0.08, 'the boon is +8% per tier');
    assert.equal(ARENA_CALLING_PSYCH_SHIELD_PER_TIER, 8, 'the Psychiatrist adds 8 shield per tier');
    const boundaries = [0, 29, 30, 59, 60, 84, 85, 100];
    assert.deepEqual(
      boundaries.map(arenaCallingBoonTier),
      [0, 0, 1, 1, 2, 2, 3, 3],
      'tier thresholds mirror the rank ladder at 30 / 60 / 85'
    );
    assert.equal(arenaCallingBoonTier(Number.NaN), 0, 'non-finite standing is tier 0');
    assert.equal(arenaCallingBoonTier(Number.POSITIVE_INFINITY), 0, 'infinite standing is tier 0');
    assert.equal(arenaCallingBoonTier(-50), 0, 'corrupt low standing clamps to 0');
    assert.equal(arenaCallingBoonTier(500), 3, 'corrupt high standing clamps to 100');

    const labels = {
      breeder: 'Bloodline Pride',
      slaver: 'Desperation of the Chain',
      beastmaster: 'Pack Fury',
      psychiatrist: 'Nerves of Steel',
      executioner: 'Deterrence',
      eugenicist: 'Selective Perfection',
      chemist: 'Adrenal Fire',
      libitinarius: 'Grave Tithe',
    } as const;
    const details: Record<keyof typeof labels, [string, string, string]> = {
      breeder: [
        'House +8% max HP in this show.',
        'House +16% max HP in this show.',
        'House +24% max HP in this show.',
      ],
      slaver: [
        'House +8% attack in this show.',
        'House +16% attack in this show.',
        'House +24% attack in this show.',
      ],
      beastmaster: [
        'House +8% max HP and attack in this show.',
        'House +16% max HP and attack in this show.',
        'House +24% max HP and attack in this show.',
      ],
      psychiatrist: [
        'House +8 starting shield in this show.',
        'House +16 starting shield in this show.',
        'House +24 starting shield in this show.',
      ],
      executioner: [
        'Enemy −8% attack in this show.',
        'Enemy −16% attack in this show.',
        'Enemy −24% attack in this show.',
      ],
      eugenicist: [
        'House +8% max HP and +8 starting shield in this show.',
        'House +16% max HP and +16 starting shield in this show.',
        'House +24% max HP and +24 starting shield in this show.',
      ],
      chemist: [
        'House +8% attack and +8 starting shield in this show.',
        'House +16% attack and +16 starting shield in this show.',
        'House +24% attack and +24 starting shield in this show.',
      ],
      libitinarius: [
        'Enemy −8% max HP in this show.',
        'Enemy −16% max HP in this show.',
        'Enemy −24% max HP in this show.',
      ],
    };
    const unlocks: Record<keyof typeof labels, string> = {
      breeder: 'Unlocks at Journeyman (30 standing): house +8% max HP.',
      slaver: 'Unlocks at Journeyman (30 standing): house +8% attack.',
      beastmaster: 'Unlocks at Journeyman (30 standing): house +8% max HP and attack.',
      psychiatrist: 'Unlocks at Journeyman (30 standing): house +8 starting shield.',
      executioner: 'Unlocks at Journeyman (30 standing): enemy −8% attack.',
      eugenicist: 'Unlocks at Journeyman (30 standing): house +8% max HP and +8 starting shield.',
      chemist: 'Unlocks at Journeyman (30 standing): house +8% attack and +8 starting shield.',
      libitinarius: 'Unlocks at Journeyman (30 standing): enemy −8% max HP.',
    };
    const ids = [
      'breeder',
      'slaver',
      'beastmaster',
      'psychiatrist',
      'executioner',
      'eugenicist',
      'chemist',
      'libitinarius',
    ] as const;
    assert.deepEqual([...ids], [...ARENA_CALLING_IDS]);
    for (const id of ids) {
      assert.deepEqual(arenaCallingBoon(id, 0), { tier: 0, label: labels[id], detail: unlocks[id] });
      assert.deepEqual(arenaCallingBoon(id, 29), { tier: 0, label: labels[id], detail: unlocks[id] });
      [30, 60, 85].forEach((standing, index) => {
        assert.deepEqual(
          arenaCallingBoon(id, standing),
          { tier: index + 1, label: labels[id], detail: details[id][index] },
          `${id} at standing ${standing} reads the documented tier text`
        );
      });
    }
  },
  'arena-callings-boon-application': () => {
    const makeCombat = (): CombatState =>
      ({
        marker: 'preserved',
        units: [
          { id: 'hero', faction: 'player', hp: 100, maxHp: 100, attack: 20, shield: 0 },
          { id: 'ally', faction: 'player', hp: 40, maxHp: 60, attack: 10, shield: 5 },
          { id: 'dead', faction: 'player', hp: 0, maxHp: 50, attack: 30, shield: 3 },
          { id: 'enemy', faction: 'enemy', hp: 100, maxHp: 100, attack: 20, shield: 0 },
        ],
      }) as unknown as CombatState;
    const withStanding = (
      id: (typeof ARENA_CALLING_IDS)[number],
      standing: number
    ): CampaignState => ({
      ...callingCampaign(),
      arenaCallings: { [id]: { standing, trades: 0, spectacles: 0 } },
    });

    for (const id of ARENA_CALLING_IDS) {
      for (const standing of [0, 29]) {
        const combat = makeCombat();
        assert.equal(
          applyArenaCallingBoon(combat, withStanding(id, standing), id),
          combat,
          `${id} below Journeyman returns the same combat unchanged`
        );
      }
    }

    const combat = makeCombat();
    const statsOf = (
      id: (typeof ARENA_CALLING_IDS)[number],
      standing: number
    ): number[][] => {
      const out = applyArenaCallingBoon(combat, withStanding(id, standing), id);
      assert.notEqual(out, combat, `${id} at ${standing} returns a new CombatState`);
      assert.equal(
        (out as unknown as { marker: string }).marker,
        'preserved',
        'all other combat fields survive'
      );
      assert.equal(out.units[2], combat.units[2], 'dead player units keep identity');
      assert.equal(out.units[3], combat.units[3], 'enemy units keep identity');
      assert.deepEqual(
        [combat.units[0].hp, combat.units[0].maxHp, combat.units[0].attack, combat.units[0].shield],
        [100, 100, 20, 0],
        'the input combat and its units are never mutated'
      );
      return out.units.slice(0, 2).map((u) => [u.maxHp, u.hp, u.attack, u.shield]);
    };

    // [maxHp, hp, attack, shield] for hero then ally.
    assert.deepEqual(statsOf('breeder', 30), [[108, 108, 20, 0], [65, 45, 10, 5]]);
    assert.deepEqual(statsOf('breeder', 60), [[116, 116, 20, 0], [70, 50, 10, 5]]);
    assert.deepEqual(statsOf('breeder', 85), [[124, 124, 20, 0], [74, 54, 10, 5]]);
    assert.deepEqual(statsOf('slaver', 30), [[100, 100, 22, 0], [60, 40, 11, 5]]);
    assert.deepEqual(statsOf('slaver', 60), [[100, 100, 23, 0], [60, 40, 12, 5]]);
    assert.deepEqual(statsOf('slaver', 85), [[100, 100, 25, 0], [60, 40, 12, 5]]);
    assert.deepEqual(statsOf('beastmaster', 30), [[108, 108, 22, 0], [65, 45, 11, 5]]);
    assert.deepEqual(statsOf('beastmaster', 60), [[116, 116, 23, 0], [70, 50, 12, 5]]);
    assert.deepEqual(statsOf('beastmaster', 85), [[124, 124, 25, 0], [74, 54, 12, 5]]);
    assert.deepEqual(statsOf('psychiatrist', 30), [[100, 100, 20, 8], [60, 40, 10, 13]]);
    assert.deepEqual(statsOf('psychiatrist', 60), [[100, 100, 20, 16], [60, 40, 10, 21]]);
    assert.deepEqual(statsOf('psychiatrist', 85), [[100, 100, 20, 24], [60, 40, 10, 29]]);

    // An over-healed unit's effective max is its hp; the bonus is computed from that.
    // Non-finite stats never become NaN.
    const overHealed = {
      units: [{ id: 'o', faction: 'player', hp: 50, maxHp: 40, attack: 0, shield: 0 }],
    } as unknown as CombatState;
    const capped = applyArenaCallingBoon(overHealed, withStanding('breeder', 30), 'breeder');
    assert.equal(capped.units[0].maxHp, 54, 'maxHp uses the effective max (hp 50) + round(50 × 0.08)');
    assert.equal(capped.units[0].hp, 54, 'hp stays at the new maxHp');
    const odd = {
      units: [
        { id: 'odd', faction: 'player', hp: 10, maxHp: Number.NaN, attack: Number.NaN, shield: Number.NaN },
      ],
    } as unknown as CombatState;
    const psych = applyArenaCallingBoon(odd, withStanding('psychiatrist', 30), 'psychiatrist');
    assert.equal(psych.units[0].shield, 8, 'a NaN shield falls back to 0 then adds the boon');
    const breederOdd = applyArenaCallingBoon(odd, withStanding('breeder', 30), 'breeder');
    assert.ok(Number.isFinite(breederOdd.units[0].hp), 'hp stays finite');
    assert.ok(Number.isFinite(breederOdd.units[0].maxHp), 'maxHp stays finite');

    // Wave 14 office buffs: Selective Perfection adds +8% max HP and +8 shield per tier;
    // Adrenal Fire adds +8% attack and +8 shield per tier.
    assert.deepEqual(statsOf('eugenicist', 30), [[108, 108, 20, 8], [65, 45, 10, 13]]);
    assert.deepEqual(statsOf('eugenicist', 60), [[116, 116, 20, 16], [70, 50, 10, 21]]);
    assert.deepEqual(statsOf('eugenicist', 85), [[124, 124, 20, 24], [74, 54, 10, 29]]);
    assert.deepEqual(statsOf('chemist', 30), [[100, 100, 22, 8], [60, 40, 11, 13]]);
    assert.deepEqual(statsOf('chemist', 60), [[100, 100, 23, 16], [60, 40, 12, 21]]);
    assert.deepEqual(statsOf('chemist', 85), [[100, 100, 25, 24], [60, 40, 12, 29]]);

    // Wave 14 office debuffs: Deterrence lowers living enemy attack; Grave Tithe lowers
    // living enemy maxHp and clamps hp to the new max. The player side and dead/other
    // units are untouched, and untargeted fields survive.
    const enemyCombat = (): CombatState =>
      ({
        marker: 'preserved',
        units: [
          { id: 'hero', faction: 'player', hp: 100, maxHp: 100, attack: 20, shield: 0 },
          { id: 'enemy', faction: 'enemy', hp: 100, maxHp: 100, attack: 20, shield: 2 },
          { id: 'enemy_low', faction: 'enemy', hp: 40, maxHp: 100, attack: 10, shield: 3 },
          { id: 'dead_enemy', faction: 'enemy', hp: 0, maxHp: 100, attack: 30, shield: 1 },
        ],
      }) as unknown as CombatState;
    for (const [standing, expectedAttack, expectedLowAttack] of [
      [30, 18, 9],
      [60, 17, 8],
      [85, 15, 8],
    ] as const) {
      const baseEnemy = enemyCombat();
      const out = applyArenaCallingBoon(baseEnemy, withStanding('executioner', standing), 'executioner');
      assert.notEqual(out, baseEnemy, 'Executioner returns a new CombatState above tier 0');
      assert.equal(out.units[0], baseEnemy.units[0], 'Deterrence leaves living player units untouched');
      assert.equal(out.units[3], baseEnemy.units[3], 'Deterrence leaves dead enemies untouched');
      assert.equal(out.units[1].attack, expectedAttack, `enemy attack 20 → ${expectedAttack} at standing ${standing}`);
      assert.equal(out.units[2].attack, expectedLowAttack, `enemy attack 10 → ${expectedLowAttack} at standing ${standing}`);
      assert.equal(out.units[1].maxHp, 100, 'Deterrence leaves enemy max HP untouched');
      assert.equal(out.units[1].shield, 2, 'untargeted enemy fields are preserved');
      assert.equal(out.units[0].hp, 100, 'player hp is untouched');
      assert.equal(out.units[0].attack, 20, 'player attack is untouched');
      assert.equal(baseEnemy.units[1].attack, 20, 'the input combat is never mutated');
      assert.equal((out as unknown as { marker: string }).marker, 'preserved');
    }
    for (const [standing, expectedMax, expectedLowHp] of [
      [30, 92, 40],
      [60, 84, 40],
      [85, 76, 40],
    ] as const) {
      const baseEnemy = enemyCombat();
      const out = applyArenaCallingBoon(baseEnemy, withStanding('libitinarius', standing), 'libitinarius');
      assert.notEqual(out, baseEnemy, 'Libitinarius returns a new CombatState above tier 0');
      assert.equal(out.units[0], baseEnemy.units[0], 'Grave Tithe leaves living player units untouched');
      assert.equal(out.units[3], baseEnemy.units[3], 'Grave Tithe leaves dead enemies untouched');
      assert.equal(out.units[1].maxHp, expectedMax, `enemy maxHp 100 → ${expectedMax} at standing ${standing}`);
      assert.equal(out.units[1].hp, expectedMax, 'enemy hp is clamped to the new max');
      assert.equal(out.units[2].maxHp, expectedMax, 'every living enemy loses the same max HP percentage');
      assert.equal(out.units[2].hp, expectedLowHp, 'an enemy below the new max keeps its hp');
      assert.equal(out.units[1].attack, 20, 'Grave Tithe leaves enemy attack untouched');
      assert.equal(out.units[1].shield, 2, 'untargeted enemy fields are preserved');
      assert.equal(out.units[0].maxHp, 100, 'player max HP is untouched');
      assert.equal(out.units[0].hp, 100, 'player hp is untouched');
      assert.equal(baseEnemy.units[1].maxHp, 100, 'the input combat is never mutated');
      assert.equal((out as unknown as { marker: string }).marker, 'preserved');
    }

    // No units: the same combat reference comes back.
    const empty = { units: [] } as unknown as CombatState;
    assert.equal(applyArenaCallingBoon(empty, withStanding('breeder', 60), 'breeder'), empty);
  },
  'arena-callings-doctrinal-offices': () => {
    const withOffice = ARENA_CALLINGS.filter((c) => c.officeId);
    assert.equal(withOffice.length, 5, 'five callings are Doctrinal Offices');
    assert.deepEqual(
      withOffice.map((c) => c.id).sort(),
      ['chemist', 'eugenicist', 'executioner', 'libitinarius', 'psychiatrist']
    );
    for (const calling of withOffice) {
      const office = DOCTRINAL_OFFICES.find((o) => o.id === calling.officeId);
      assert.ok(office, `${calling.id} maps to a real Doctrinal Office`);
    }
    assert.deepEqual(
      ARENA_CALLINGS.filter((c) => !c.officeId).map((c) => c.id),
      ['breeder', 'slaver', 'beastmaster'],
      'Breeder, Slaver and Beastmaster remain guild trades with no officeId'
    );
    const engine = source('src/game/arenaCallings.ts');
    assert.ok(!engine.includes('currentOfficeId'), 'calling availability never checks the held office');
    assert.ok(!engine.includes('unlockedOfficeIds'), 'calling availability never checks unlocked offices');
    for (const id of [
      'legifer',
      'debt_collector',
      'secret_agent',
      'scientist',
      'diplomat',
      'archivist',
      'bartender',
      'custos_umbrae',
    ]) {
      assert.ok(DOCTRINAL_OFFICES.some((o) => o.id === id), `${id} is a real Doctrinal Office`);
      assert.ok(!withOffice.some((c) => c.officeId === id), `${id} is not a calling`);
    }
    const doc = source('docs/arena-callings.md');
    for (const name of ['Carnifex Imperii', 'Amphitheatrum Atlantidis', 'Magister Generis', 'Bureau of Heredity', 'Magister Chemiae', 'Collegium Chemicum', 'Undertaker of the Marble', 'Office of Burial', 'Medicus Mentis']) {
      assert.ok(doc.includes(name), `the owner guide names ${name}`);
    }
  },
  'arena-callings-office-trades': () => {
    assert.equal(ARENA_CALLING_EXECUTIONER_BASE, 25);
    assert.equal(ARENA_CALLING_EXECUTIONER_PER_PRISONER, 5);
    assert.equal(ARENA_CALLING_EXECUTIONER_MAX_PRISONERS, 10);
    assert.equal(ARENA_CALLING_EUGENICIST_BASE, 20);
    assert.equal(ARENA_CALLING_EUGENICIST_PER_TIER, 10);
    assert.equal(ARENA_CALLING_CHEMIST_BASE, 35);
    assert.equal(ARENA_CALLING_CHEMIST_ENERGY, 20);
    assert.equal(ARENA_CALLING_LIBITINARIUS_BASE, 30);
    assert.equal(ARENA_CALLING_LIBITINARIUS_PER_REMAIN, 5);
    assert.equal(ARENA_CALLING_LIBITINARIUS_MAX_REMAINS, 6);

    // Executioner — at least one prisoner, first named, count capped at 10, none consumed.
    const prisoners = [callingPrisoner('p1'), callingPrisoner('p2')];
    const execBase: CampaignState = { ...callingCampaign(), prisoners };
    const execOffer = arenaCallingOffer(execBase, 'executioner');
    assert.equal(execOffer.trade.available, true);
    assert.equal(execOffer.trade.assetId, 'p1');
    assert.equal(execOffer.trade.payout, 25 + 5 * 2);
    const execTraded = performArenaCallingTrade(execBase, 'executioner');
    assert.equal(execTraded.ok, true, execTraded.message);
    assert.deepEqual(execTraded.state.prisoners, prisoners, 'the condemned are not consumed');
    assert.equal(arenaCallingProgressOf(execTraded.state, 'executioner').standing, 8);
    assert.equal(arenaCallingOffer({ ...callingCampaign(), prisoners: [] }, 'executioner').trade.available, false);
    const manyPrisoners = Array.from({ length: 12 }, (_, i) => callingPrisoner(`many_${i}`));
    assert.equal(
      arenaCallingOffer({ ...callingCampaign(), prisoners: manyPrisoners }, 'executioner').trade.payout,
      25 + 5 * 10,
      'the prisoner count is capped at 10'
    );
    assert.equal(
      arenaCallingOffer(
        {
          ...execBase,
          arenaCallings: { executioner: { standing: 100, trades: 0, spectacles: 0 } },
        },
        'executioner'
      ).trade.payout,
      Math.round((25 + 5 * 2) * 1.5),
      'the Deterrence Fee is standing-scaled'
    );

    // Eugenicist — highest geneticTier, then workRate, then id; living only; slave stays.
    const lowTier = callingSlave('low_tier', { geneticTier: 1, workRate: 100, health: 80 });
    const highTierLowWork = callingSlave('high_tier_low_work', { geneticTier: 3, workRate: 40, health: 80 });
    const highTierHighWork = callingSlave('high_tier_high_work', { geneticTier: 3, workRate: 90, health: 80 });
    const deadTier = callingSlave('dead_tier', { geneticTier: 5, workRate: 100, health: 0 });
    const eugBase: CampaignState = {
      ...callingCampaign(),
      slaves: [lowTier, highTierLowWork, deadTier, highTierHighWork],
    };
    const eugOffer = arenaCallingOffer(eugBase, 'eugenicist');
    assert.equal(eugOffer.trade.assetId, 'high_tier_high_work');
    assert.equal(eugOffer.trade.payout, 20 + 10 * 3 + Math.floor(90 / 10));
    const eugTraded = performArenaCallingTrade(eugBase, 'eugenicist');
    assert.equal(eugTraded.ok, true);
    assert.deepEqual(eugTraded.state.slaves, eugBase.slaves, 'the assayed slave stays on the roster');
    assert.equal(arenaCallingProgressOf(eugTraded.state, 'eugenicist').standing, 8);
    const tieA = callingSlave('tie_a', { geneticTier: 2, workRate: 50, health: 80 });
    const tieB = callingSlave('tie_b', { geneticTier: 2, workRate: 50, health: 80 });
    assert.equal(
      arenaCallingOffer({ ...callingCampaign(), slaves: [tieB, tieA] }, 'eugenicist').trade.assetId,
      'tie_a',
      'ties break by ascending id'
    );
    assert.equal(
      arenaCallingOffer({ ...callingCampaign(), slaves: [deadTier] }, 'eugenicist').trade.available,
      false,
      'a dead slave is not eligible for the pedigree assay'
    );

    // Chemist — needs 20 energy, consumes exactly 20, base 35, no asset.
    const chemBase: CampaignState = { ...callingCampaign(), energyStockpile: 25 };
    const chemOffer = arenaCallingOffer(chemBase, 'chemist');
    assert.equal(chemOffer.trade.available, true);
    assert.equal(chemOffer.trade.payout, 35);
    assert.equal(chemOffer.trade.assetId, undefined, 'Tincture Batch names no asset');
    const chemTraded = performArenaCallingTrade(chemBase, 'chemist');
    assert.equal(chemTraded.ok, true);
    assert.equal(chemTraded.state.energyStockpile, 5);
    assert.equal(chemTraded.state.remains, chemBase.remains);
    assert.equal(chemTraded.state.prisoners, chemBase.prisoners);
    assert.equal(chemTraded.state.slaves, chemBase.slaves);
    assert.equal(
      arenaCallingOffer({ ...callingCampaign(), energyStockpile: 19 }, 'chemist').trade.available,
      false
    );

    // Libitinarius — at least one remains record, first named, count capped at 6, bodies stay.
    const bodies = [callingRemains('r1'), callingRemains('r2')];
    const libBase: CampaignState = { ...callingCampaign(), remains: bodies };
    const libOffer = arenaCallingOffer(libBase, 'libitinarius');
    assert.equal(libOffer.trade.available, true);
    assert.equal(libOffer.trade.assetId, 'r1');
    assert.equal(libOffer.trade.payout, 30 + 5 * 2);
    const libTraded = performArenaCallingTrade(libBase, 'libitinarius');
    assert.equal(libTraded.ok, true);
    assert.deepEqual(libTraded.state.remains, bodies, 'the bodies are not consumed');
    assert.equal(arenaCallingProgressOf(libTraded.state, 'libitinarius').standing, 8);
    const manyBodies = Array.from({ length: 9 }, (_, i) => callingRemains(`b${i}`));
    assert.equal(
      arenaCallingOffer({ ...callingCampaign(), remains: manyBodies }, 'libitinarius').trade.payout,
      30 + 5 * 6,
      'the remains count is capped at 6'
    );
    assert.equal(
      arenaCallingOffer({ ...callingCampaign(), remains: [] }, 'libitinarius').trade.available,
      false
    );
    assert.equal(
      arenaCallingOffer({ ...callingCampaign(), remains: [] }, 'libitinarius').trade.reason,
      'A body awaiting the rites is needed.'
    );
  },
  'arena-callings-office-spectacles': () => {
    assert.equal(BOUT_PURSES.poultry_spectacle, 120);
    assert.equal(BOUT_PURSES.monstrum_match, 180);
    assert.equal(BOUT_PURSES.captivi_arena, 200);
    assert.equal(BOUT_PURSES.ludi_asyli, 110);
    assert.deepEqual(
      ARENA_CALLING_SPECTACLE_PURSE,
      {
        breeder: BOUT_PURSES.monstrum_match,
        slaver: BOUT_PURSES.slave_ludus,
        beastmaster: BOUT_PURSES.beast_venatio,
        psychiatrist: BOUT_PURSES.ludi_asyli,
        executioner: BOUT_PURSES.poultry_spectacle,
        eugenicist: BOUT_PURSES.monstrum_match,
        chemist: BOUT_PURSES.captivi_arena,
        libitinarius: BOUT_PURSES.ludi_asyli,
      },
      'all eight purses mirror BOUT_PURSES'
    );

    const base = callingCampaign();
    const inmate = callingInmate('inmate_first');
    const prisoner = callingPrisoner('prisoner_first');
    const child = callingUnterkind('child_first');
    // Executioner precedence: asylumInmates[0] > prisoners[0] > unterkind[0].
    assert.equal(
      arenaCallingOffer(
        { ...base, asylumInmates: [inmate], prisoners: [prisoner], unterkind: [child] },
        'executioner'
      ).spectacle.assetId,
      'inmate_first'
    );
    assert.equal(
      arenaCallingOffer(
        { ...base, asylumInmates: [], prisoners: [prisoner], unterkind: [child] },
        'executioner'
      ).spectacle.assetId,
      'prisoner_first'
    );
    assert.equal(
      arenaCallingOffer(
        { ...base, asylumInmates: [], prisoners: [], unterkind: [child] },
        'executioner'
      ).spectacle.assetId,
      'child_first'
    );
    assert.equal(
      arenaCallingOffer(
        { ...base, asylumInmates: [], prisoners: [], unterkind: [] },
        'executioner'
      ).spectacle.available,
      false
    );

    // Eugenicist: first living tier-2+ spliced slave (a dead spliced slave is skipped).
    const spliced = callingSlave('spliced_first', { geneticTier: 2, health: 50 });
    const deadSpliced = callingSlave('dead_spliced', { geneticTier: 4, health: 0 });
    assert.equal(
      arenaCallingOffer(
        { ...base, slaves: [deadSpliced, spliced] },
        'eugenicist'
      ).spectacle.assetId,
      'spliced_first'
    );
    assert.equal(
      arenaCallingOffer(
        { ...base, slaves: [callingSlave('tier_one', { geneticTier: 1 })] },
        'eugenicist'
      ).spectacle.available,
      false
    );

    // Chemist: first prisoner.
    assert.equal(
      arenaCallingOffer(
        { ...base, prisoners: [callingPrisoner('chem_first'), callingPrisoner('chem_second')] },
        'chemist'
      ).spectacle.assetId,
      'chem_first'
    );
    assert.equal(
      arenaCallingOffer({ ...base, prisoners: [] }, 'chemist').spectacle.available,
      false
    );

    // Libitinarius: first asylum inmate, the same category and asset as Psychiatrist.
    const asylumBase: CampaignState = {
      ...base,
      asylumInmates: [inmate, callingInmate('inmate_second')],
    };
    assert.equal(
      arenaCallingOffer(asylumBase, 'libitinarius').spectacle.assetId,
      arenaCallingOffer(asylumBase, 'psychiatrist').spectacle.assetId
    );
    const recorded = recordArenaCallingSpectacle(asylumBase, 'libitinarius');
    assert.equal(recorded.ok, true, recorded.message);
    assert.deepEqual(recorded.state.asylumInmates, asylumBase.asylumInmates, 'the spectacle does not consume the inmate');
    assert.equal(recorded.state.dinarii, asylumBase.dinarii, 'no extra calling purse');
    assert.equal(arenaCallingProgressOf(recorded.state, 'libitinarius').standing, 12);
  },
  'arena-callings-office-boons': () => {
    const expected: Record<
      'executioner' | 'eugenicist' | 'chemist' | 'libitinarius',
      [string, [string, string, string], string]
    > = {
      executioner: [
        'Deterrence',
        [
          'Enemy −8% attack in this show.',
          'Enemy −16% attack in this show.',
          'Enemy −24% attack in this show.',
        ],
        'Unlocks at Journeyman (30 standing): enemy −8% attack.',
      ],
      eugenicist: [
        'Selective Perfection',
        [
          'House +8% max HP and +8 starting shield in this show.',
          'House +16% max HP and +16 starting shield in this show.',
          'House +24% max HP and +24 starting shield in this show.',
        ],
        'Unlocks at Journeyman (30 standing): house +8% max HP and +8 starting shield.',
      ],
      chemist: [
        'Adrenal Fire',
        [
          'House +8% attack and +8 starting shield in this show.',
          'House +16% attack and +16 starting shield in this show.',
          'House +24% attack and +24 starting shield in this show.',
        ],
        'Unlocks at Journeyman (30 standing): house +8% attack and +8 starting shield.',
      ],
      libitinarius: [
        'Grave Tithe',
        [
          'Enemy −8% max HP in this show.',
          'Enemy −16% max HP in this show.',
          'Enemy −24% max HP in this show.',
        ],
        'Unlocks at Journeyman (30 standing): enemy −8% max HP.',
      ],
    };
    for (const id of ['executioner', 'eugenicist', 'chemist', 'libitinarius'] as const) {
      const [label, details, hint] = expected[id];
      assert.deepEqual(arenaCallingBoon(id, 29), { tier: 0, label, detail: hint });
      [30, 60, 85].forEach((standing, index) => {
        assert.deepEqual(arenaCallingBoon(id, standing), {
          tier: index + 1,
          label,
          detail: details[index],
        });
      });
    }
    const campaignAt = (id: 'executioner' | 'libitinarius', standing: number): CampaignState => ({
      ...callingCampaign(),
      arenaCallings: { [id]: { standing, trades: 0, spectacles: 0 } },
    });
    const enemyCombat = (() =>
      ({
        units: [
          { id: 'hero', faction: 'player', hp: 100, maxHp: 100, attack: 20, shield: 0 },
          { id: 'enemy', faction: 'enemy', hp: 100, maxHp: 100, attack: 20, shield: 0 },
          { id: 'enemy_low', faction: 'enemy', hp: 40, maxHp: 100, attack: 10, shield: 0 },
          { id: 'dead', faction: 'enemy', hp: 0, maxHp: 100, attack: 30, shield: 0 },
        ],
      }) as unknown as CombatState);
    for (const [standing, expectedAttack] of [[30, 18], [60, 17], [85, 15]] as const) {
      const baseCombat = enemyCombat();
      const out = applyArenaCallingBoon(baseCombat, campaignAt('executioner', standing), 'executioner');
      assert.equal(out.units[1].attack, expectedAttack, 'Deterrence scales enemy attack');
      assert.equal(out.units[0].attack, 20, 'Deterrence never changes the player side');
      assert.equal(out.units[3], baseCombat.units[3], 'dead enemies are untouched');
    }
    for (const [standing, expectedMax] of [[30, 92], [60, 84], [85, 76]] as const) {
      const out = applyArenaCallingBoon(enemyCombat(), campaignAt('libitinarius', standing), 'libitinarius');
      assert.equal(out.units[1].maxHp, expectedMax, 'Grave Tithe scales enemy max HP');
      assert.equal(out.units[1].hp, expectedMax, 'hp is clamped to the new max');
      assert.equal(out.units[2].maxHp, expectedMax);
      assert.equal(out.units[2].hp, 40, 'an enemy already below the new max keeps its hp');
      assert.equal(out.units[0].maxHp, 100, 'Grave Tithe never changes the player side');
    }
  },
  'arena-callings-office-panel-wiring': () => {
    const panel = source('src/components/ArenaCallingsPanel.tsx');
    for (const token of [
      'The Eight Callings of the Ludus',
      'Five Doctrinal Office callings, three guild trades',
      "data-office={definition.officeId ?? 'free'}",
      'Doctrinal Office',
      'grid-cols-1 gap-2 xl:grid-cols-2',
      'ARENA_CALLINGS.map',
      'ARENA_CALLING_SPECTACLE_PURSE',
    ]) {
      assert.ok(panel.includes(token), `ArenaCallingsPanel must render ${token}`);
    }
    assert.ok(panel.includes('{definition.officeId && ('), 'only office callings carry the Doctrinal Office label');
    assert.ok(panel.includes('Doctrinal Office: ${definition.officeId}'), 'the office label names the office id');

    // The panel mounts full-width after both Arena columns (left 5-col and right 7-col).
    const polity = source('src/components/PolityView.tsx');
    const panelAt = polity.indexOf('<ArenaCallingsPanel');
    assert.ok(panelAt > 0, 'PolityView mounts the callings panel');
    assert.ok(
      polity.indexOf('<ArenaSeasonBoard') < panelAt,
      'the callings panel mounts after the season board'
    );
    const mountContext = polity.slice(Math.max(0, panelAt - 600), panelAt);
    assert.ok(mountContext.includes('lg:col-span-12'), 'the callings panel is a full-width lg:col-span-12 block');
    assert.ok(
      mountContext.includes('<div') && mountContext.includes('</section>'),
      'the full-width block follows the closing of both Arena columns'
    );
    assert.equal(
      polity.includes('lg:col-span-7') && polity.includes('lg:col-span-5'),
      true,
      'the two Arena columns still exist before the full-width callings block'
    );
    for (const token of [
      'campaign={campaign}',
      'onTradeArenaCalling={onTradeArenaCalling}',
      'onStageArenaCalling={onStageArenaCalling}',
    ]) {
      const panelSource = polity.slice(panelAt, polity.indexOf('/>', panelAt) + 2);
      assert.ok(panelSource.includes(token), `PolityView forwards ${token}`);
    }

    const app = source('src/App.tsx');
    for (const mapping of [
      "if (id === 'breeder') launched = launchSpectatorBout('monstrum_match', id, offer.spectacle.assetId);",
      "else if (id === 'psychiatrist') launched = launchSpectatorBout('ludi_asyli', id, offer.spectacle.assetId);",
      "else if (id === 'executioner') launched = launchSpectatorBout('poultry_spectacle', id, offer.spectacle.assetId);",
      "else if (id === 'eugenicist') launched = launchSpectatorBout('monstrum_match', id, offer.spectacle.assetId);",
      "else if (id === 'chemist') launched = launchSpectatorBout('captivi_arena', id, offer.spectacle.assetId);",
      "else if (id === 'libitinarius') launched = launchSpectatorBout('ludi_asyli', id, offer.spectacle.assetId);",
      "else if (id === 'beastmaster') launched = launchOwnFighterBout('beast_venatio', undefined, id);",
      "launched = launchOwnFighterBout('slave_ludus', offer.spectacle.assetId, id);",
    ]) {
      assert.ok(app.includes(mapping), `stageArenaCalling maps ${mapping}`);
    }
  },
  'arena-season-compact-board': () => {
    const board = source('src/components/ArenaSeasonBoard.tsx');
    for (const token of [
      "import React, { useState } from 'react';",
      'const [detailsOpen, setDetailsOpen] = useState(false);',
      'data-testid="arena-season-next-action"',
      'data-testid="arena-season-details-toggle"',
      'aria-expanded={detailsOpen}',
      'aria-controls="arena-season-details"',
      'onClick={() => setDetailsOpen((open) => !open)}',
      'Show tournament details',
      'Hide tournament details',
      'id="arena-season-details"',
      'data-testid="arena-season-details"',
      'hidden={!detailsOpen}',
      'const quickRequest = state.patronRequests.find(',
      "request.status === 'open' &&",
      "state.phase === 'programme' &&",
      'campaign.cycle <= request.expiresCycle',
      'data-testid="arena-quick-stage"',
      'onClick={() => onStagePatron(quickRequest.id)}',
      "Stage {quickRequest.patronName}'s card",
      'data-testid="arena-quick-finale"',
      'onClick={onEnterFinale}',
      'Enter the Grand Munus',
      'No patron card can be staged this round.',
      'data-testid={`arena-rival-row-${rival.id}`}',
      'data-testid="arena-patron-card"',
      'data-testid="arena-patron-stage"',
      'data-testid="arena-finale-btn"',
      'data-testid="arena-season-recap"',
      'data-testid="arena-season-honours"',
      'data-testid="arena-finale-reason"',
      'data-testid="arena-season-header"',
    ]) {
      assert.ok(board.includes(token), `ArenaSeasonBoard includes ${JSON.stringify(token)}`);
    }
    assert.ok(
      board.indexOf('data-testid="arena-season-next-action"') <
        board.indexOf('data-testid="arena-season-details"'),
      'the compact next-action strip precedes the hidden details wrapper'
    );
    assert.equal(
      source('src/game/arenaSeason.ts').includes('detailsOpen'),
      false,
      'the compact layout adds no season rule'
    );
    assert.equal(
      source('src/game/saveSystem.ts').includes('detailsOpen'),
      false,
      'the compact layout adds no save field'
    );
  },
  'arena-circuit-collapsed-details': () => {
    const polity = source('src/components/PolityView.tsx');
    const start = polity.indexOf('<details data-testid="arena-circuit-details"');
    assert.ok(start > 0, 'PolityView wraps the Arena Circuit in a details element');
    const end = polity.indexOf('</details>', start);
    assert.ok(end > start, 'the Arena Circuit details element closes');
    const block = polity.slice(start, end + '</details>'.length);
    assert.ok(block.includes('<summary className="cursor-pointer font-display text-[#F5DBA0]">'));
    assert.ok(block.includes('Arena Circuit &amp; Imperator&rsquo;s Demand'));
    assert.ok(block.includes('const demand = campaign.imperatorArenaDemand;'));
    assert.equal(block.includes('Arena Opponents &amp; Rewards'), false);
    assert.equal(block.includes(' open='), false, 'the Arena Circuit details starts collapsed');
  },
  'arena-season-full-width': (doc) => {
    // Carried from the retired Wave 18 arenaDocParity layout test.
    assert.ok(
      doc.includes('above the left 5-column Gladiator Games and the right 7-column Ludus column row'),
      'the season paragraph places the mount above the left and right columns row'
    );
    assert.ok(
      doc.includes('no season rule, engine value or save field changes'),
      'the season paragraph restates the no-engine-change boundary'
    );
    const polity = source('src/components/PolityView.tsx');
    const mountAt = polity.indexOf('data-testid="arena-season-mount"');
    assert.ok(mountAt > 0, 'PolityView has the arena-season-mount wrapper');
    const wrapStart = polity.lastIndexOf('<div', mountAt);
    const wrap = polity.slice(wrapStart, polity.indexOf('</div>', mountAt) + 6);
    assert.ok(wrap.includes('lg:col-span-12'), 'the season mount is a full-width lg:col-span-12 cell');
    assert.ok(wrap.includes('<ArenaSeasonBoard'), 'ArenaSeasonBoard is inside the mount');
    assert.ok(wrap.includes('campaign={campaign}'));
    assert.ok(wrap.includes('onOpenArenaSeason={onOpenArenaSeason}'));
    assert.ok(wrap.includes('onStagePatron={onStageArenaPatron}'));
    assert.ok(wrap.includes('onEnterFinale={onEnterArenaFinale}'));
    assert.equal(polity.split('<ArenaSeasonBoard').length - 1, 1, 'the season board is mounted exactly once');
    const ludiAt = polity.indexOf('Ludi Cursus · Non-Combat Track Race');
    assert.ok(ludiAt > 0 && ludiAt < mountAt, 'the season mount sits after the Ludi Cursus block');
    const leftAt = polity.indexOf('<section className="lg:col-span-5 gothic-panel', mountAt);
    assert.ok(leftAt > mountAt, 'the season mount sits above the left 5-column games section');
    assert.ok(polity.indexOf('lg:col-span-5', mountAt) > mountAt);
    // It is no longer rendered inside the left column.
    assert.equal(polity.slice(leftAt, polity.indexOf('</section>', leftAt)).includes('<ArenaSeasonBoard'), false);
    assert.ok(polity.includes("/* Wave 18 — the tournament's next action sits at full width above the games. */"));
  },
  'arena-gallery-details': () => {
    const polity = source('src/components/PolityView.tsx');
    const testAt = polity.indexOf('data-testid="arena-gallery-details"');
    assert.ok(testAt > 0, 'PolityView has the arena-gallery-details testid');
    const start = polity.lastIndexOf('<details', testAt);
    assert.ok(start > 0, 'PolityView wraps the arena gallery in a details element');
    assert.ok(testAt - start < 120, 'the testid belongs to the details element');
    const end = polity.indexOf('</details>', start);
    assert.ok(end > start, 'the gallery details element closes');
    const block = polity.slice(start, end + '</details>'.length);
    assert.ok(block.includes('<summary'), 'the gallery details has a summary');
    assert.ok(block.includes('Gallery of the sands'), 'the summary copy is Gallery of the sands');
    assert.ok(block.includes('ASSET_PATHS.gladiatorDuel'), 'the hero image is inside the gallery details');
    assert.ok(block.includes('ArtPlateStrip'), 'the ArtPlateStrip is inside the gallery details');
    assert.ok(block.includes("plates={['loreBeastmaster', 'loreMenagerie', 'loreVenatio']}"));
    assert.equal(block.includes(' open='), false, 'the gallery details is default-closed (no open attribute)');
    // The tournament compact board stays unchanged outside this wrapper.
    const boardStart = polity.indexOf('data-testid="arena-season-mount"');
    assert.ok(boardStart > 0 && boardStart < start, 'the compact season board is mounted before the gallery details');
    const seasonBoard = source('src/components/ArenaSeasonBoard.tsx');
    assert.ok(seasonBoard.includes('const [detailsOpen, setDetailsOpen] = useState(false);'));
    assert.ok(seasonBoard.includes('hidden={!detailsOpen}'));
    assert.equal(source('src/game/arenaSeason.ts').includes('detailsOpen'), false);
    assert.equal(source('src/game/saveSystem.ts').includes('detailsOpen'), false);
  },
  'arena-callings-accordion': () => {
    const panel = source('src/components/ArenaCallingsPanel.tsx');
    for (const token of [
      'const [chosenCalling, setChosenCalling] = useState<ArenaCallingId | null | undefined>(undefined);',
      'const defaultExpandedId =',
      'offers.find(({ offer }) => offer.trade.available || offer.spectacle.available)?.offer.id ??',
      'offers[0].offer.id;',
      'const expandedId = chosenCalling === undefined ? defaultExpandedId : chosenCalling;',
      'data-testid={`arena-calling-toggle-${offer.id}`}',
      'aria-expanded={isExpanded}',
      'aria-controls={`arena-calling-body-${offer.id}`}',
      'id={`arena-calling-body-${offer.id}`}',
      'hidden={!isExpanded}',
      'data-testid="arena-callings-about"',
      'How the Eight Callings work',
      'const openId = current === undefined ? defaultExpandedId : current;',
      'return openId === offer.id ? null : offer.id;',
      'Trade ready · +${trade.payout} DA',
      "'Trade locked'",
      "'Spectacle ready'",
      "'Spectacle locked'",
      'role="progressbar"',
    ]) {
      assert.ok(panel.includes(token), `ArenaCallingsPanel (Wave 19 accordion) must include ${JSON.stringify(token)}`);
    }
    const aboutAt = panel.indexOf('data-testid="arena-callings-about"');
    assert.ok(aboutAt > 0, 'the intro details element exists');
    const aboutStart = panel.lastIndexOf('<details', aboutAt);
    const aboutOpenTagEnd = panel.indexOf('>', aboutStart);
    const aboutEnd = panel.indexOf('</details>', aboutAt);
    assert.ok(aboutStart > 0 && aboutEnd > aboutStart, 'the intro is wrapped in <details>');
    assert.equal(
      panel.slice(aboutStart, aboutOpenTagEnd).includes(' open'),
      false,
      'the intro details is default-closed'
    );
    assert.ok(panel.slice(aboutStart, aboutEnd).includes('<summary'), 'the intro details has a summary');
    assert.equal(source('src/game/arenaCallings.ts').includes('chosenCalling'), false, 'the accordion is local UI state only');
    assert.equal(source('src/game/saveSystem.ts').includes('chosenCalling'), false, 'the accordion is not saved');
  },
  'arena-quick-nav': () => {
    const polity = source('src/components/PolityView.tsx');
    for (const token of [
      'data-testid="arena-quick-nav"',
      'Arena quick nav',
      "['tournament', 'Tournament', 'arena-season-board']",
      "['callings', 'Callings', 'arena-callings']",
      "['offices', 'Office Practica', 'office-practices']",
      "['menagerie', 'Menagerie', 'arena-menagerie']",
      'data-testid={`arena-quick-nav-${key}`}',
      "?.scrollIntoView({ behavior: 'smooth', block: 'start' });",
      'data-testid="arena-menagerie"',
    ]) {
      assert.ok(polity.includes(token), `PolityView (Wave 19 quick nav) must include ${JSON.stringify(token)}`);
    }
    assert.ok(
      polity.indexOf('data-testid="arena-quick-nav"') < polity.indexOf('data-testid="arena-season-mount"'),
      'the quick nav sits at the top of the Arena tab before the season board'
    );
    assert.equal(
      source('src/game/saveSystem.ts').includes('arenaQuickNav'),
      false,
      'the quick nav adds no save field'
    );
    // Carried from the retired Wave 19 arenaDocParity paragraph test: the arena
    // guide's quick-nav and accordion paragraph matches the surviving checks.
    const arenaGuide = source('docs/arena-breeding-gambling.md');
    const paraStart = arenaGuide.indexOf('**Arena quick nav & the calling accordion (Wave 19).**');
    assert.ok(paraStart >= 0, 'the Wave 19 arena layout paragraph exists');
    const lineEnd = arenaGuide.indexOf('\n', paraStart);
    const para = arenaGuide.slice(paraStart, lineEnd < 0 ? undefined : lineEnd);
    for (const token of [
      '`data-testid="arena-quick-nav"`',
      '**Arena quick nav**',
      '`arena-quick-nav-tournament`',
      '`arena-quick-nav-callings`',
      '`arena-quick-nav-offices`',
      '`arena-quick-nav-menagerie`',
      '`data-testid="arena-menagerie"`',
      '`<details data-testid="arena-callings-about">`',
      '**How the Eight Callings work**',
      '`arena-calling-toggle-<id>`',
      '`aria-expanded`',
      '`aria-controls="arena-calling-body-<id>"`',
      '`arena-calling-body-<id>`',
      '`hidden` while collapsed',
      '`Trade ready · +<payout> DA` / `Trade locked`',
      '`Spectacle ready` / `Spectacle locked`',
      'No arena rule, payout, season value, engine value or save field changes',
      'awaiting the rites · <Kind> · <cause> · cycle <N>',
      '`psychState`',
      '`steady`',
    ]) {
      assert.ok(para.includes(token), `the Wave 19 paragraph includes ${JSON.stringify(token)}`);
    }
  },
  'arena-diplomacy-impressions': (doc) => {
    assert.deepEqual(ARENA_DIPLOMACY_DELTAS, {
      triumph: 6,
      win: 3,
      dull_win: -1,
      brave_loss: -2,
      disgrace: -5,
    });
    assert.equal(ARENA_DIPLOMACY_TRIUMPH_SPECTACLE, 65);
    assert.equal(ARENA_DIPLOMACY_WIN_SPECTACLE, 40);
    assert.equal(ARENA_ENVOY_COUNT, 3);
    assert.equal(arenaImpression({ victory: true, spectacle: 65 }), 'triumph');
    assert.equal(arenaImpression({ victory: true, spectacle: 64 }), 'win');
    assert.equal(arenaImpression({ victory: true, spectacle: 40 }), 'win');
    assert.equal(arenaImpression({ victory: true, spectacle: 39 }), 'dull_win');
    assert.equal(arenaImpression({ victory: false, spectacle: 40 }), 'brave_loss');
    assert.equal(arenaImpression({ victory: false, spectacle: 39 }), 'disgrace');
    const campaign = createInitialCampaign({
      name: 'Lucia Vex',
      gender: 'female',
      roleId: 'tactician',
      companionId: 'sentinel',
      sigilId: 'trident',
      traitIds: ['silver_tongued', 'ascetic_jurist'],
    });
    const envoys = arenaEnvoys(campaign);
    assert.equal(envoys.length, 3, 'up to three courts send envoys');
    assert.ok(envoys.every((envoy) => envoy.nationName && envoy.envoyName && envoy.moodLabel));
    const shifts = arenaDiplomacyShifts(campaign, { victory: true, spectacle: 80 });
    assert.equal(shifts.length, envoys.length);
    assert.ok(shifts.every((shift) => shift.delta === 6));
    assert.match(
      source('src/game/strategyEngine.ts'),
      /let withFallenRemoved: CampaignState = settled;[\s\S]{0,420}withFallenRemoved = removeFallenHouseFighter\(withFallenRemoved, report\.fighterKey\);[\s\S]{0,140}const withWounds = applyArenaWounds\(withFallenRemoved, outcome\);[\s\S]{0,280}const withCareers = recordArenaCareers\(withWounds, outcome\);[\s\S]{0,220}const withRivals = recordArenaRivals\(withCareers, outcome\);[\s\S]{0,200}const withFallen = recordArenaFallen\(withRivals, outcome\);[\s\S]{0,140}outcome\.spectacleGrade\s*\?\s*applyArenaDiplomacy\(withFallen, \{ victory: bout\.victory, spectacle: bout\.spectacle \}\)\s*:\s*withFallen/,
      'only graded arena outcomes move the relation ledger'
    );
    assert.match(doc, /The World in the Stands — arena diplomacy/, 'the arena guide owns the diplomacy table');
  },
  'arena-gear-worn-seen': (doc) => {
    const base = createInitialCampaign({
      name: 'Valerius Corvus',
      gender: 'male',
      roleId: 'arbitrator',
      companionId: 'sentinel',
      sigilId: 'aquila',
      traitIds: ['silver_tongued', 'ascetic_jurist'],
    });
    const geared = {
      ...base,
      arenaArmory: ['rubber_chicken' as const],
      arenaWeaponLoadouts: { 'beast:beast_molossian_hound': 'rubber_chicken' as const },
    };
    const plainCombat = createCombatEncounter(base.nations[0], 'gladiator_games', base);
    const gearedCombat = createCombatEncounter(geared.nations[0], 'gladiator_games', geared);
    assert.equal(arenaWeaponForUnit(geared, 'pet_beast_molossian_hound')?.id, 'rubber_chicken');
    const summary = arenaGearSummaryForCombat(geared, gearedCombat);
    assert.equal(summary.comical, 1);
    assert.equal(summary.spectacleBonus, 18);
    assert.equal(arenaGearSummaryForCombat(base, plainCombat).unitCount, 0, 'no gear, no summary');
    const plainCrowd = createCrowd(geared);
    const gearedCrowd = createCrowd(geared, undefined, gearedCombat);
    // +4 from the comical gear, +4 from the Laughing-Stock byname boon (Wave 35).
    assert.equal(gearedCrowd.fervor, plainCrowd.fervor + 8, 'comical gear and its byname boon warm the crowd');
    assert.equal(gearedCrowd.boredom, Math.max(0, plainCrowd.boredom - 2));
    assert.equal(ARENA_GEAR_WEAPON_KIND.rubber_chicken, 'none');
    assert.equal(ARENA_GEAR_WEAPON_KIND.trident_net, 'trident');
    assert.equal(ARENA_GEAR_WEAPON_KIND.falx, 'axe');
    assert.equal(ARENA_GEAR_WEAPON_KIND.man_dress, null);
    const grade = source('src/game/spectacleGrade.ts');
    assert.match(grade, /Math\.round\(gear\.spectacleBonus \/ 2\)/);
    assert.match(grade, /Math\.min\(10, gear\.infamyBonus\)/);
    assert.match(grade, /\(gear\.comical > 0 \? 2 : 0\)/);
    assert.match(grade, /\(gear\.humiliation > 0 \? 2 : 0\)/);
    assert.match(grade, /0,\s*\n?\s*20\s*\n?\s*\);/);
    assert.match(source('src/game/crowdMoodEngine.ts'), /Math\.min\(10, gear\.comical \* 4 \+ Math\.min\(6, gear\.infamyBonus\)\)/);
    assert.match(source('src/game/crowdMoodEngine.ts'), /Math\.min\(8, gear\.humiliation \* 4\)/);
    assert.match(
      source('src/game/strategyEngine.ts'),
      /humiliations: record\.humiliations \+ \(outcome\.gear\?\.humiliation === true \? 1 : 0\)/
    );
    assert.match(source('src/components/CombatArena3D.tsx'), /attachArenaGear\(rig, arenaGear\)/);
    assert.match(source('src/components/CombatArena3D.tsx'), /data-gear=\{railGear\?\.id \?\? 'none'\}/);
    assert.match(source('src/game/arenaShow.ts'), /arenaGear\?\.name \?\? beastWeaponLabel\(unit\)/);
    assert.match(source('src/game/arenaGear.ts'), /ARENA_GEAR_WEAPON_KIND/);
    assert.match(source('src/components/scene3d/arenaGearProps.ts'), /const GEAR_PREFIX = 'arena_gear_'/);
    assert.match(source('src/components/PolityView.tsx'), /data-testid="arena-armory-fitted"/);
    assert.match(doc, /Worn, Seen, Felt — how arena gear actually works \(Wave 28\)/);
  },
  'arena-wounds-sand-remembers': (doc) => {
    const base = createInitialCampaign({
      name: 'Valerius Corvus',
      gender: 'male',
      roleId: 'arbitrator',
      companionId: 'sentinel',
      sigilId: 'aquila',
      traitIds: ['silver_tongued', 'ascetic_jurist'],
    });
    const expected: Record<string, { attack: number; maxHp: number; heal: number }> = {
      split_brow: { attack: -1, maxHp: 0, heal: 3 },
      black_eye: { attack: -1, maxHp: 0, heal: 2 },
      bandaged_arm: { attack: -2, maxHp: 0, heal: 4 },
      rib_wrap: { attack: -1, maxHp: -6, heal: 5 },
      gored_shoulder: { attack: -3, maxHp: -4, heal: 5 },
      leg_splint: { attack: -2, maxHp: 0, heal: 4 },
      knuckle_wrap: { attack: -2, maxHp: 0, heal: 3 },
      bandaged_eye: { attack: -2, maxHp: 0, heal: 3 },
    };
    assert.equal(ARENA_WOUNDS.length, 8, 'the wound catalog holds eight wounds');
    for (const [id, exp] of Object.entries(expected)) {
      const def = getArenaWound(id);
      assert.ok(def, `${id} exists`);
      assert.equal(def.attackMod, exp.attack, `${id} attack`);
      assert.equal(def.maxHpMod, exp.maxHp, `${id} max HP`);
      assert.equal(def.healCycles, exp.heal, `${id} heal cycles`);
    }
    assert.equal(ARENA_WOUND_CHANCE, 35);
    assert.equal(ARENA_WOUND_DEFEAT_CHANCE, 55);
    assert.equal(ARENA_WOUND_MAX_ACTIVE, 2);
    assert.equal(ARENA_WOUND_TREAT_COST, 30);

    const campaign = { ...base, cycle: 5, dinarii: 100 };
    const fighters = [
      {
        fighterKey: 'beast:beast_molossian_hound',
        unitId: 'pet_beast_molossian_hound',
        name: 'Brutus',
        survived: true,
      },
    ];
    const fresh = planArenaWounds(campaign, fighters, true);
    assert.equal(fresh.length, 1, 'a victory always leaves one mark');
    assert.deepEqual(planArenaWounds(campaign, fighters, true), fresh, 'deterministic');
    const wounded = applyArenaWounds(campaign, { victory: true, arenaFighters: fighters } as never);
    assert.equal(wounded.arenaWounds?.length, 1);
    assert.equal(planArenaWounds(wounded, fighters, true).length, 0, 'same cycle is idempotent');
    assert.equal(applyArenaWounds(campaign, { victory: true } as never), campaign, 'no fighter report, no wound');
    const treated = treatArenaWounds(wounded, 'beast:beast_molossian_hound');
    assert.equal(treated.ok, true);
    assert.equal(treated.cost, 30);
    assert.equal(treated.state.arenaWounds?.length, 0);
    assert.equal(treated.state.dinarii, 70);
    const wound = wounded.arenaWounds![0];
    assert.equal(tickArenaWounds({ ...wounded, cycle: wound.healOnCycle }).arenaWounds?.length, 0);
    assert.equal(
      normalizeArenaWounds([
        wound,
        { woundId: 'bogus', fighterKey: 'x', fighterName: 'x', gainedCycle: 1, healOnCycle: 2 },
      ]).length,
      1,
      'the save normalizer drops unknown wound ids'
    );

    assert.match(source('src/game/fighterProgression.ts'), /arenaWoundModifiersForFighter\(campaign, kind, id\)/);
    assert.match(source('src/game/strategyEngine.ts'), /applyArenaWounds\(withFallenRemoved, outcome\)/);
    assert.match(source('src/game/strategyEngine.ts'), /tickArenaWounds\(afterCycle\)/);
    assert.match(source('src/game/saveSystem.ts'), /arenaWounds: \(value\) => normalizeArenaWounds\(value\)/);
    assert.match(source('src/components/CombatArena3D.tsx'), /attachArenaWound\(rig, arenaWound\.wound\.woundId\)/);
    assert.match(source('src/components/CombatArena3D.tsx'), /data-wound=\{railWound\?\.wound\.woundId \?\? 'none'\}/);
    assert.match(source('src/components/CombatArena3D.tsx'), /data-testid="arena-fighter-wound"/);
    assert.match(source('src/components/PolityView.tsx'), /data-testid="arena-wound-list"/);
    assert.match(source('src/components/PolityView.tsx'), /onTreatArenaWounds\(wound\.fighterKey\)/);
    assert.match(source('src/components/scene3d/arenaWoundProps.ts'), /const WOUND_PREFIX = 'arena_wound_'/);
    assert.match(source('src/game/arenaWounds.ts'), /ARENA_WOUND_TREAT_COST = 30/);
    assert.match(doc, /The Sand Remembers — arena wounds \(Wave 30\)/);
  },
  'arena-roll-of-honour': (doc) => {
    const base = createInitialCampaign({
      name: 'Valerius Corvus',
      gender: 'male',
      roleId: 'arbitrator',
      companionId: 'sentinel',
      sigilId: 'aquila',
      traitIds: ['silver_tongued', 'ascetic_jurist'],
    });
    const petKey = 'beast:beast_molossian_hound';
    const petUnit = 'pet_beast_molossian_hound';
    const championCareer = {
      fighterKey: petKey,
      name: 'Brutus',
      bouts: 6,
      wins: 5,
      currentStreak: 3,
      bestStreak: 3,
      lastBoutCycle: 2,
    };
    const champion = { ...base, arenaCareers: { [petKey]: championCareer } };
    assert.deepEqual(ARENA_EPITHETS.map((e) => e.id), [
      'crowd_own',
      'unbroken',
      'veteran',
      'shamed',
      'jester',
      'scarred',
      'blooded',
    ]);
    assert.equal(ARENA_EPITHET_CROWD_WINS, 5);
    assert.equal(ARENA_EPITHET_STREAK, 3);
    assert.equal(ARENA_EPITHET_VETERAN_BOUTS, 8);
    assert.equal(ARENA_LEGEND_BOARD_SIZE, 5);
    assert.equal(arenaTitleForFighter(champion, petKey)?.id, 'crowd_own');
    assert.equal(arenaTitleForUnit(champion, petUnit)?.id, 'crowd_own');
    assert.equal(arenaTitleForUnit(champion, 'hero'), null);

    const shamed = {
      ...base,
      arenaWeaponLoadouts: { [petKey]: 'diaper_of_shame' as const },
    };
    assert.deepEqual(
      arenaEpithetsForFighter(shamed, petKey).map((e) => e.id),
      ['shamed', 'jester'],
      'humiliation gear outranks comical gear before any career epithet'
    );
    const jester = {
      ...base,
      arenaWeaponLoadouts: { [petKey]: 'rubber_chicken' as const },
    };
    assert.equal(arenaTitleForFighter(jester, petKey)?.id, 'jester');
    const wounded = {
      ...base,
      arenaWounds: [
        { woundId: 'split_brow' as const, fighterKey: petKey, fighterName: 'Brutus', gainedCycle: 1, healOnCycle: 4 },
      ],
    };
    assert.equal(arenaTitleForFighter(wounded, petKey)?.id, 'scarred');

    const recorded = recordArenaCareers(
      { ...base, cycle: 4, arenaCareers: { [petKey]: { ...championCareer, bouts: 1, wins: 1, currentStreak: 1, bestStreak: 1, lastBoutCycle: 4 } } },
      {
        victory: true,
        arenaFighters: [{ fighterKey: petKey, unitId: petUnit, name: 'Brutus', survived: true }],
      } as never
    );
    assert.equal(recorded.arenaCareers?.[petKey].bouts, 2);
    assert.equal(recorded.arenaCareers?.[petKey].wins, 2);
    assert.equal(recorded.arenaCareers?.[petKey].bestStreak, 2);
    assert.equal(recorded.arenaCareers?.[petKey].lastBoutCycle, 4);
    const lost = recordArenaCareers(recorded, {
      victory: false,
      arenaFighters: [{ fighterKey: petKey, unitId: petUnit, name: 'Brutus', survived: true }],
    } as never);
    assert.equal(lost.arenaCareers?.[petKey].currentStreak, 0);
    assert.equal(lost.arenaCareers?.[petKey].bestStreak, 2, 'best streak survives a defeat');

    const limited = normalizeArenaCareers({ [petKey]: { ...championCareer, wins: 99, bouts: 2 } });
    assert.equal(limited[petKey].wins, 2, 'wins clamp to bouts');

    const board = arenaLegendBoard({
      ...champion,
      arenaCareers: {
        [petKey]: championCareer,
        'slave:s1': {
          fighterKey: 'slave:s1',
          name: 'Daga',
          bouts: 2,
          wins: 1,
          currentStreak: 1,
          bestStreak: 1,
          lastBoutCycle: 2,
        },
      },
    });
    assert.equal(board.length, 2);
    assert.equal(board[0].career.fighterKey, petKey);
    assert.equal(board[0].title?.id, 'crowd_own');
    assert.equal(board[1].title?.id, 'blooded');
    assert.equal(board[1].career.wins, 1);

    assert.match(source('src/game/strategyEngine.ts'), /recordArenaCareers\(withWounds, outcome\)/);
    assert.match(source('src/game/saveSystem.ts'), /arenaCareers: \(value\) => normalizeArenaCareers\(value\)/);
    assert.match(source('src/components/CombatArena3D.tsx'), /data-epithet=\{railTitle\?\.id \?\? rivalTitle\?\.id \?\? 'none'\}/);
    assert.match(source('src/components/CombatArena3D.tsx'), /data-testid="arena-fighter-epithet"/);
    assert.match(source('src/components/CombatArena3D.tsx'), /arenaTitleForUnit\(campaign, unit\.id\)/);
    assert.match(source('src/components/PolityView.tsx'), /data-testid="arena-roll-of-honour"/);
    assert.match(source('src/components/PolityView.tsx'), /arena-career-\$\{career\.fighterKey\}/);
    assert.match(source('src/game/arenaHonour.ts'), /ARENA_CAREER_LIMIT = 64/);
    assert.match(doc, /### The Roll of Honour — arena careers & epithets \(Wave 33\)/);
    assert.ok(doc.includes("| **the Crowd's Own** | `crowd_own` | `5` arena victories |"));
  },
  'arena-epithet-boons': (doc) => {
    const base = createInitialCampaign({
      name: 'Valerius Corvus',
      gender: 'male',
      roleId: 'arbitrator',
      companionId: 'sentinel',
      sigilId: 'aquila',
      traitIds: ['silver_tongued', 'ascetic_jurist'],
    });
    const petKey = 'beast:beast_molossian_hound';
    const petId = 'beast_molossian_hound';
    const petUnit = 'pet_beast_molossian_hound';
    const expected: Record<string, { attack: number; maxHp: number; spectacle: number; fervor: number; bloodlust: number }> = {
      crowd_own: { attack: 0, maxHp: 0, spectacle: 3, fervor: 6, bloodlust: 0 },
      unbroken: { attack: 2, maxHp: 0, spectacle: 0, fervor: 0, bloodlust: 0 },
      veteran: { attack: 0, maxHp: 4, spectacle: 0, fervor: 2, bloodlust: 0 },
      shamed: { attack: 0, maxHp: 0, spectacle: 4, fervor: 0, bloodlust: 3 },
      jester: { attack: 0, maxHp: 0, spectacle: 2, fervor: 4, bloodlust: 0 },
      scarred: { attack: 1, maxHp: 0, spectacle: 2, fervor: 2, bloodlust: 0 },
      blooded: { attack: 1, maxHp: 0, spectacle: 1, fervor: 0, bloodlust: 0 },
    };
    assert.deepEqual(Object.keys(ARENA_EPITHET_BOONS).sort(), Object.keys(expected).sort());
    for (const [id, exp] of Object.entries(expected)) {
      assert.deepEqual(getArenaEpithetBoon(id), exp, `${id} boon`);
    }
    assert.equal(arenaEpithetBoonLabel(getArenaEpithetBoon('crowd_own')), '+3 spectacle, +6 fervor');

    const champion = {
      ...base,
      arenaCareers: {
        [petKey]: {
          fighterKey: petKey,
          name: 'Brutus',
          bouts: 6,
          wins: 5,
          currentStreak: 3,
          bestStreak: 3,
          lastBoutCycle: 1,
        },
      },
    };
    assert.deepEqual(arenaEpithetBoonForKey(champion, petKey), expected.crowd_own);
    // Only the current byname applies: chicken + a single win is the Jester, not also Blooded.
    const jester = {
      ...base,
      arenaWeaponLoadouts: { [petKey]: 'rubber_chicken' as const },
      arenaCareers: {
        [petKey]: {
          fighterKey: petKey,
          name: 'Brutus',
          bouts: 1,
          wins: 1,
          currentStreak: 1,
          bestStreak: 1,
          lastBoutCycle: 1,
        },
      },
    };
    assert.deepEqual(arenaEpithetBoonForFighter(jester, 'beast', petId), expected.jester);

    const plainStats = getFighterCombatStats(base, 'beast', petId)!;
    assert.deepEqual(getFighterCombatStats(champion, 'beast', petId), plainStats, "the Crowd's Own has no stat boon");
    const unbroken = {
      ...base,
      arenaCareers: {
        [petKey]: {
          fighterKey: petKey,
          name: 'Brutus',
          bouts: 3,
          wins: 3,
          currentStreak: 3,
          bestStreak: 3,
          lastBoutCycle: 1,
        },
      },
    };
    assert.equal(getFighterCombatStats(unbroken, 'beast', petId)!.attack, plainStats.attack + 2);

    const combat = createCombatEncounter(base.nations[0], 'gladiator_games', base);
    const victoryBout = { ...combat, phase: 'victory' as const, turn: 8, enemiesDefeated: 2 };
    const plainGrade = gradeBout({ combat: victoryBout, campaign: base, events: [], interventions: [] });
    const championGrade = gradeBout({
      combat: victoryBout,
      campaign: champion,
      events: [],
      interventions: [],
    });
    assert.ok(
      championGrade.spectacle > plainGrade.spectacle,
      `the Crowd's Own boon should lift the grade (${plainGrade.spectacle} → ${championGrade.spectacle})`
    );
    const plainCrowd = createCrowd(base);
    const championCrowd = createCrowd(champion, undefined, combat);
    assert.equal(championCrowd.fervor, plainCrowd.fervor + 6);
    const summary = arenaBoonSummaryForCombat(champion, combat);
    assert.equal(summary.spectacle, 3);
    assert.equal(summary.fervor, 6);
    assert.equal(arenaBoonSummaryForCombat(base, combat).spectacle, 0);

    assert.match(source('src/game/fighterProgression.ts'), /arenaEpithetBoonForFighter\(campaign, kind, id\)/);
    assert.match(source('src/game/spectacleGrade.ts'), /arenaBoonSummaryForCombat\(campaign, combat, card\)/);
    assert.match(source('src/game/spectacleGrade.ts'), /const boonSpectacle = clamp\(Math\.min\(12, boonSummary\.spectacle\), 0, 12\)/);
    assert.match(source('src/game/crowdMoodEngine.ts'), /Math\.min\(10, boons\.fervor\)/);
    assert.match(source('src/game/crowdMoodEngine.ts'), /Math\.min\(8, boons\.bloodlust\)/);
    assert.match(source('src/components/PolityView.tsx'), /data-testid=\{`arena-boon-\$\{career\.fighterKey\}`\}/);
    assert.match(doc, /\*\*Bynames with teeth \(Wave 35\)\.\*\*/);
  },
  'arena-rivals-dossier': (doc) => {
    const base = createInitialCampaign({
      name: 'Valerius Corvus',
      gender: 'male',
      roleId: 'arbitrator',
      companionId: 'sentinel',
      sigilId: 'aquila',
      traitIds: ['silver_tongued', 'ascetic_jurist'],
    });
    const murmillo = 'Murmillo Arena Champion';
    const murmilloKey = arenaRivalKeyForName(murmillo);
    assert.equal(murmilloKey, 'foe:murmillo-arena-champion');
    assert.equal(arenaRivalKeyForName('Retiarius Trident-Master'), 'foe:retiarius-trident-master');
    assert.equal(arenaRivalKeyForName('Caspian Arena Lion'), 'foe:caspian-arena-lion');
    assert.deepEqual(ARENA_RIVAL_TITLES.map((t) => t.id), [
      'scourge',
      'house_breaker',
      'unfallen',
      'blooded',
      'fallen',
    ]);
    assert.deepEqual(getArenaRivalBoon('scourge'), { attack: 3, maxHp: 0 });
    assert.deepEqual(getArenaRivalBoon('house_breaker'), { attack: 2, maxHp: 0 });
    assert.deepEqual(getArenaRivalBoon('unfallen'), { attack: 0, maxHp: 4 });
    assert.deepEqual(getArenaRivalBoon('blooded'), { attack: 1, maxHp: 0 });
    assert.deepEqual(getArenaRivalBoon('fallen'), { attack: 0, maxHp: 0 });

    let campaign = base;
    for (let i = 0; i < 5; i += 1) {
      campaign = recordArenaRivals(
        { ...campaign, cycle: base.cycle + i },
        {
          victory: false,
          arenaFoes: [{ fighterKey: murmilloKey, unitId: 'enemy_murmillo', name: murmillo, survived: true }],
        } as never
      );
    }
    assert.equal(campaign.arenaRivals?.[murmilloKey].wins, 5);
    assert.equal(arenaRivalTitleForName(campaign, murmillo)?.id, 'scourge');
    assert.deepEqual(arenaRivalBoonForName(campaign, murmillo), { attack: 3, maxHp: 0 });

    const plainCombat = startArenaShow(
      createCombatEncounter(base.nations[0], 'gladiator_games', base),
      base
    );
    const rivalCombat = startArenaShow(
      createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign),
      campaign
    );
    const plainMurmillo = plainCombat.units.find((u) => u.name === murmillo)!;
    const rivalMurmillo = rivalCombat.units.find((u) => u.name === murmillo)!;
    assert.equal(rivalMurmillo.attack, plainMurmillo.attack + 3, 'the Scourge boon reaches the enemy unit');
    assert.equal(plainCombat.units.find((u) => u.name === murmillo)?.attack, plainMurmillo.attack, 'the catalog stays fresh');

    const board = arenaRivalBoard(campaign);
    assert.equal(board[0].record.foeKey, murmilloKey);
    assert.equal(board[0].title?.id, 'scourge');
    const bad = normalizeArenaRivals({
      [murmilloKey]: {
        foeKey: murmilloKey,
        name: murmillo,
        bouts: 1,
        wins: 9,
        losses: 9,
        currentStreak: 9,
        bestStreak: 9,
        lastBoutCycle: 1,
      },
    });
    assert.equal(bad[murmilloKey].wins, 1, 'wins clamp to bouts');
    assert.equal(bad[murmilloKey].losses, 0);

    const settledOutcome = buildCombatOutcome(
      {
        ...plainCombat,
        phase: 'victory',
        units: plainCombat.units.map((u) => (u.faction === 'enemy' ? { ...u, hp: 0 } : u)),
      },
      base
    );
    assert.ok((settledOutcome.arenaFoes?.length ?? 0) > 0, 'the outcome reports the foes');
    assert.ok(settledOutcome.arenaFoes?.every((f) => f.survived === false));

    assert.match(source('src/game/combatEngine.ts'), /arenaRivalBoonForName\(campaign, foe\.name\)/);
    assert.match(source('src/game/combatEngine.ts'), /arenaRivalKeyForName\(unit\.name\)/);
    assert.match(source('src/game/strategyEngine.ts'), /recordArenaRivals\(withCareers, outcome\)/);
    assert.match(source('src/game/saveSystem.ts'), /arenaRivals: \(value\) => normalizeArenaRivals\(value\)/);
    assert.match(source('src/components/CombatArena3D.tsx'), /data-epithet=\{railTitle\?\.id \?\? rivalTitle\?\.id \?\? 'none'\}/);
    assert.match(source('src/components/CombatArena3D.tsx'), /data-testid="arena-rival-epithet"/);
    assert.match(source('src/components/CombatArena3D.tsx'), /arenaRivalTitleForName\(campaign, unit\.name\)/);
    assert.match(source('src/components/PolityView.tsx'), /data-testid="arena-rivals"/);
    assert.match(source('src/components/PolityView.tsx'), /arena-rival-\$\{record\.foeKey\}/);
    assert.match(source('src/game/arenaFoes.ts'), /ARENA_RIVAL_LIMIT = 64/);
    assert.match(doc, /### The Rivals' Dossier — named champions of the sand \(Wave 36\)/);
    assert.ok(doc.includes("| **the Scourge of the House** | `scourge` | `5` wins against the house |"));
  },
  'arena-rivals-true-names': (doc) => {
    // ── Canonical champion table and display aliases ────────────────────────
    assert.deepEqual(
      ARENA_RIVAL_CHAMPIONS.map((champion) => [champion.key, champion.name, [...champion.aliases]]),
      [
        ['foe:murmillo-arena-champion', 'Murmillo Arena Champion', ['Murmillo Champion']],
        ['foe:retiarius-trident-master', 'Retiarius Trident-Master', ['The Retiarius']],
        ['foe:caspian-arena-lion', 'Caspian Arena Lion', ['Wild Caspian Lion']],
        ['foe:the-executor', 'The Executor', []],
        ['foe:barbarian-champion', 'Barbarian Champion', []],
      ],
      'the canonical champion table matches the guide'
    );
    for (const [alias, key, canonical] of [
      ['Murmillo Champion', 'foe:murmillo-arena-champion', 'Murmillo Arena Champion'],
      ['The Retiarius', 'foe:retiarius-trident-master', 'Retiarius Trident-Master'],
      ['Wild Caspian Lion', 'foe:caspian-arena-lion', 'Caspian Arena Lion'],
      ['  THE RETIARIUS  ', 'foe:retiarius-trident-master', 'Retiarius Trident-Master'],
      ['Murmillo Arena Champion', 'foe:murmillo-arena-champion', 'Murmillo Arena Champion'],
      ['The Executor', 'foe:the-executor', 'The Executor'],
      ['Barbarian Champion', 'foe:barbarian-champion', 'Barbarian Champion'],
    ] as const) {
      assert.equal(arenaRivalKeyForName(alias), key, `${alias} resolves to ${key}`);
      assert.equal(arenaRivalCanonicalName(alias), canonical, `${alias} canonicalizes to ${canonical}`);
    }
    assert.equal(arenaRivalKeyForName('Elite Guard'), 'foe:elite-guard', 'unknown names keep their own slug');
    assert.equal(arenaRivalCanonicalName('  Elite Guard  '), 'Elite Guard');
    assert.equal(arenaRivalKeyForName(''), 'foe:unknown');
    assert.equal(arenaRivalCanonicalName(''), 'Unknown Champion');

    // ── Champion policy: name alias or roleTag champion; stock non-champions never ──
    assert.equal(isArenaRivalChampionUnit({ name: 'Lucius the Challenger', roleTag: 'champion' }), true);
    assert.equal(isArenaRivalChampionUnit({ name: 'Drusa Vell', roleTag: 'Rival Champion' }), true);
    assert.equal(isArenaRivalChampionUnit({ name: 'Drusa Vell', roleTag: 'Gladiator Rival Champion' }), true);
    assert.equal(isArenaRivalChampionUnit({ name: 'The Retiarius', roleTag: 'Net & Trident Gladiator' }), true);
    assert.equal(isArenaRivalChampionUnit({ name: 'Elite Guard', roleTag: 'Roman Heavy Gladiator' }), false);
    assert.equal(isArenaRivalChampionUnit(null), false);
    assert.equal(isArenaRivalChampionUnit(undefined), false);
    assert.equal(isArenaRivalChampionUnit({}), false);
    assert.deepEqual([...ARENA_NON_CHAMPION_NAMES], [
      'Starved Arena Wolf',
      'Ravenous Dire Wolf',
      'Starved Cockerel',
      'Battle-Fed Rooster',
      'Rival Captive',
      'Mädchen Cadet',
      'Chimeric Arena Horror',
    ]);
    for (const name of ARENA_NON_CHAMPION_NAMES) {
      assert.equal(isArenaRivalChampionName(name), false, `${name} is not a stock champion`);
      assert.equal(isArenaRivalChampionUnit({ name, roleTag: 'Spectacle Performer' }), false);
    }

    const base = createInitialCampaign({
      name: 'Valerius Corvus',
      gender: 'male',
      roleId: 'arbitrator',
      companionId: 'sentinel',
      sigilId: 'aquila',
      traitIds: ['silver_tongued', 'ascetic_jurist'],
    });
    const murmilloKey = 'foe:murmillo-arena-champion';
    const retiariusKey = 'foe:retiarius-trident-master';
    const lionKey = 'foe:caspian-arena-lion';

    // ── champion-only arenaFoes incl. roleTag-champion branded rivals ──────
    const plainCombat = createCombatEncounter(base.nations[0], 'gladiator_games', base);
    const plainOutcome = buildCombatOutcome(plainCombat, base);
    assert.deepEqual(
      (plainOutcome.arenaFoes ?? []).map((foe) => [foe.name, foe.fighterKey]),
      [
        ['Murmillo Arena Champion', murmilloKey],
        ['Retiarius Trident-Master', retiariusKey],
        ['Caspian Arena Lion', lionKey],
      ],
      'a plain card reports only its three stock champions under canonical keys'
    );
    assert.ok(
      (plainOutcome.arenaFoes ?? []).every((foe) => isArenaRivalChampionUnit({ name: foe.name })),
      'every reported foe is a champion'
    );

    const courtName = 'Lucius the Challenger';
    const court = brandChallengerChampion(
      createCombatEncounter(base.nations[0], 'gladiator_games', base),
      courtName
    );
    assert.equal(isArenaRivalChampionUnit(court.units.find((u) => u.name === courtName)), true, 'a branded challenger is a champion via roleTag');
    const courtOutcome = buildCombatOutcome(court, base);
    assert.ok(
      (courtOutcome.arenaFoes ?? []).some((foe) => foe.name === courtName && foe.fighterKey === 'foe:lucius-the-challenger'),
      'the Champion’s Court rival is reported under its final name'
    );
    assert.equal(
      (courtOutcome.arenaFoes ?? []).some((foe) => foe.fighterKey === murmilloKey),
      false,
      'the branded-over stock Murmillo is not double-counted'
    );
    const courtRecorded = recordArenaRivals(base, courtOutcome);
    assert.equal(courtRecorded.arenaRivals?.['foe:lucius-the-challenger']?.bouts, 1);
    assert.equal(courtRecorded.arenaRivals?.[murmilloKey], undefined);

    const magniCampaign = { ...base, cycle: 7 };
    const magniRival = { ...buildRivalRoster(magniCampaign)[0], name: 'Drusa Vell' };
    const magni = brandGladiatorRival(
      createCombatEncounter(magniCampaign.nations[0], 'gladiator_games', magniCampaign),
      magniRival,
      false
    );
    const magniOutcome = buildCombatOutcome(magni, magniCampaign);
    assert.ok(
      (magniOutcome.arenaFoes ?? []).some((foe) => foe.name === 'Drusa Vell' && foe.fighterKey === 'foe:drusa-vell'),
      'the Ludus Magni Rival Champion roleTag keeps a branded rival in arenaFoes'
    );
    assert.equal((magniOutcome.arenaFoes ?? []).some((foe) => foe.fighterKey === murmilloKey), false);

    const chickenCombat = createCombatEncounter(base.nations[0], 'gladiator_games', base, {
      spectator: true,
      spectatorBout: {
        category: 'poultry_spectacle',
        fighter: { kind: 'asylum', id: 'inmate_parity', name: 'Inmate Parity' },
      } as never,
    });
    assert.deepEqual(buildCombatOutcome(chickenCombat, base).arenaFoes ?? [], [], 'a championless card reports no arenaFoes');
    assert.equal(
      recordArenaRivals({ ...base, cycle: 4 }, buildCombatOutcome(chickenCombat, base)).arenaRivals,
      undefined,
      'a championless card leaves the rivals untouched'
    );

    // ── duplicate namesakes: one bout, survived = OR, order-independent ─────
    const namesake = (
      victory: boolean,
      reports: Array<[string, boolean]>
    ) =>
      recordArenaRivals(base, {
        victory,
        arenaFoes: reports.map(([name, survived], index) => ({
          fighterKey: `raw-${index}`,
          unitId: `unit_${index}`,
          name,
          survived,
        })),
      } as never).arenaRivals?.[lionKey];
    const lossLiveFirst = namesake(false, [
      ['Caspian Arena Lion', true],
      ['Wild Caspian Lion', false],
    ]);
    const lossDeadFirst = namesake(false, [
      ['Wild Caspian Lion', false],
      ['Caspian Arena Lion', true],
    ]);
    assert.deepEqual(lossLiveFirst, lossDeadFirst, 'report order never flips the namesake result');
    assert.equal(lossLiveFirst?.bouts, 1, 'duplicate namesakes are one bout');
    assert.equal(lossLiveFirst?.wins, 1, 'a surviving namesake wins the bout for the rival');
    assert.equal(lossLiveFirst?.losses, 0);
    assert.equal(lossLiveFirst?.currentStreak, 1);
    const winWithSurvivor = namesake(true, [
      ['Caspian Arena Lion', false],
      ['Wild Caspian Lion', true],
    ]);
    assert.equal(winWithSurvivor?.bouts, 1);
    assert.equal(winWithSurvivor?.wins, 0);
    assert.equal(winWithSurvivor?.losses, 0, 'a surviving namesake saves the rival from a loss on a house win');
    const winAllDead = namesake(true, [
      ['Caspian Arena Lion', false],
      ['Wild Caspian Lion', false],
    ]);
    assert.equal(winAllDead?.bouts, 1);
    assert.equal(winAllDead?.losses, 1);
    assert.equal(winAllDead?.wins, 0);

    // ── legacy alias-keyed record folds into the canonical rival on settle ──
    const legacy: CampaignState = {
      ...base,
      cycle: 9,
      arenaRivals: {
        'foe:the-retiarius': {
          foeKey: 'foe:the-retiarius',
          name: 'The Retiarius',
          bouts: 3,
          wins: 2,
          losses: 1,
          currentStreak: 0,
          bestStreak: 2,
          lastBoutCycle: 4,
        },
      },
    };
    const folded = recordArenaRivals(legacy, {
      victory: true,
      arenaFoes: [{ fighterKey: 'foe:the-retiarius', unitId: 'u1', name: 'The Retiarius', survived: false }],
    } as never);
    assert.deepEqual(Object.keys(folded.arenaRivals ?? {}), [retiariusKey], 'legacy alias key folds into the canonical key');
    assert.equal(folded.arenaRivals?.[retiariusKey].foeKey, retiariusKey);
    assert.equal(folded.arenaRivals?.[retiariusKey].name, 'Retiarius Trident-Master');
    assert.equal(folded.arenaRivals?.['foe:the-retiarius'], undefined);
    assert.equal(folded.arenaRivals?.[retiariusKey].bouts, 4);
    assert.equal(folded.arenaRivals?.[retiariusKey].wins, 2);
    assert.equal(folded.arenaRivals?.[retiariusKey].losses, 2);
    assert.equal(folded.arenaRivals?.[retiariusKey].lastBoutCycle, 9);

    // ── normalizeArenaRivals: alias merge + stock non-champion drop ─────────
    const record = (
      foeKey: string,
      name: string,
      bouts: number,
      wins: number,
      losses: number,
      currentStreak: number,
      bestStreak: number,
      lastBoutCycle: number
    ) => ({ foeKey, name, bouts, wins, losses, currentStreak, bestStreak, lastBoutCycle });
    const olderAlias = record('foe:the-retiarius', 'The Retiarius', 4, 2, 2, 0, 2, 3);
    const newerCanonical = record(retiariusKey, 'Retiarius Trident-Master', 3, 3, 0, 3, 3, 7);
    for (const entries of [[olderAlias, newerCanonical], [newerCanonical, olderAlias]]) {
      const raw: Record<string, unknown> = {};
      for (const entry of entries) raw[entry.foeKey] = entry;
      const merged = normalizeArenaRivals(raw);
      assert.deepEqual(Object.keys(merged), [retiariusKey], 'aliases merge into one canonical key');
      assert.equal(merged[retiariusKey].name, 'Retiarius Trident-Master');
      assert.equal(merged[retiariusKey].bouts, 7, 'bouts sum on merge');
      assert.equal(merged[retiariusKey].wins, 5, 'wins sum on merge');
      assert.equal(merged[retiariusKey].losses, 2, 'losses sum on merge');
      assert.equal(merged[retiariusKey].bestStreak, 3, 'best streak is the max');
      assert.equal(merged[retiariusKey].currentStreak, 3, 'current streak comes from the newer lastBoutCycle');
      assert.equal(merged[retiariusKey].lastBoutCycle, 7, 'last bout cycle is the newest');
    }
    const keyOnly = normalizeArenaRivals({
      'foe:the-retiarius': { bouts: 2, wins: 1, losses: 1, bestStreak: 1, lastBoutCycle: 4 },
    });
    assert.deepEqual(Object.keys(keyOnly), [retiariusKey], 'a legacy key-only record resolves through its key slug');
    assert.equal(keyOnly[retiariusKey].name, 'Retiarius Trident-Master');
    assert.equal(keyOnly[retiariusKey].wins, 1);
    const stockAndAliases = normalizeArenaRivals({
      'foe:starved-cockerel': { bouts: 3, wins: 3 },
      'foe:rival-captive': { bouts: 5, wins: 5 },
      'legacy:wolf': record('legacy:wolf', 'Starved Arena Wolf', 4, 4, 0, 4, 4, 9),
      'foe:mädchen-cadet': { name: 'Mädchen Cadet', bouts: 2, wins: 2 },
      'foe:wild-caspian-lion': record('foe:wild-caspian-lion', 'Wild Caspian Lion', 2, 1, 1, 0, 1, 5),
      [murmilloKey]: record(murmilloKey, 'Murmillo Arena Champion', 3, 2, 1, 1, 2, 6),
    });
    assert.deepEqual(Object.keys(stockAndAliases).sort(), [lionKey, murmilloKey].sort(), 'stock non-champions drop by name or legacy key');
    assert.equal(stockAndAliases[lionKey].name, 'Caspian Arena Lion', 'an alias record merges into the canonical lion');
    assert.equal(stockAndAliases[lionKey].bouts, 2);

    // ── the 64 cap: strongest kept (wins -> bouts -> best streak -> last bout -> insertion) ──
    assert.equal(ARENA_RIVAL_LIMIT, 64);
    const seventy: Record<string, unknown> = {};
    for (let i = 0; i < 70; i += 1) {
      seventy[`foe:rival-${i}`] = record(`foe:rival-${i}`, `Rival ${i}`, i, i, 0, 0, i, 1);
    }
    const capped = normalizeArenaRivals(seventy);
    assert.equal(Object.keys(capped).length, 64, 'normalizeArenaRivals keeps 64 records');
    for (let i = 0; i < 6; i += 1) {
      assert.equal(capped[`foe:rival-${i}`], undefined, `weak oldest rival-${i} is evicted`);
    }
    assert.ok(capped['foe:rival-6'] && capped['foe:rival-69'], 'the 64 strongest survive, not the 64 oldest');
    const ranked = normalizeArenaRivals({
      'foe:cand-x': record('foe:cand-x', 'Candidate X', 5, 5, 0, 0, 5, 1),
      'foe:cand-w': record('foe:cand-w', 'Candidate W', 8, 4, 4, 0, 4, 3),
      'foe:cand-y': record('foe:cand-y', 'Candidate Y', 8, 4, 4, 0, 4, 1),
      'foe:cand-v': record('foe:cand-v', 'Candidate V', 8, 4, 4, 0, 3, 9),
      'foe:cand-z': record('foe:cand-z', 'Candidate Z', 6, 4, 2, 0, 4, 5),
    });
    assert.deepEqual(
      Object.keys(ranked),
      ['foe:cand-x', 'foe:cand-w', 'foe:cand-y', 'foe:cand-v', 'foe:cand-z'],
      'ranking is wins, then bouts, then best streak, then last bout, then insertion order'
    );
    const recordCap: Record<string, ArenaRivalRecord> = {};
    for (let i = 0; i < 63; i += 1) {
      recordCap[`foe:strong-${i}`] = record(`foe:strong-${i}`, `Strong Rival ${i}`, 10, 9, 1, 0, 9, 1);
    }
    recordCap['foe:weak'] = record('foe:weak', 'Weak Rival', 1, 0, 1, 0, 0, 1);
    const settledCap = recordArenaRivals(
      { ...base, cycle: 10, arenaRivals: recordCap },
      {
        victory: false,
        arenaFoes: [{ fighterKey: 'foe:newcomer', unitId: 'u1', name: 'Newcomer', survived: true }],
      } as never
    );
    const cappedOut = settledCap.arenaRivals ?? {};
    assert.equal(Object.keys(cappedOut).length, 64, 'recordArenaRivals caps at 64');
    assert.equal(cappedOut['foe:newcomer']?.wins, 1, 'the winning newcomer takes the weakest seat');
    assert.equal(cappedOut['foe:weak'], undefined, 'recordArenaRivals evicts the weakest rival, not the newest');
    assert.equal(Object.keys(cappedOut)[0], 'foe:strong-0', 'the capped map is ordered strongest first');

    // ── corrupt crowd events are skipped, clean output unchanged ────────────
    const crowdCampaign = createInitialCampaign({
      name: 'Valerius Corvus',
      roleId: 'arbitrator',
      companionId: 'sentinel',
      sigilId: 'aquila',
    });
    const crowdCombat = createCombatEncounter(crowdCampaign.nations[0], 'gladiator_games', crowdCampaign, {
      spectator: true,
      spectatorBout: {
        category: 'poultry_spectacle',
        fighter: { kind: 'asylum', id: 'inmate_crowd_parity', name: 'Inmate Crowd Parity' },
      },
    });
    const narrative = (events: unknown[], interventions: unknown[]) =>
      ({
        combat: crowdCombat,
        campaign: crowdCampaign,
        events,
        interventions,
        card: crowdCombat.spectatorBout,
      }) as unknown as BoutNarrativeInput;
    const cleanCrowd = deriveCrowd(narrative([], []));
    for (const corrupt of [null, undefined, 0, 42, 'x', {}, [], { kind: undefined }, { kind: null }, { kind: 7 }]) {
      assert.doesNotThrow(() => deriveCrowd(narrative([corrupt], [corrupt])), `corrupt element ${String(corrupt)} never throws`);
      assert.deepEqual(
        deriveCrowd(narrative([corrupt], [corrupt])),
        cleanCrowd,
        `corrupt event/intervention element ${String(corrupt)} contributes nothing`
      );
    }
    const hit = { kind: 'hit', damage: 12 } as unknown as BoutNarrativeInput['events'][number];
    const cleanHit = deriveCrowd(narrative([hit], []));
    assert.deepEqual(
      deriveCrowd(narrative([null, hit, undefined, 'x', {}, { kind: 7 }, []], [null, undefined, {}, 'x'])),
      cleanHit,
      'readable events fold exactly as in the clean bout'
    );
    assert.notDeepEqual(cleanHit, cleanCrowd, 'the valid hit did move the meter');
    const missingArrays = deriveCrowd({ combat: crowdCombat, campaign: crowdCampaign } as unknown as BoutNarrativeInput);
    assert.deepEqual(missingArrays, createCrowd(crowdCampaign, undefined), 'missing events/interventions read as a clean seed');

    // ── source pins: owner + wiring ─────────────────────────────────────────
    const foesSource = source('src/game/arenaFoes.ts');
    assert.match(foesSource, /export const ARENA_RIVAL_LIMIT = 64/);
    assert.match(foesSource, /export const ARENA_RIVAL_CHAMPIONS: ReadonlyArray<ArenaRivalChampionDef> = \[/);
    assert.match(foesSource, /aliases: \['The Retiarius'\]/);
    assert.match(foesSource, /export function isArenaRivalChampionUnit\(/);
    assert.match(foesSource, /const keySlug = rawKey\.startsWith\('foe:'\) \? arenaRivalSlug\(rawKey\.slice\(4\)\) : '';/);
    assert.match(foesSource, /existing\.survived = existing\.survived \|\| survived;/);
    assert.match(foesSource, /function compareRivalStrength\(/);
    assert.match(foesSource, /const rivals: Record<string, ArenaRivalRecord> = \{ \.\.\.normalizeArenaRivals\(campaign\.arenaRivals \?\? \{\}\) \};/);
    const engineSource = source('src/game/combatEngine.ts');
    assert.match(engineSource, /isArenaRivalChampionUnit\(unit\)/);
    assert.match(engineSource, /arenaRivalKeyForName\(unit\.name\)/);
    const moodSource = source('src/game/crowdMoodEngine.ts');
    assert.match(moodSource, /Array\.isArray\(input\.events\) \? input\.events : \[\]/);
    assert.match(moodSource, /typeof \(event as CombatVisualEvent\)\.kind !== 'string'/);
    assert.match(moodSource, /Array\.isArray\(input\.interventions\) \? input\.interventions : \[\]/);
    assert.match(moodSource, /typeof kind !== 'string'\) continue;/);
    assert.match(doc, /### The Champions' True Names — one identity per rival \(Wave 42\)/);
    assert.ok(doc.includes("| **Retiarius Trident-Master** | `foe:retiarius-trident-master` | `The Retiarius` |"));
  },
  'arena-training-yard': (doc) => {
    const base = createInitialCampaign({
      name: 'Valerius Corvus',
      gender: 'male',
      roleId: 'arbitrator',
      companionId: 'sentinel',
      sigilId: 'aquila',
      traitIds: ['silver_tongued', 'ascetic_jurist'],
    });
    const petId = 'beast_molossian_hound';
    const petKey = `beast:${petId}`;
    assert.equal(arenaTrainingCost(1), 30);
    assert.equal(arenaTrainingCost(2), 40);
    assert.equal(arenaTrainingCost(3), 50);
    assert.equal(arenaTrainingCost(Number.NaN), 30);
    assert.equal(ARENA_TRAINING_XP, 40);
    assert.equal(ARENA_TRAINING_PER_CYCLE, 1);
    assert.equal(ARENA_TRAINING_LIMIT, 64);
    assert.equal(arenaTrainingKey('hybrid', petId), petKey);
    const options = arenaTrainingOptions(base);
    assert.equal(options.length, 1);
    assert.equal(options[0].fighterKey, petKey);
    assert.equal(options[0].cost, 30);
    assert.equal(options[0].xpGain, 40);
    assert.equal(options[0].trainedThisCycle, false);
    assert.deepEqual(getFighterXpProgress(base, 'beast', petId), { xp: 0, level: 1, nextLevelXp: 100 });

    const near = {
      ...base,
      dinarii: 500,
      pets: base.pets.map((p) => (p.id === petId ? { ...p, combatXp: 90, combatLevel: 1 } : p)),
    };
    const before = getFighterCombatStats(near, 'beast', petId)!;
    const trained = trainArenaFighter(near, petKey);
    assert.equal(trained.ok, true);
    assert.equal(trained.cost, 30);
    assert.equal(trained.xpGained, 40);
    assert.equal(trained.leveledUp, true);
    assert.equal(trained.level, 2);
    assert.equal(trained.state.dinarii, 470);
    assert.equal(trained.state.arenaTraining?.[petKey], near.cycle);
    const pet = trained.state.pets.find((p) => p.id === petId)!;
    assert.equal(pet.combatXp, 130);
    assert.equal(pet.combatLevel, 2);
    const after = getFighterCombatStats(trained.state, 'beast', petId)!;
    assert.equal(after.attack, before.attack + 3);
    assert.equal(after.maxHp, before.maxHp + 3);
    assert.match(trained.message, /level up/i);
    const again = trainArenaFighter(trained.state, petKey);
    assert.equal(again.ok, false);
    assert.equal(again.state, trained.state, 'a repeat session is refused untouched');
    assert.equal(trainArenaFighter({ ...trained.state, cycle: near.cycle + 1 }, petKey).ok, true);
    const poor = { ...base, dinarii: 10 };
    const refused = trainArenaFighter(poor, petKey);
    assert.equal(refused.ok, false);
    assert.equal(refused.state, poor);
    assert.deepEqual(normalizeArenaTraining({ [petKey]: 3, bad: -1, nope: 'x' }), { [petKey]: 3 });

    // Iteration 4 (RF-2): the bare call keeps the legacy 64 cap, but the
    // roster-aware normalizer drops orphans and never evicts a living
    // fighter's paid marker — so a roster above 64 cannot double-charge.
    const bulkSlave = (i: number) => ({
      id: `slave_bulk_${i}`,
      name: `Bulk ${i}`,
      gender: 'male',
      origin: 'Market',
      capturedCycle: 1,
      stats: { might: 1, agility: 1, intellect: 1, charisma: 1, cunning: 1, resilience: 1 },
      working: false,
      health: 80,
      workRate: 20,
      rations: 'full',
    } as unknown as NonNullable<typeof base.slaves>[number]);
    const largeMap: Record<string, number> = {};
    for (let i = 0; i < 70; i += 1) largeMap[`slave:slave_bulk_${i}`] = 4; // last cycle: none trained in cycle 5 yet
    largeMap['slave:gone'] = 4;
    largeMap['beast:not_owned'] = 5;
    const largeRoster = {
      ...base,
      cycle: 5,
      dinarii: 50000,
      slaves: Array.from({ length: 70 }, (_, i) => bulkSlave(i)),
      arenaTraining: largeMap,
    };
    const normalizedLarge = normalizeArenaTraining(largeMap, largeRoster);
    assert.equal(Object.keys(normalizedLarge).length, 70, 'every offered fighter marker survives a roster above 64');
    assert.equal(normalizedLarge['slave:slave_bulk_0'], 4);
    assert.equal(normalizedLarge['slave:slave_bulk_69'], 4);
    assert.equal('slave:gone' in normalizedLarge, false, 'orphan markers drop with a campaign');
    assert.equal('beast:not_owned' in normalizedLarge, false);
    assert.equal(Object.keys(normalizeArenaTraining(largeMap)).length, 64, 'a bare call keeps the legacy 64-entry cap');
    const lastSlaveKey = 'slave:slave_bulk_69';
    const trainedLarge = trainArenaFighter(largeRoster, lastSlaveKey);
    assert.equal(trainedLarge.ok, true);
    assert.equal(Object.keys(trainedLarge.state.arenaTraining ?? {}).length, 70, 'training writes without evicting any marker');
    assert.equal(trainedLarge.state.arenaTraining?.['slave:slave_bulk_0'], 4, 'the first living marker survives');
    assert.equal(trainedLarge.state.arenaTraining?.[lastSlaveKey], 5, 'the new marker is written for this cycle');
    const repeatLarge = trainArenaFighter(trainedLarge.state, lastSlaveKey);
    assert.equal(repeatLarge.ok, false, 'the 70th fighter cannot be trained twice in one cycle');
    assert.equal(repeatLarge.state, trainedLarge.state, 'the repeat refusal returns the state untouched');
    assert.equal(trainedLarge.state.dinarii, 50000 - trainedLarge.cost);
    assert.match(source('src/game/saveSystem.ts'), /arenaTraining: \(value, raw\) => normalizeArenaTraining\(value, raw\)/);
    assert.match(source('src/components/PolityView.tsx'), /data-testid="arena-training"/);
    assert.match(source('src/components/PolityView.tsx'), /arena-train-\$\{option\.fighterKey\}/);
    assert.match(source('src/components/PolityView.tsx'), /onTrainArenaFighter\(option\.fighterKey\)/);
    assert.match(source('src/App.tsx'), /trainArenaFighter\(prev, fighterKey\)/);
    assert.match(source('src/game/arenaTraining.ts'), /ARENA_TRAINING_XP = 40/);
    assert.match(doc, /### The Training Yard — invest coin in the Ludus \(Wave 37\)/);
    assert.ok(doc.includes('A session costs `30 DA` at Level 1, `+10 DA` per level above it'));
  },
  'arena-fallen-wall': (doc) => {
    const base = createInitialCampaign({
      name: 'Valerius Corvus',
      gender: 'male',
      roleId: 'arbitrator',
      companionId: 'sentinel',
      sigilId: 'aquila',
      traitIds: ['silver_tongued', 'ascetic_jurist'],
    });
    const petKey = 'beast:beast_molossian_hound';
    const campaign = {
      ...base,
      cycle: 5,
      arenaCareers: {
        [petKey]: {
          fighterKey: petKey,
          name: 'Brutus',
          bouts: 4,
          wins: 2,
          currentStreak: 1,
          bestStreak: 2,
          lastBoutCycle: 4,
        },
      },
    };
    const fallenOutcome = {
      victory: false,
      arenaFighters: [
        { fighterKey: petKey, unitId: 'pet_beast_molossian_hound', name: 'Brutus', survived: false },
        { fighterKey: 'slave:s1', unitId: 'slave_s1', name: 'Daga', survived: true },
      ],
    } as never;
    const next = recordArenaFallen(campaign, fallenOutcome);
    assert.deepEqual(next.arenaFallen, [
      {
        fighterKey: petKey,
        name: 'Brutus',
        byname: 'the Blooded',
        wins: 2,
        bouts: 4,
        bestStreak: 2,
        fellCycle: 5,
      },
    ]);
    assert.equal(recordArenaFallen(next, fallenOutcome), next, 'a repeat settlement never carves twice');
    assert.equal(ARENA_FALLEN_LIMIT, 24);
    assert.equal(ARENA_FALLEN_FERVOR_CAP, 5);
    const names = (count: number) =>
      Array.from({ length: count }, (_, i) => ({
        fighterKey: `slave:s${i}`,
        name: `S${i}`,
        byname: null,
        wins: 0,
        bouts: 1,
        bestStreak: 0,
        fellCycle: 5,
      }));
    assert.equal(arenaFallenFervor({ ...base, arenaFallen: names(3) }), 3);
    assert.equal(arenaFallenFervor({ ...base, arenaFallen: names(8) }), 5);
    const plainCrowd = createCrowd(base);
    assert.equal(
      createCrowd({ ...base, arenaFallen: names(3) }).fervor,
      plainCrowd.fervor + 3,
      'three carved names lend +3 opening fervor'
    );
    assert.equal(normalizeArenaFallen([...names(2), { fighterKey: 'slave:s0', name: 'dup' }, null]).length, 2);

    assert.match(source('src/game/strategyEngine.ts'), /recordArenaFallen\(withRivals, outcome\)/);
    assert.match(source('src/game/saveSystem.ts'), /arenaFallen: \(value\) => normalizeArenaFallen\(value\)/);
    assert.match(source('src/game/crowdMoodEngine.ts'), /arenaFallenFervor\(campaign\)/);
    assert.match(source('src/components/PolityView.tsx'), /data-testid="arena-fallen"/);
    assert.match(source('src/components/PolityView.tsx'), /arena-fallen-\$\{entry\.fighterKey\}/);
    assert.match(source('src/game/arenaFallen.ts'), /ARENA_FALLEN_FERVOR_CAP = 5/);
    assert.match(doc, /### The Wall of Names — the fallen of the Ludus \(Wave 38\)/);
    assert.ok(doc.includes('`arena-fallen-<fighterKey>`'));
  },
  'arena-clean-sand': (doc) => {
    const base = createInitialCampaign({
      name: 'Valerius Corvus',
      gender: 'male',
      roleId: 'arbitrator',
      companionId: 'sentinel',
      sigilId: 'aquila',
      traitIds: ['silver_tongued', 'ascetic_jurist'],
    });
    const petKey = `beast:${base.pets![0].id}`;
    assert.equal(isLudusFighterKey(base, petKey), true, 'an owned pet is a Ludus fighter');
    assert.equal(isLudusFighterKey(base, 'ally:bout_w29'), false, 'a ridicule victim is not a Ludus fighter');
    assert.equal(isLudusFighterKey(base, 'foe:murmillo-arena-champion'), false, 'a rival is not a Ludus fighter');

    const murmillo = 'Murmillo Arena Champion';
    const murmilloKey = arenaRivalKeyForName(murmillo);
    const plainEncounter = createCombatEncounter(base.nations[0], 'gladiator_games', base);
    const plainMurmillo = plainEncounter.units.find((u) => u.name === murmillo)!;
    let scarred = base;
    for (let i = 0; i < 5; i += 1) {
      scarred = recordArenaRivals(
        { ...scarred, cycle: base.cycle + i },
        {
          victory: false,
          arenaFoes: [{ fighterKey: murmilloKey, unitId: 'enemy_murmillo', name: murmillo, survived: true }],
        } as never
      );
    }
    const rawEncounter = createCombatEncounter(scarred.nations[0], 'gladiator_games', scarred);
    assert.equal(
      rawEncounter.units.find((u) => u.name === murmillo)!.attack,
      plainMurmillo.attack,
      'createCombatEncounter applies no rival boon'
    );
    assert.equal(applyArenaRivalBoons(rawEncounter, base), rawEncounter, 'no dossier boon returns the same combat reference');
    assert.notEqual(applyArenaRivalBoons(rawEncounter, scarred), rawEncounter, 'a dossier boon returns a copy');
    const started = startArenaShow(rawEncounter, scarred);
    assert.equal(
      started.units.find((u) => u.name === murmillo)!.attack,
      plainMurmillo.attack + 3,
      'startArenaShow applies the final name’s boon'
    );
    assert.equal(startArenaShow(started, scarred), started, 'a started show never gets the boon twice');
    const branded = startArenaShow(brandChallengerChampion(rawEncounter, 'Lucius the Challenger'), scarred);
    assert.equal(
      branded.units.find((u) => u.name === 'Lucius the Challenger')!.attack,
      plainMurmillo.attack + 2,
      'a branded stranger gets no stock Murmillo boon'
    );

    assert.match(
      source('src/game/arenaGear.ts'),
      /export function isLudusFighterKey\(campaign: CampaignState, fighterKey: string\): boolean/
    );
    assert.match(source('src/game/combatEngine.ts'), /if \(!isLudusFighterKey\(campaign, fighterKey\)\) continue;/);
    assert.match(source('src/game/combatEngine.ts'), /arenaRivalBoonForName\(campaign, foe\.name\)/);
    assert.match(
      source('src/game/combatEngine.ts'),
      /export function applyArenaRivalBoons\(combat: CombatState, campaign: CampaignState\): CombatState/
    );
    assert.match(source('src/game/arenaShow.ts'), /combat = applyArenaRivalBoons\(combat, campaign\);/);
    assert.match(doc, /### The Clean Sand — only the Ludus is named \(Wave 39\)/);
    assert.ok(doc.includes('`isLudusFighterKey(campaign, fighterKey)`'));
    assert.ok(doc.includes('`applyArenaRivalBoons(combat, campaign)`'));
  },
  'arena-ludus-roll-call': (doc) => {
    const base = createInitialCampaign({
      name: 'Valerius Corvus',
      gender: 'male',
      roleId: 'arbitrator',
      companionId: 'sentinel',
      sigilId: 'aquila',
      traitIds: ['silver_tongued', 'ascetic_jurist'],
    });
    const petId = 'beast_molossian_hound';
    const petKey = `beast:${petId}`;
    const slaveKey = 'slave:s1';
    const slave = {
      id: 's1',
      name: 'Daga',
      health: 60,
      combatXp: 0,
      combatLevel: 1,
    } as unknown as CampaignState['slaves'][number];
    const roster: CampaignState = {
      ...base,
      cycle: 5,
      dinarii: 500,
      slaves: [...(base.slaves ?? []), slave],
      arenaArmory: ['rubber_chicken', 'gladius'],
      arenaWeaponLoadouts: { [petKey]: 'rubber_chicken', [slaveKey]: 'gladius' },
      arenaCareers: {
        [petKey]: {
          fighterKey: petKey,
          name: 'Brutus',
          bouts: 6,
          wins: 5,
          currentStreak: 2,
          bestStreak: 3,
          lastBoutCycle: 4,
        },
      },
      arenaWounds: [
        {
          woundId: 'rib_wrap',
          fighterKey: petKey,
          fighterName: 'Brutus',
          gainedCycle: 4,
          healOnCycle: 9,
        },
      ],
      arenaTraining: { [petKey]: 5 },
      pets: base.pets.map((pet) =>
        pet.id === petId ? { ...pet, combatXp: 130, combatLevel: 2 } : pet
      ),
    };
    const ledger = arenaLedger(roster);
    assert.deepEqual(
      ledger.map((entry) => entry.fighterKey),
      arenaTrainingOptions(roster).map((option) => option.fighterKey),
      'one ledger entry per living roster fighter, in Training Yard order'
    );
    const entry = arenaLedgerEntry(roster, petKey);
    assert.ok(entry);
    assert.equal(entry?.title?.id, 'crowd_own');
    assert.deepEqual(entry?.boon, { attack: 0, maxHp: 0, spectacle: 3, fervor: 6, bloodlust: 0 });
    assert.equal(entry?.weapon?.id, 'rubber_chicken');
    assert.deepEqual(entry?.wounds.map((wound) => wound.woundId), ['rib_wrap']);
    assert.equal(entry?.level, 2);
    assert.equal(entry?.xp, 130);
    assert.equal(entry?.nextLevelXp, 200);
    assert.equal(entry?.trainedThisCycle, true);
    assert.equal(entry?.career?.wins, 5);
    const bare = arenaLedgerEntry(roster, slaveKey);
    assert.ok(bare);
    assert.equal(bare?.career, null);
    assert.equal(bare?.title, null);
    assert.deepEqual(bare?.boon, { attack: 0, maxHp: 0, spectacle: 0, fervor: 0, bloodlust: 0 });
    assert.equal(bare?.weapon?.id, 'gladius');
    assert.deepEqual(bare?.wounds, []);
    assert.equal(arenaLedgerEntry(roster, 'beast:nope'), null);

    // A Wall key is never in the ledger; the key set exposes the carved names.
    const walled: CampaignState = {
      ...roster,
      arenaFallen: [
        {
          fighterKey: petKey,
          name: 'Brutus',
          byname: "the Crowd's Own",
          wins: 5,
          bouts: 6,
          bestStreak: 3,
          fellCycle: 5,
        },
      ],
    };
    assert.equal(arenaLedgerEntry(walled, petKey), null);
    assert.deepEqual([...arenaFallenKeySet(walled)], [petKey]);

    // A fresh fall releases gear (+ hybrid twin), wounds and training marker;
    // the Wall snapshot and career stay, and a repeat settlement is a no-op.
    const fallFixture: CampaignState = {
      ...roster,
      arenaWeaponLoadouts: {
        ...roster.arenaWeaponLoadouts,
        [`hybrid:${petId}`]: 'rubber_chicken',
      },
      arenaCareers: { [petKey]: { ...roster.arenaCareers![petKey] } },
    };
    const fallOutcome = {
      victory: false,
      arenaFighters: [{ fighterKey: petKey, unitId: `pet_${petId}`, name: 'Brutus', survived: false }],
    } as never;
    const afterFall = recordArenaFallen(fallFixture, fallOutcome);
    assert.equal(afterFall.arenaFallen?.length, 1);
    assert.equal(afterFall.arenaFallen?.[0].byname, "the Crowd's Own");
    assert.equal(afterFall.arenaFallen?.[0].wins, 5);
    assert.equal(afterFall.arenaFallen?.[0].bouts, 6);
    assert.equal(afterFall.arenaWeaponLoadouts?.[petKey], undefined);
    assert.equal(afterFall.arenaWeaponLoadouts?.[`hybrid:${petId}`], undefined);
    assert.equal(afterFall.arenaWeaponLoadouts?.[slaveKey], 'gladius');
    assert.equal(afterFall.arenaTraining?.[petKey], undefined);
    assert.equal((afterFall.arenaWounds ?? []).some((wound) => wound.fighterKey === petKey), false);
    assert.equal(afterFall.arenaCareers?.[petKey].wins, 5, 'career kept');
    assert.equal(recordArenaFallen(afterFall, fallOutcome), afterFall, 'repeat settlement no-op');
    assert.equal(pruneFallenFighterState(roster, ['slave:nobody']), roster, 'no-op returns same reference');

    assert.deepEqual(
      normalizeArenaWeaponLoadouts({
        [petKey]: 'gladius',
        'bad:x': 'gladius',
        'slave:s2': 'nope',
        'child:h1': { id: 'gladius' },
      }),
      { [petKey]: 'gladius' }
    );
    const stripped = unequipArenaWeapon(roster, petKey);
    assert.equal(stripped.ok, true);
    assert.equal(stripped.state.arenaWeaponLoadouts?.[petKey], undefined);
    assert.equal(stripped.state.arenaWeaponLoadouts?.[slaveKey], 'gladius');
    const unfitted = unequipArenaWeapon(stripped.state, petKey);
    assert.equal(unfitted.ok, false);
    assert.equal(unfitted.state, stripped.state);

    // H1: a ridicule victim alone never enters careers, the wall or wounds.
    const victimOutcome = {
      victory: false,
      arenaFighters: [
        {
          fighterKey: 'ally:bout_inmate_1',
          unitId: 'ally_bout_inmate_1',
          name: 'Asylum Inmate',
          survived: false,
        },
      ],
    } as never;
    assert.equal(recordArenaCareers(base, victimOutcome), base);
    assert.equal(recordArenaFallen(base, victimOutcome), base);
    assert.equal(applyArenaWounds(base, victimOutcome), base);

    // Validate-then-cap: corrupt leading rows never evict valid entries.
    const bigTraining: Record<string, number> = {};
    for (let i = 0; i < 80; i += 1) bigTraining[`bad${i}`] = -1;
    for (let i = 0; i < 70; i += 1) bigTraining[`slave:v${i}`] = i;
    const normalizedTraining = normalizeArenaTraining(bigTraining);
    assert.equal(Object.keys(normalizedTraining).length, 64);
    assert.equal(normalizedTraining['slave:v0'], 0);
    assert.ok(ARENA_TRAINING_LIMIT === 64);

    assert.match(source('src/game/arenaLedger.ts'), /export function arenaLedger\(campaign: CampaignState\)/);
    assert.match(source('src/game/arenaLedger.ts'), /export function arenaLedgerEntry\(/);
    assert.match(source('src/game/saveSystem.ts'), /arenaWeaponLoadouts: \(value\) => normalizeArenaWeaponLoadouts\(value\)/);
    assert.match(source('src/components/PolityView.tsx'), /data-testid="arena-roll-call"/);
    assert.match(source('src/components/PolityView.tsx'), /arena-rollcall-\$\{entry\.fighterKey\}/);
    assert.match(source('src/components/PolityView.tsx'), /data-testid=\{`arena-rollcall-boon-\$\{entry\.fighterKey\}`\}/);
    assert.match(source('src/components/PolityView.tsx'), /arena-unequip-\$\{entry\.fighterKey\}/);
    assert.match(source('src/components/PolityView.tsx'), /data-testid=\{`arena-career-fallen-\$\{career\.fighterKey\}`\}/);
    assert.match(source('src/App.tsx'), /unequipArenaWeapon\(prev, loadoutKey\)/);
    assert.match(source('src/game/combatEngine.ts'), /unit\.id\.startsWith\('ally_bout_'\)/);
    assert.match(doc, /### The Ludus Roll-Call — one roster, one story \(Wave 39\)/);
    assert.ok(doc.includes('`arena-rollcall-<fighterKey>`'));
    assert.ok(doc.includes('`arena-rollcall-boon-<fighterKey>`'));
    assert.ok(doc.includes('`normalizeArenaWeaponLoadouts`'));
  },
  'arena-wave31-cards': (doc) => {
    assert.equal(BOUT_PURSES.pram_spectacle, 130);
    assert.equal(BOUT_PURSES.cruelty_match, 200);
    assert.equal(BOUT_PURSES.hybrid_spectacle, 180);
    assert.match(BOUT_TITLES.pram_spectacle, /Gilded Pram/);
    assert.match(BOUT_TITLES.cruelty_match, /Red Sand/);
    assert.match(BOUT_TITLES.hybrid_spectacle, /Colossus Trial/);
    const engine = source('src/game/combatEngine.ts');
    assert.match(engine, /pram_spectacle: \[/);
    assert.match(engine, /cruelty_match: \[/);
    assert.match(engine, /hybrid_spectacle: \[/);
    assert.match(source('src/game/strategyEngine.ts'), /category === 'cruelty_match'/);
    assert.match(source('src/game/crowdMoodEngine.ts'), /cruelty_match: 16/);
    assert.match(source('src/components/PolityView.tsx'), /data-testid="arena-bout-pram"/);
    assert.match(source('src/components/PolityView.tsx'), /data-testid="arena-bout-cruelty"/);
    assert.match(source('src/components/PolityView.tsx'), /data-testid="arena-bout-hybrid"/);
    assert.match(source('src/App.tsx'), /category === 'pram_spectacle'/);
    assert.match(source('src/App.tsx'), /category === 'hybrid_spectacle'/);
    assert.match(doc, /Eight lethal spectator cards/);
  },
  'race-favor-wave26': (doc) => {
    for (const [favor, expected] of [
      [Number.NaN, 1],
      [Number.POSITIVE_INFINITY, 1],
      [-0, 1],
      [0, 1],
      [24, 1],
      [24.999, 1],
      [25, 1.05],
      [49, 1.05],
      [50, 1.1],
      [75, 1.15],
      [100, 1.2],
      [125, 1.25],
      [150, 1.3],
      [175, 1.35],
      [200, 1.4],
      [250, 1.4],
      [-1, 0.95],
      [-25, 0.95],
      [-26, 0.9],
      [-50, 0.9],
      [-51, 0.85],
      [-75, 0.85],
      [-76, 0.8],
      [-100, 0.8],
      [-250, 0.8],
    ] as const) {
      assert.equal(arenaFavorPrizeMultiplier(favor), expected, `favour ${favor} maps to ×${expected}`);
    }
    const raceBase: CampaignState = {
      ...callingCampaign(),
      dinarii: 5000,
      slaves: [
        callingSlave('slave_starved', {
          stats: { might: 5, agility: 6, intellect: 3, charisma: 3, cunning: 4, resilience: 4 },
          health: 35,
          workRate: 20,
          rations: 'reduced',
        }),
        callingSlave('slave_fat', {
          stats: { might: 5, agility: 5, intellect: 3, charisma: 3, cunning: 4, resilience: 5 },
          health: 98,
          workRate: 40,
          rations: 'full',
        }),
      ],
    };
    const WINNER = 'slave:slave_starved';
    const LOSER = 'beast:beast_molossian_hound';
    const neutral = resolveRace(startRace({ ...raceBase, imperatorArenaFavor: 0 }, WINNER, 50).state);
    assert.equal(neutral.ok, true, neutral.message);
    const neutralRace = neutral.state.lastRace!;
    assert.equal(neutralRace.finish[0], WINNER, 'fixture: the starved slave wins the household race');
    assert.equal(neutral.message, 'Race won.', 'a neutral win keeps the plain message');
    assert.equal((neutral.state.markusBriefing ?? '').includes('favour'), false, 'no favour note on a neutral win');
    const neutralPrize = neutralRace.prizePaid;
    const favourGain = Math.round(neutralRace.imperatorScore / 10);
    for (const [favor, multiplier, phrase] of [
      [24, 1, ''],
      [25, 1.05, 'The Imperator’s favour lifts the purse by 5%.'],
      [100, 1.2, 'The Imperator’s favour lifts the purse by 20%.'],
      [200, 1.4, 'The Imperator’s favour lifts the purse by 40%.'],
      [999, 1.4, 'The Imperator’s favour lifts the purse by 40%.'],
      [-1, 0.95, 'The Imperator’s favour dims the purse by 5%.'],
      [-25, 0.95, 'The Imperator’s favour dims the purse by 5%.'],
      [-100, 0.8, 'The Imperator’s favour dims the purse by 20%.'],
      [-999, 0.8, 'The Imperator’s favour dims the purse by 20%.'],
    ] as const) {
      const input: CampaignState = { ...raceBase, imperatorArenaFavor: favor };
      const run = resolveRace(startRace(input, WINNER, 50).state);
      assert.equal(run.ok, true, run.message);
      const race = run.state.lastRace!;
      assert.equal(race.finish[0], WINNER, `favour ${favor}: the fixture still wins`);
      const expectedPrize = Math.round(neutralPrize * multiplier);
      assert.equal(race.prizePaid, expectedPrize, `favour ${favor}: win purse is multiplied before rounding`);
      assert.equal(
        run.state.dinarii,
        input.dinarii - 60 - 50 + expectedPrize,
        `favour ${favor}: the treasury receives the scaled win purse`
      );
      assert.equal(run.message, phrase ? `Race won. ${phrase}` : 'Race won.', `favour ${favor}: message copy`);
      if (phrase) {
        assert.ok((run.state.markusBriefing ?? '').includes(phrase), `favour ${favor}: briefing mirrors the note`);
      } else {
        assert.equal(
          (run.state.markusBriefing ?? '').includes('favour'),
          false,
          `favour ${favor}: neutral briefing carries no favour phrase`
        );
      }
      assert.equal(
        run.state.imperatorArenaFavor,
        Math.max(-100, Math.min(200, favor + favourGain)),
        `favour ${favor}: the post-race round(imperatorScore / 10) gain and clamp are unchanged`
      );
    }
    // A losing finish ignores favour entirely and carries no favour phrase.
    const lowLoss = resolveRace(startRace({ ...raceBase, imperatorArenaFavor: -100 }, LOSER, 50).state);
    const highLoss = resolveRace(startRace({ ...raceBase, imperatorArenaFavor: 200 }, LOSER, 50).state);
    assert.equal(lowLoss.ok, true, lowLoss.message);
    assert.equal(highLoss.ok, true, highLoss.message);
    assert.notEqual(lowLoss.state.lastRace!.finish[0], LOSER, 'fixture: the Molossian loses the household race');
    assert.equal(lowLoss.state.lastRace!.prizePaid, Math.min(Math.round(lowLoss.state.lastRace!.spectacle * 2), 59));
    assert.equal(highLoss.state.lastRace!.prizePaid, lowLoss.state.lastRace!.prizePaid, 'favour never scales a loss');
    assert.equal(lowLoss.message, 'Race lost.');
    assert.equal(highLoss.message, 'Race lost.');
    assert.equal((highLoss.state.markusBriefing ?? '').includes('favour'), false);
    assert.equal((lowLoss.state.markusBriefing ?? '').includes('favour'), false);

    const engine = source('src/game/raceEngine.ts');
    for (const token of [
      'export function arenaFavorPrizeMultiplier(favor: number): number {',
      'return 1 + 0.05 * arenaFavorTier(favor);',
      'const favorTier = arenaFavorTier(campaign.imperatorArenaFavor);',
      'const favorMultiplier = arenaFavorPrizeMultiplier(campaign.imperatorArenaFavor ?? 0);',
      "The Imperator’s favour ${favorTier > 0 ? 'lifts' : 'dims'} the purse by ${Math.abs(favorTier) * 5}%.",
      "message: playerWon ? 'Race won.' + (favorNote ? ' ' + favorNote : '') : 'Race lost.',",
      'imperatorArenaFavor: clamp((campaign.imperatorArenaFavor ?? 0) + Math.round(imperatorScore / 10), -100, 200),',
    ]) {
      assert.ok(engine.includes(token), `raceEngine must contain ${JSON.stringify(token)}`);
    }
    assert.match(
      engine,
      /\(1 \+ streakBonus\) \*\s*favorMultiplier\s*\)/,
      'the favour multiplier sits inside the winning prize Math.round, before it rounds'
    );
    assert.ok(doc.includes('`arenaFavorPrizeMultiplier(favor)`'), 'the arena guide restates the helper');
    assert.ok(doc.includes('a neutral win keeps `Race won.` and a loss keeps `Race lost.`'));
    // Carried from the retired Wave 26 arenaDocParity favour paragraph test: the
    // loss payout formula is restated in the guide (the other tokens were
    // already covered by the race-favor-wave26 / cross-link doc checks).
    assert.ok(doc.includes('`min(2 × spectacle, 59)`'), 'the arena guide restates the loss payout formula');
  },
  'arena-callings-wave26-psych-state': (doc) => {
    const base: CampaignState = {
      ...callingCampaign(),
      slaves: [
        // Enslavement moved this inmate's condition onto the `slave_asylum_<id>` twin
        // and cleared the asylum record to steady — the selector must show the twin's feral.
        callingSlave('slave_asylum_twinned', { psychState: 'feral', health: 80 }),
      ],
      asylumInmates: [
        callingInmate('calm', { name: 'Calm Corvus', psyche: 70 }),
        callingInmate('serene', { name: 'Serene Livia', psyche: 42, psychState: 'serene', enslaved: true }),
        callingInmate('feral', { name: 'Feral Marcus', psyche: 12, psychState: 'feral' }),
        callingInmate('devout', { name: 'Devout Titus', psyche: Number.NaN, psychState: 'devout' }),
        callingInmate('lucid', { name: 'Lucid Julia', psyche: 5, psychState: 'lucid' }),
        callingInmate('weird', { name: 'Weird Tullia', psyche: -5, psychState: 'bogus' as AsylumInmate['psychState'] }),
        callingInmate('twinned', {
          name: 'Twinned Enslaved',
          psyche: 33,
          psychState: 'steady',
          enslaved: true,
        }),
      ],
    };
    assert.equal(
      stateOf(base, 'twinned'),
      'feral',
      'stateOf follows an enslaved inmate id to its slave_asylum_<id> twin when the twin carries a state'
    );
    assert.equal(stateOf(base, 'serene'), 'serene', 'a twin-less enslaved inmate falls back to its own field');
    assert.equal(stateOf(base, 'calm'), 'steady');
    assert.deepEqual(
      arenaCallingSpectacleSubjects(base, 'psychiatrist').map((s) => [s.id, s.detail]),
      [
        ['calm', 'psyche 70 · Steady — no arena effect'],
        ['serene', 'psyche 42 · Serene — +8 shield'],
        ['feral', 'psyche 12 · Feral — +15% attack (min +2), −10% max HP'],
        ['devout', 'psyche 0 · Devout — +15% max HP (min +2), +4 shield, −5% attack'],
        ['lucid', 'psyche 5 · Lucid — +10% attack, +4 shield'],
        ['weird', 'psyche 0 · Steady — no arena effect'],
        ['twinned', 'psyche 33 · Feral — +15% attack (min +2), −10% max HP'],
      ],
      'Wave 26: the Psychiatrist selector prints psyche plus the effective state label, in roster order, enslaved included'
    );
    assert.deepEqual(
      arenaCallingSpectacleSubjects(base, 'libitinarius').map((s) => [s.id, s.detail]),
      [
        ['calm', 'psyche 70'],
        ['serene', 'psyche 42'],
        ['feral', 'psyche 12'],
        ['devout', 'psyche 0'],
        ['lucid', 'psyche 5'],
        ['weird', 'psyche 0'],
        ['twinned', 'psyche 33'],
      ],
      'Libitinarius keeps the bare psyche P reading'
    );
    assert.equal(psychStateLabel('bogus'), 'Steady — no arena effect');
    assert.equal(psychStateLabel(undefined), 'Steady — no arena effect');
    const trade = arenaCallingTradeSubjects(base, 'psychiatrist');
    assert.equal(trade.find((s) => s.id === 'calm')?.detail, 'psyche 70', 'the trade detail stays psyche N');
    assert.equal(arenaCallingOffer(base, 'psychiatrist').spectacle.assetId, 'calm');
    assert.equal(arenaCallingOffer(base, 'libitinarius').spectacle.assetId, 'calm');
    assert.equal(arenaCallingOffer(base, 'psychiatrist').spectacle.available, true);

    const engine = source('src/game/arenaCallings.ts');
    for (const token of [
      "import { psychStateLabel, stateOf } from './officePractices';",
      "if (id === 'psychiatrist') {",
      'detail: `psyche ${finiteNonNegative(p.psyche)} · ${psychStateLabel(stateOf(campaign, p.id))}`,',
      "if (id === 'libitinarius') {",
      'detail: `psyche ${finiteNonNegative(p.psyche)}`,',
    ]) {
      assert.ok(engine.includes(token), `arenaCallings must contain ${JSON.stringify(token)}`);
    }
    const office = source('src/game/officePractices.ts');
    assert.ok(
      office.includes('export function stateOf(campaign: CampaignState, id: string): PsychState {'),
      'officePractices exports stateOf for the selector and the arena psychology helper'
    );
    assert.ok(
      engine.includes('psychStateLabel(stateOf(campaign, p.id))'),
      'the Psychiatrist detail uses the effective state resolver, not the raw inmate field'
    );
    assert.equal(engine.includes('psychStateLabel(p.psychState)'), false, 'no raw psychState label remains');
    assert.ok(doc.includes('`psychStateLabel(stateOf(campaign, p.id))`'), 'the callings guide names the resolver');
    assert.ok(doc.includes('`slave_asylum_<id>`'), 'the callings guide documents the enslaved twin');
  },
};

// Each guide-domain file owns its non-pure engine checks; rows tested elsewhere are skipped here.
const parityCase = (caseName: string): [caseName: string, run: () => void] => {
  const entryId = caseName.slice('doc parity: '.length);
  const entry = DOC_PARITY_REGISTRY.find((candidate) => candidate.id === entryId);
  const check = entry ? ENGINE_CHECKS[entry.id] : undefined;
  if (!entry || !check) throw new Error(`registry entry ${entryId} is not owned by the ${'arena'} guide domain`);

  return [caseName, () => {
    const doc = readFileSync(join(process.cwd(), entry.doc), 'utf8');
    for (const pattern of entry.patterns ?? []) {
      assert.match(doc, pattern, `${entry.id}: ${entry.doc} must match ${pattern}`);
    }
    for (const literal of entry.includes ?? []) {
      assert.ok(doc.includes(literal), `${entry.id}: ${entry.doc} must include ${JSON.stringify(literal)}`);
    }
    assert.ok(check, `registry entry ${entry.id} has an engine check`);
    check(doc);
  }];
};

// One literal table row per arena guide row owned by this file, in registry order.
const CASES: Array<[caseName: string, run: () => void]> = [
  parityCase('doc parity: arena-monstrum-card'),
  parityCase('doc parity: arena-wager-limits-and-spectacle-floor'),
  parityCase('doc parity: arena-crowd-demand'),
  parityCase('doc parity: arena-title-ladder'),
  parityCase('doc parity: champion-court-stakes'),
  parityCase('doc parity: ludus-magni-programme-and-caps'),
  parityCase('doc parity: ludus-magni-rival-showcases'),
  parityCase('doc parity: ludus-magni-patron-terms'),
  parityCase('doc parity: ludus-magni-stipends'),
  parityCase('doc parity: ludus-magni-finale-rewards'),
  parityCase('doc parity: arena-real-time-fixed-step'),
  parityCase('doc parity: arena-real-time-show-ui-cadence'),
  parityCase('doc parity: arena-real-time-tempo-and-history'),
  parityCase('doc parity: arena-real-time-hazards'),
  parityCase('doc parity: arena-real-time-team-buff'),
  parityCase('doc parity: arena-real-time-live-book'),
  parityCase('doc parity: arena-real-time-sound'),
  parityCase('doc parity: arena-fight-plan'),
  parityCase('doc parity: arena-imperial-box'),
  parityCase('doc parity: arena-imperator-reactions'),
  parityCase('doc parity: arena-imperator-camera'),
  parityCase('doc parity: arena-imperial-court'),
  parityCase('doc parity: arena-mob-momentum'),
  parityCase('doc parity: arena-focus-mode'),
  parityCase('doc parity: arena-surge-atmosphere'),
  parityCase('doc parity: arena-callings-standing-and-ranks'),
  parityCase('doc parity: arena-callings-trades-and-eligibility'),
  parityCase('doc parity: arena-callings-cycle-gate-and-launch'),
  parityCase('doc parity: arena-callings-ui'),
  parityCase('doc parity: arena-callings-save-compatibility'),
  parityCase('doc parity: arena-callings-rank-boons'),
  parityCase('doc parity: arena-callings-boon-application'),
  parityCase('doc parity: arena-callings-doctrinal-offices'),
  parityCase('doc parity: arena-callings-office-trades'),
  parityCase('doc parity: arena-callings-office-spectacles'),
  parityCase('doc parity: arena-callings-office-boons'),
  parityCase('doc parity: arena-callings-office-panel-wiring'),
  parityCase('doc parity: arena-callings-trade-subjects'),
  parityCase('doc parity: arena-callings-trade-subjects-ui'),
  parityCase('doc parity: arena-callings-spectacle-subjects'),
  parityCase('doc parity: arena-callings-spectacle-subjects-ui'),
  parityCase('doc parity: arena-season-compact-board'),
  parityCase('doc parity: arena-circuit-collapsed-details'),
  parityCase('doc parity: arena-season-full-width'),
  parityCase('doc parity: arena-gallery-details'),
  parityCase('doc parity: arena-callings-accordion'),
  parityCase('doc parity: arena-quick-nav'),
  parityCase('doc parity: arena-diplomacy-impressions'),
  parityCase('doc parity: arena-gear-worn-seen'),
  parityCase('doc parity: arena-wounds-sand-remembers'),
  parityCase('doc parity: arena-roll-of-honour'),
  parityCase('doc parity: arena-epithet-boons'),
  parityCase('doc parity: arena-rivals-dossier'),
  parityCase('doc parity: arena-training-yard'),
  parityCase('doc parity: arena-fallen-wall'),
  parityCase('doc parity: arena-clean-sand'),
  parityCase('doc parity: arena-ludus-roll-call'),
  parityCase('doc parity: race-favor-wave26'),
  parityCase('doc parity: arena-callings-wave26-psych-state'),
  parityCase('doc parity: arena-wave31-cards'),
  parityCase('doc parity: arena-rivals-true-names'),
];

test('docParityArena.test.ts — 61 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'docParityArena.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
