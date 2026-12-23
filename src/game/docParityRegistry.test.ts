/**
 * Executes the machine-readable parity registry in `docParityRegistry.ts`.
 *
 * Each registry row names a volatile tuple, the guide that repeats it, and the
 * engine owner. This test reads the guide and verifies both the documented
 * wording and the engine value, so a rebalance or a prose edit that drifts
 * fails here instead of shipping wrong rules to the Codex.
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
import { createInitialCulturaeEntries } from './culturaeEngine';
import {
  CENSUS_AUDIT_SUSPICION,
  CENSUS_AUDIT_THRESHOLD,
  CENSUS_CLASS_THRESHOLDS,
  CENSUS_FINE_CAP,
  CENSUS_INTERVAL_CYCLES,
  CENSUS_OFFICE_MIN_CLASS,
} from './censusEngine';
import {
  DAMNATIO_COST_DA,
  DAMNATIO_EXPOSURE_DELAY,
  DAMNATIO_INFLUENCE_DELTA,
  DAMNATIO_STATE_CONTROL_SHIELD,
} from './damnatioEngine';
import {
  CENSUS_TRIBUTUM_RATE,
  censusTributum,
  IMPERIAL_TRIBUTE_PER_SUBJUGATION,
  IMPERIAL_UPKEEP_PER_OCCUPATION,
} from './financeEngine';
import {
  GENERAL_LIMIT,
  LLM_LIMIT,
  LLM_ROUTES,
  MAX_TRACKED_KEYS,
  RATE_LIMIT_IDLE_MS,
  canonicalRoutePath,
  createTokenBucket,
  isLlmRoute,
} from './httpRateLimit';
import { DOCTRINAL_OFFICES } from './polityEngine';
import { WUNDERWAFFEN_CATALOG, enslaveInmate } from './psychwarEngine';
import { stepUndertakerLife } from './undertakerLifeEngine';
import { CREED_COST_DA, DEIFICATION_COST_DA, DIVUS_COST_DA } from './religionEngine';
import {
  SLAVE_GRAIN_BATCH,
  SLAVE_GRAIN_CAP,
  SLAVE_GRAIN_PRICE,
  SLAVE_GRAIN_YIELD_PER_WORKER,
  SLAVE_MARKET_RESALE_CAP,
  SLAVE_RATION_POLICIES,
  buySlave,
  buySlaveGrain,
  disciplineSlave,
  setSlaveRationPolicy,
  slaveFoodCost,
  slaveFoodYield,
  slaveValue,
  stepSlaveEconomy,
} from './slaveEconomyEngine';
import { PRAGMATIC_TITHE_RATE } from './titheEngine';
import { WORLD_LIMITS, WORLD_STAGE_RANK } from './livingWorld/model';
import { CHAMPION_BOOST, brandChallengerChampion, challengeStakeEffect } from './championCourt';
import {
  ARENA_GEAR_WEAPON_KIND,
  arenaGearSummaryForCombat,
  arenaWeaponForUnit,
  isLudusFighterKey,
  normalizeArenaWeaponLoadouts,
  unequipArenaWeapon,
} from './arenaGear';
import {
  ARENA_WOUNDS,
  ARENA_WOUND_CHANCE,
  ARENA_WOUND_DEFEAT_CHANCE,
  ARENA_WOUND_MAX_ACTIVE,
  ARENA_WOUND_TREAT_COST,
  applyArenaWounds,
  getArenaWound,
  normalizeArenaWounds,
  planArenaWounds,
  tickArenaWounds,
  treatArenaWounds,
} from './arenaWounds';
import {
  ARENA_EPITHETS,
  ARENA_EPITHET_BOONS,
  ARENA_EPITHET_CROWD_WINS,
  ARENA_EPITHET_STREAK,
  ARENA_EPITHET_VETERAN_BOUTS,
  ARENA_LEGEND_BOARD_SIZE,
  arenaEpithetsForFighter,
  arenaBoonSummaryForCombat,
  arenaEpithetBoonForFighter,
  arenaEpithetBoonForKey,
  arenaEpithetBoonLabel,
  arenaLegendBoard,
  arenaTitleForFighter,
  arenaTitleForUnit,
  normalizeArenaCareers,
  recordArenaCareers,
  getArenaEpithetBoon,
} from './arenaHonour';
import { createCrowd, deriveCrowd } from './crowdMoodEngine';
import { gradeBout } from './spectacleGrade';
import { getFighterCombatStats, getFighterXpProgress } from './fighterProgression';
import {
  ARENA_TRAINING_LIMIT,
  ARENA_TRAINING_PER_CYCLE,
  ARENA_TRAINING_XP,
  arenaTrainingCost,
  arenaTrainingKey,
  arenaTrainingOptions,
  normalizeArenaTraining,
  trainArenaFighter,
} from './arenaTraining';
import {
  ARENA_FALLEN_FERVOR_CAP,
  ARENA_FALLEN_LIMIT,
  arenaFallenFervor,
  arenaFallenKeySet,
  normalizeArenaFallen,
  pruneFallenFighterState,
  recordArenaFallen,
} from './arenaFallen';
import { arenaLedger, arenaLedgerEntry } from './arenaLedger';
import {
  ARENA_NON_CHAMPION_NAMES,
  ARENA_RIVAL_CHAMPIONS,
  ARENA_RIVAL_LIMIT,
  ARENA_RIVAL_TITLES,
  arenaRivalBoard,
  arenaRivalBoonForName,
  arenaRivalCanonicalName,
  arenaRivalKeyForName,
  arenaRivalTitleForName,
  getArenaRivalBoon,
  isArenaRivalChampionName,
  isArenaRivalChampionUnit,
  normalizeArenaRivals,
  recordArenaRivals,
} from './arenaFoes';
import {
  ARENA_DIPLOMACY_DELTAS,
  ARENA_DIPLOMACY_TRIUMPH_SPECTACLE,
  ARENA_DIPLOMACY_WIN_SPECTACLE,
  ARENA_ENVOY_COUNT,
  ENVOY_LETTER_LAPSE_STANDING,
  arenaDiplomacyShifts,
  arenaEnvoys,
  arenaImpression,
  planEnvoyLetter,
} from './arenaDiplomacy';
import {
  ARENA_SEASON_CHAMPION_FERVOR,
  ARENA_SEASON_CHAMPION_PURSE,
  ARENA_SEASON_FORFEIT_FERVOR,
  ARENA_SEASON_HONOUR_CAP,
  ARENA_SEASON_PROGRAMME_CYCLES,
  ARENA_SEASON_RIVAL_COUNT,
  ARENA_SEASON_RUNNER_UP_FERVOR,
  ARENA_SEASON_RUNNER_UP_PURSE,
} from './arenaSeason';
import { RIVAL_COUNT, brandGladiatorRival, buildRivalRoster, rivalShowcaseLaurels } from './arenaRivals';
import {
  PATRON_FAILURE_FAVOR,
  PATRON_PAY_RANGE,
  PATRON_REQUEST_LIMIT,
  PATRON_SUCCESS_FAVOR,
  evaluatePatronRequest,
  lapsePatronRequestEffect,
  patronRequestEffect,
} from './arenaPatronage';
import {
  ARENA_STIPULATIONS,
  applyArenaStipulation,
  arenaStipulationStipend,
} from './arenaStipulations';
import {
  LUDI_ASYLI_FIGHTER_BASE,
  applyArenaRivalBoons,
  buildCombatOutcome,
  createCombatEncounter,
} from './combatEngine';
import { conductSlaveRaid, createInitialCampaign } from './strategyEngine';
import { normalizeCampaign } from './saveSystem';
import { beastPower } from './beastArenaEngine';
import { beastSalePrice, guildBeastSalePrice } from './beastLabEngine';
import {
  ARENA_CALLINGS,
  ARENA_CALLING_BOON_PER_TIER,
  ARENA_CALLING_BREEDER_STUD_BASE,
  ARENA_CALLING_CHEMIST_BASE,
  ARENA_CALLING_CHEMIST_ENERGY,
  ARENA_CALLING_EUGENICIST_BASE,
  ARENA_CALLING_EUGENICIST_PER_TIER,
  ARENA_CALLING_EXECUTIONER_BASE,
  ARENA_CALLING_EXECUTIONER_MAX_PRISONERS,
  ARENA_CALLING_EXECUTIONER_PER_PRISONER,
  ARENA_CALLING_LIBITINARIUS_BASE,
  ARENA_CALLING_LIBITINARIUS_MAX_REMAINS,
  ARENA_CALLING_LIBITINARIUS_PER_REMAIN,
  ARENA_CALLING_PSYCH_SHIELD_PER_TIER,
  ARENA_CALLING_IDS,
  ARENA_CALLING_PSYCH_BASE,
  ARENA_CALLING_PSYCH_HEAL,
  ARENA_CALLING_RANKS,
  ARENA_CALLING_SPECTACLE_PURSE,
  ARENA_CALLING_STANDING_MAX,
  ARENA_CALLING_STANDING_PER_SPECTACLE,
  ARENA_CALLING_STANDING_PER_TRADE,
  ARENA_CALLING_TRADE_BONUS_DIVISOR,
  applyArenaCallingBoon,
  arenaCallingBoon,
  arenaCallingBoonTier,
  arenaCallingOffer,
  arenaCallingProgressOf,
  arenaCallingRank,
  arenaCallingSpectacleSubjects,
  arenaCallingTradePayout,
  arenaCallingTradeSubjects,
  normalizeArenaCallings,
  performArenaCallingTrade,
  recordArenaCallingSpectacle,
} from './arenaCallings';
import { spectacleBuyMob } from './spectacleInterventions';
import {
  CHANCERY_AUDIT_DELTA,
  CHANCERY_AUDIT_GLOSS,
  CHANCERY_AUDIT_LABELS,
  CHANCERY_PURSE_DA,
  OFFICE_PRACTICE_IDS,
  PSYCH_STATE_LABELS,
  applyChanceryAudit,
  applySubjectPsychologyToEncounter,
  chanceryAudit,
  chanceryAuditSuffix,
  chanceryChoiceProtocolId,
  nextDocketCycle,
  normalizeOfficePractices,
  officePracticeView,
  performOfficePractice,
  previewChemistOutcome,
  previewEugenicistOutcome,
  previewPsychArenaStats,
  psychStateLabel,
  psychStateOf,
  roosterFarcePurse,
  stateOf,
} from './officePractices';
import { arenaFavorPrizeMultiplier, resolveRace, startRace } from './raceEngine';
import { OFFICE_CHANCERY_CREST, OFFICE_CRESTS } from './officeCrests';
import { experimentGenetics } from './eugenicsGeneticsEngine';
import { rehabilitateInmate } from './benevolenceEngine';
import { TORTURE_TECHNIQUES, interrogatePrisoner } from './tortureEngine';
import { stepOperatives } from './operativeEngine';
import { aetherCapacity } from './diplomacyEngine';
import { ASSET_PATHS } from './data';
import {
  ARENA_SHOW_DAMAGE_SCALE,
  ARENA_SHOW_LIVE_BET_OPEN_CAP,
  ARENA_SHOW_LIVE_BET_STAKES,
  ARENA_SHOW_MOMENTUM_GAIN,
  ARENA_SHOW_PLAN_DEFAULTS,
  ARENA_SHOW_PLANS,
  ARENA_SHOW_STEP_MS,
  ARENA_SHOW_SURGE,
  ARENA_SHOW_SURGE_MESSAGE,
  ARENA_SHOW_TEAM_BUFF_MS,
  arenaShowMomentumOf,
  arenaShowPlanOf,
  setArenaShowPlan,
  startArenaShow,
} from './arenaShow';
import { ARENA_SFX_CUES, cueForArenaVisualEvent } from './arenaAudio';
import {
  ARENA_CAMERA_ANCHORS,
  BOX_SPOT_ABSENT_INTENSITY,
  BOX_SPOT_PRESENT_INTENSITY,
  BOX_SPOT_REACTION_PULSE,
  IMPERATOR_OBJECT_NAME,
  IMPERATOR_REACTION_DURATION,
  IMPERATOR_RIG_SCALE,
  PRAETORIAN_OBJECT_NAMES,
  PRAETORIAN_RIG_SCALE,
} from '../components/scene3d/arenaEnvironment';
import { NATION_DISPATCH_LOGIC } from './livingWorld/nationAgency';
import {
  MARKUS_APPROVAL_DELTA,
  MARKUS_LEVY_DINARII,
  MARKUS_LEVY_SETTLED,
  MARKUS_LEVY_SUSPICION,
  MARKUS_LEVY_THRESHOLD,
  MARKUS_PURGE_DOMINANCE,
  MARKUS_PURGE_SETTLED,
  MARKUS_PURGE_SUSPICION,
  MARKUS_PURGE_THRESHOLD,
  MARKUS_RENT_PER_CYCLE,
} from './markusLedger';
import type {
  ArenaPatronRequest,
  ArenaRivalRecord,
  BoutNarrativeInput,
  ArenaRecord,
  AsylumInmate,
  BeastCompanion,
  CampaignState,
  CharacterStats,
  CombatState,
  CrowdDemand,
  CrowdDemandKind,
  Prisoner,
  PsychState,
  RemainsRecord,
  Slave,
  UnterkindChild,
} from './types';

const source = (rel: string): string => readFileSync(join(process.cwd(), rel), 'utf8');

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

/** A Wave 16 campaign holding the Imperium with one eligible subject for every office. */
function practiceCampaign(overrides: Partial<CampaignState> = {}): CampaignState {
  return {
    ...callingCampaign(),
    currentOfficeId: 'imperator',
    dinarii: 1000,
    energyStockpile: 100,
    cycle: 3,
    slaves: [callingSlave('slot_s1', { geneticTier: 1, health: 80 })],
    asylumInmates: [callingInmate('slot_i1', { enslaved: false, psyche: 50, criminalRecord: 30 })],
    prisoners: [callingPrisoner('slot_p1')],
    remains: [callingRemains('slot_r1')],
    officePractices: {},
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
  'office-dossier-matrix': (doc) => {
    assert.equal(DOCTRINAL_OFFICES.length, 22, 'the engine defines 22 doctrinal offices');
    for (const office of DOCTRINAL_OFFICES) {
      assert.ok(doc.includes(office.title), `the dossier matrix lists ${office.title}`);
    }
  },
  'office-operations-definition': () => {
    const engine = source('src/game/polityEngine.ts');
    assert.match(engine, /siegesWon/);
    assert.match(engine, /regulatorsAssassinated/);
    assert.match(engine, /schemesExecuted/);
  },
  'combat-cover-flanking': () => {
    const engine = source('src/game/combatEngine.ts');
    assert.match(engine, /raw \*= 0\.7/, 'cover multiplier');
    assert.match(engine, /raw \*= 1\.35/, 'flanking multiplier');
    assert.match(engine, /terrain === 'ruins'/, 'cover terrain rule');
  },
  'arena-skill-point-cadence': () => {
    assert.match(source('src/game/strategyEngine.ts'), /gladiatorWins % 2 === 0/);
  },
  'arena-monstrum-card': () => {
    assert.equal(BOUT_PURSES.monstrum_match, 180, 'the Monstrorum purse is 180 DA');
    assert.match(BOUT_TITLES.monstrum_match, /Ludi Monstrorum/);
  },
  'arena-laurel-shower': () => {
    const env = source('src/components/scene3d/arenaEnvironment.ts');
    assert.match(env, /LAUREL_SHOWER_DURATION = 7/);
    assert.match(env, /LAUREL_PETAL_COUNT = 140/);
    assert.match(env, /LAUREL_PETAL_COUNT_LOW_FIDELITY = 48/);
    assert.match(env, /triggerLaurelShower\?\(\): void/);
    assert.match(source('src/components/CombatArena3D.tsx'), /triggerLaurelShower\?\.\(\)/);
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
  'slave-appraisal-rounding': () => {
    assert.equal(slaveValue({ workRate: 43, health: 88 } as Slave), 87, 'term-wise rounding');
  },
  'pragmatic-tithe-rate': () => {
    assert.equal(PRAGMATIC_TITHE_RATE, 0.4);
  },
  'divus-cost-ladder': () => {
    assert.equal(CREED_COST_DA, 500);
    assert.equal(DEIFICATION_COST_DA, 1000);
    assert.equal(DIVUS_COST_DA, 3000);
  },
  'tribute-and-garrison-upkeep': () => {
    assert.equal(IMPERIAL_TRIBUTE_PER_SUBJUGATION, 40);
    assert.equal(IMPERIAL_UPKEEP_PER_OCCUPATION, 25);
  },
  'chronicle-taxonomy': () => {
    const entries = createInitialCulturaeEntries();
    assert.equal(entries.length, 16, '11 canonical + 5 seeded doctrine chronicles');
    const canonical = entries.filter((e) => !e.id.startsWith('cult_chronicle_'));
    assert.equal(canonical.length, 11, 'eleven canonical profiles');
    for (const folded of [
      'cult_chronicle_crucible',
      'cult_chronicle_praetorian',
      'cult_chronicle_eternal_mirror',
      'cult_chronicle_elevatio',
      'cult_chronicle_bellum_totale',
    ]) {
      assert.ok(!entries.some((e) => e.id === folded), `${folded} is not seeded twice`);
    }
  },
  'beast-interrogation-debt': () => {
    assert.match(
      source('src/game/tortureEngine.ts'),
      /beastInterrogation[\s\S]*?depositAtrocityDebt\(/,
      'the beast path deposits Atrocity Debt'
    );
  },
  'swarm-agenda-alias-and-cap': () => {
    const engine = source('server.ts');
    assert.match(engine, /directive = ''/);
    assert.match(engine, /\.slice\(0, 5\)/);
  },
  'peststurm-arena-fervor': () => {
    const weapon = WUNDERWAFFEN_CATALOG.find((w) => w.id === 'pest_sturm');
    assert.ok(weapon, 'Peststurm exists in the catalog');
    assert.equal(weapon!.arenaFervor, 6, 'Peststurm carries arenaFervor 6');
  },
  'cloned-beast-resale-cap': () => {
    const engine = source('src/game/beastLabEngine.ts');
    assert.match(engine, /CLONED_BEAST_RESALE_CAP = 200/, 'clone resale cap is 200 DA');
    assert.match(engine, /cloneOf/, 'clones are marked by provenance');
  },
  'markus-chancery-due': () => {
    assert.equal(MARKUS_RENT_PER_CYCLE, 3, 'rent is 3 per cycle');
    assert.equal(MARKUS_LEVY_THRESHOLD, 60, 'levy threshold is 60');
    assert.equal(MARKUS_LEVY_DINARII, 40, 'levy collects 40 DA');
    assert.equal(MARKUS_LEVY_SUSPICION, 5, 'levy adds 5 suspicion');
    assert.equal(MARKUS_PURGE_THRESHOLD, 100, 'purge threshold is 100');
    assert.equal(MARKUS_PURGE_SUSPICION, 10, 'purge adds 10 suspicion');
    assert.equal(MARKUS_PURGE_DOMINANCE, 5, 'purge removes 5 dominance');
    assert.equal(MARKUS_LEVY_SETTLED, 40, 'a levy settles the ledger to 40');
    assert.equal(MARKUS_PURGE_SETTLED, 60, 'a purge settles the ledger to 60');
    assert.equal(MARKUS_APPROVAL_DELTA.approve, -6, 'an approved plan lowers displeasure by 6');
    assert.equal(MARKUS_APPROVAL_DELTA.neutral, 2, 'a neutral grading raises displeasure by 2');
    assert.equal(MARKUS_APPROVAL_DELTA.disapprove, 8, 'a disapproved plan raises displeasure by 8');
  },
  'census-tributum-and-classes': (doc) => {
    assert.match(doc, /uncapped/, 'the finance guide states the levy is uncapped');
    assert.equal(CENSUS_TRIBUTUM_RATE, 0.05, 'the tributum rate is 5%');
    assert.equal(censusTributum(100, 0), 15, 'class 0 pays the capitis poll');
    assert.equal(censusTributum(8000, 5), 400, '5% of a second-class declaration');
    assert.equal(censusTributum(10000, 5), 500, 'the tributum is uncapped');
    assert.deepEqual(
      CENSUS_CLASS_THRESHOLDS,
      [400, 1000, 2000, 4000, 8000],
      'the ladder is the five-threshold array the guide prints'
    );
  },
  'census-office-class-gates': (doc) => {
    assert.match(doc, /The Census Lustrum/, 'the gameplay manual owns the census rules');
    assert.deepEqual(CENSUS_OFFICE_MIN_CLASS, { 4: 2, 5: 2, 6: 3, 7: 4 }, 'the rank gates');
    assert.equal(CENSUS_INTERVAL_CYCLES, 5, 'a lustrum is every five cycles');
    assert.equal(CENSUS_AUDIT_THRESHOLD, 50, 'the audit threshold is heat 50');
    assert.equal(CENSUS_AUDIT_SUSPICION, 8, 'the audit adds 8 suspicion');
    assert.equal(CENSUS_FINE_CAP, 200, 'the fine is capped at 200 DA');
  },
  'damnatio-cost-and-exposure': (doc) => {
    assert.match(doc, /Witness Chain/, 'the gameplay manual names the Witness Chain');
    assert.equal(DAMNATIO_COST_DA, 150, 'the strike costs 150 DA');
    assert.equal(DAMNATIO_INFLUENCE_DELTA, 25, 'the strike removes 25 influence');
    assert.equal(DAMNATIO_EXPOSURE_DELAY, 4, 'the chain surfaces four cycles later');
    assert.equal(DAMNATIO_STATE_CONTROL_SHIELD, 70, 'State Control 70 seals the lacuna');
  },
  'http-admission-limits': (doc) => {
    assert.match(doc, /127\.0\.0\.1/, 'the annex documents the loopback default');
    assert.equal(GENERAL_LIMIT.capacity, 60, 'the general burst is 60');
    assert.equal(GENERAL_LIMIT.refillPerSecond, 1, 'the general refill is one per second');
    assert.equal(LLM_LIMIT.capacity, 12, 'the LLM burst is 12');
    assert.equal(LLM_LIMIT.refillPerSecond, 0.2, 'the LLM refill is one per five seconds');
    assert.ok(
      LLM_ROUTES.has('/api/swarm-deliberate'),
      'a provider-spending route sits in the stricter tier'
    );
    assert.equal(LLM_ROUTES.size, 18, 'the documented paid-route count');

    // Iteration 4 closes the deferred Iteration 3 hand-off: canonical route
    // matching and the 512 hard cap are pinned against the engine constants.
    assert.equal(MAX_TRACKED_KEYS, 512, 'the tracked-key map is hard-capped at 512');
    assert.equal(RATE_LIMIT_IDLE_MS, 10 * 60 * 1000, 'entries idle beyond ten minutes are swept');
    assert.match(doc, /canonicalises the path before the exact lookup/);
    assert.match(doc, /an absolute-form request target \(`http:\/\/host\/api\/chat`\) has its scheme and authority stripped too/);
    assert.match(doc, /hard-capped at \*\*512\*\* tracked addresses/);
    assert.match(doc, /it does not route the request/, 'V-1: paid-looking spellings are charged, not routed');

    // Canonicalisation: Express-matching spellings, defensive spellings and the
    // absolute-form request target all resolve to the same canonical path.
    assert.equal(canonicalRoutePath('/api/chat'), '/api/chat');
    assert.equal(canonicalRoutePath('/API/CHAT'), '/api/chat');
    assert.equal(canonicalRoutePath('/api/chat/'), '/api/chat');
    assert.equal(canonicalRoutePath('/API/CHAT?x=1'), '/api/chat');
    assert.equal(canonicalRoutePath('/api//chat'), '/api/chat');
    assert.equal(canonicalRoutePath('/api/chat///'), '/api/chat');
    assert.equal(canonicalRoutePath('/api/chat#frag'), '/api/chat');
    assert.equal(canonicalRoutePath('http://host/api/chat'), '/api/chat');
    assert.equal(canonicalRoutePath('https://host:8443/API/CHAT/?x=1#f'), '/api/chat');
    for (const paid of [
      '/api/chat',
      '/API/CHAT',
      '/api/chat/',
      '/API/CHAT?x=1',
      '/api//chat',
      '/api/chat///',
      '/api/chat#x',
      'http://host/api/chat',
      'https://host:8443/API/CHAT/?x=1#f',
    ]) {
      assert.equal(isLlmRoute(paid), true, `${paid} is charged the LLM tier`);
    }
    for (const general of ['/api/docs', '/api/llm-config', '/api/chatty', '/api', '/']) {
      assert.equal(isLlmRoute(general), false, `${general} stays on the general tier`);
    }
    // The 512 cap: 512 distinct keys fill the map; a 513th is admitted and the
    // map size never exceeds 512. At one instant all timestamps tie, so the
    // ascending lexicographic key is evicted. The victim identity — a key
    // touched later is not the victim, and the lexicographically first stale
    // key is — is asserted below on the slow-refilling LLM tier, where a
    // surviving bucket cannot be mistaken for a recreated one.
    let now = 0;
    const bucket = createTokenBucket(GENERAL_LIMIT, () => now);
    for (let i = 0; i < MAX_TRACKED_KEYS; i += 1) {
      assert.equal(bucket.take('k' + String(i).padStart(3, '0')).allowed, true);
    }
    assert.equal(bucket.size(), MAX_TRACKED_KEYS, 'the map holds exactly the hard cap');
    now = 1;
    assert.equal(bucket.take('k000').allowed, true, 'k000 is touched later than the rest');
    now = 3;
    assert.equal(bucket.take('zzz').allowed, true, 'a new address is admitted into a fresh bucket at the cap');
    assert.equal(bucket.size(), MAX_TRACKED_KEYS, 'the tracked count never exceeds 512');

    // Victim identity. The LLM tier refills slowly (0.2 tokens/s) from a full
    // bucket of 12, so a surviving bucket reports a fractional carry-over while
    // a freshly recreated one reports 11 after its first take. t=0: 512 keys,
    // one take each (11 left). t=1: v000 is taken again (11 + 0.2 − 1 = 10.2).
    // t=3: zzz is a new key at the cap, so the least-recently-seen entry goes:
    // v001 — the smallest key still stamped t=0 — and never the touched v000.
    let victimNow = 0;
    const llmBucket = createTokenBucket(LLM_LIMIT, () => victimNow);
    for (let i = 0; i < MAX_TRACKED_KEYS; i += 1) {
      assert.equal(llmBucket.take('v' + String(i).padStart(3, '0')).allowed, true);
    }
    assert.equal(llmBucket.size(), MAX_TRACKED_KEYS, 'the LLM-tier map is full at the cap');
    victimNow = 1;
    assert.equal(llmBucket.take('v000').remaining, 10, 'v000 was touched at t=1 (10.2 tokens left, floor 10)');
    victimNow = 3;
    assert.equal(llmBucket.take('zzz').allowed, true, 'a new address is admitted at the cap on the LLM tier');
    assert.equal(llmBucket.size(), MAX_TRACKED_KEYS, 'the LLM-tier map never exceeds 512');
    assert.equal(
      llmBucket.take('v000').remaining,
      9,
      'v000 survived the eviction (10.2 + 0.4 refill − 1 = 9.6, floor 9; a fresh bucket would report 11)'
    );
    assert.equal(
      llmBucket.take('v001').remaining,
      11,
      'v001 was the eviction victim and is now a fresh bucket (11 left; a survivor would report 10)'
    );
    assert.equal(llmBucket.size(), MAX_TRACKED_KEYS, 'recreating the evicted key keeps the map at the cap');

    // Later, one request after the idle window sweeps every other entry: the
    // caller is touched first, so only it remains.
    now = RATE_LIMIT_IDLE_MS + 10;
    bucket.take('k511');
    assert.equal(bucket.size(), 1, 'all idle entries are swept and the caller remains');
  },
  'arena-iteration-4-fallen-and-training': (doc) => {
    const strategy = source('src/game/strategyEngine.ts');
    const race = source('src/game/raceEngine.ts');
    const training = source('src/game/arenaTraining.ts');
    const save = source('src/game/saveSystem.ts');
    assert.match(
      strategy,
      /for \(const report of outcome\.arenaFighters \?\? \[\]\) \{[\s\S]{0,160}report\.survived === false[\s\S]{0,140}removeFallenHouseFighter\(withFallenRemoved, report\.fighterKey\)/,
      'RF-1: every survived === false report leaves the roster before wounds are applied'
    );
    assert.match(
      strategy,
      /export function removeFallenHouseFighter\([\s\S]{0,120}cause = 'slain on the sand'/,
      'RF-1: the exported helper defaults to the pinned cause'
    );
    assert.match(strategy, /return recordRemains\(without, \{ name: pet\.name \|\| id, kind: 'other', cause \}\);/);
    assert.match(
      race,
      /removeRacerEntity\(settledRoster, hazardDead, 'killed by a hazard at the Ludi Cursus'\)/,
      'RF-3: each hazard death is removed with the pinned cause'
    );
    assert.match(race, /e\.alive === false && !existingEulogies\.some/, 'the sweep predicate is the documented one');
    assert.match(training, /export function normalizeArenaTraining\(value: unknown, campaign\?: CampaignState\)/);
    assert.match(training, /export const ARENA_TRAINING_LIMIT = 64;/);
    assert.match(save, /arenaTraining: \(value, raw\) => normalizeArenaTraining\(value, raw\)/);
    assert.match(doc, /\*\*Fallen means off the roster \(Iteration 4\)\.\*\*/);
    assert.ok(
      !/hazard maulings and overdose collapses remove a racer from that race only/i.test(doc),
      'the stale "that race only" hazard-death claim is gone'
    );
  },
  'living-world-container-limits': () => {
    assert.equal(WORLD_LIMITS.maxPending, 3, 'three unanswered dispatches stop the planners');
    assert.equal(WORLD_LIMITS.maxActive, 8, 'eight live dispatches are kept');
    assert.equal(WORLD_LIMITS.maxHistory, 20, 'twenty consequence records are kept');
    assert.equal(WORLD_LIMITS.ttlCycles, 2, 'a dispatch lapses after two cycles');
    assert.equal(WORLD_LIMITS.maxRelations, 64, 'sixty-four relation pairs');
    assert.equal(WORLD_LIMITS.maxBonds, 32, 'thirty-two character bonds');
    const step = source('src/game/livingWorld/step.ts');
    assert.match(step, /pending >= WORLD_LIMITS\.maxPending/, 'the pending cap stops planning');
    assert.match(step, /dispatches\.length >= WORLD_LIMITS\.maxActive/, 'the live cap stops planning');
    assert.match(
      step,
      /createDispatch\(next, resolver, cycle, 'nation'\)[\s\S]{0,160}createDispatch\(next, resolver, cycle, 'character'\)/,
      'one nation and one character dispatch a cycle'
    );
    assert.match(
      source('src/game/livingWorld/characterAgency.ts'),
      /expiresCycle: args\.cycle \+ WORLD_LIMITS\.ttlCycles/,
      'the planner stamps the two-cycle expiry'
    );
    // The master directory restates the same bounds, so the contract cannot drift.
    const contract = source('DOCUMENTATION.md');
    for (const token of [
      '`3` unanswered dispatches',
      '`8` live dispatches',
      '`20` consequence records',
      '`2`-cycle expiry',
      '`1` nation + `1` character dispatch per cycle',
      '`64` relation pairs',
      '`32` character bonds',
    ]) {
      assert.ok(contract.includes(token), `DOCUMENTATION.md must restate ${token}`);
    }
  },
  'living-world-stage-gates': () => {
    assert.deepEqual(
      WORLD_STAGE_RANK,
      { vetting: 0, citizen: 1, magistrate: 2, domus: 3, hegemon: 4 },
      'the local stage ladder matches the progression stages'
    );
    assert.match(
      source('src/game/livingWorld/nationAgency.ts'),
      /worldStageAtLeast\(stage, 'magistrate'\)/,
      'nations speak only from magistrate'
    );
    const court = source('src/game/livingWorld/characterAgency.ts');
    assert.match(court, /worldStageAtLeast\(stage, 'citizen'\)/, 'petitions and feuds open at citizen');
    assert.match(court, /worldStageAtLeast\(stage, 'magistrate'\)/, 'arena challenges need magistrate');
  },
  'alliance-offer-costs': (doc) => {
    const engine = source('src/game/livingWorld/nationAgency.ts');
    assert.match(engine, /ALLIANCE_OFFER_MIN_STANDING = 20/, 'a pact needs standing 20');
    assert.match(
      engine,
      /requiresDinarii: 200,[\s\S]{0,220}delta: 15 \}[\s\S]{0,160}stance: 'allied'[\s\S]{0,120}oppositionPower: -3/,
      'accepting the pact costs 200 DA, allies the court, and adds +15 standing / -3 Opposition'
    );
    assert.match(
      engine,
      /requiresDinarii: 120,[\s\S]{0,220}delta: 8 \}/,
      'countering costs 120 DA and buys +8 standing'
    );
    assert.match(engine, /id: 'decline',[\s\S]{0,400}delta: -8 \}/, 'declining costs -8 standing');
    assert.equal(
      NATION_DISPATCH_LOGIC.alliance_offer.relation?.delta,
      -5,
      'a lapsed offer costs -5 standing'
    );
    for (const literal of ['`200 DA`', '`120 DA`', 'pair standing `-8`', '`-5` standing']) {
      assert.ok(doc.includes(literal), `the living-world guide must state ${literal}`);
    }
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
  'ludus-magni-laurels': () => {
    const season = source('src/game/arenaSeason.ts');
    assert.match(season, /if \(victory\) laurelsDelta \+= 3/, 'a win pays 3 laurels');
    assert.match(season, /if \(goodOrBetter\) laurelsDelta \+= 1/, 'a good grade pays +1');
    assert.match(season, /if \(crowdDemandMet\) laurelsDelta \+= 1/, 'a met demand pays +1');
    assert.match(
      season,
      /if \(!victory && magnificentOrBetter\) laurelsDelta \+= 1/,
      'a Magnificent-or-better defeat pays +1'
    );
    assert.match(
      season,
      /if \(patronSettled && patronMet\) laurelsDelta \+= 1/,
      'a met patron pays +1'
    );
    assert.match(
      season,
      /gradeId === 'good' \|\| gradeId === 'magnificent' \|\| gradeId === 'legendary'/,
      'good-or-better is graded good/magnificent/legendary'
    );
    assert.match(
      season,
      /gradeId === 'magnificent' \|\| gradeId === 'legendary' \|\| spectacle >= 80/,
      'Magnificent-or-better is graded or spectacle 80+'
    );
    assert.match(
      season,
      /: spectacle >= 60/,
      'a legacy outcome without a grade falls back to spectacle 60+'
    );
    assertContractRestates(
      'laurels `3` for a win plus `+1` for a Good-or-better grade',
      'a met crowd demand, a met patron or a Magnificent-or-better defeat'
    );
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
  'ludus-magni-board-hooks': () => {
    const board = source('src/components/ArenaSeasonBoard.tsx');
    for (const token of [
      'Ludus Magni — The Patron Season',
      'arena-season-board',
      'arena-open-season',
      'arena-patron-stage',
      'arena-finale-btn',
      'arena-season-honours',
      'Proclaim the Ludus Magni',
      "Stage the patron's card",
    ]) {
      assert.ok(board.includes(token), `the ArenaSeasonBoard implements ${JSON.stringify(token)}`);
    }
    assert.match(
      source('src/components/PolityView.tsx'),
      /<ArenaSeasonBoard[\s\S]{0,200}onOpenArenaSeason/,
      'the board is mounted in the Arena tab of PolityView'
    );
    assertContractRestates('board path/labels');
  },
  'ludus-magni-save-safety': () => {
    assert.match(
      source('src/game/saveSystem.ts'),
      /import \{ normalizeArenaSeason \} from '\.\/arenaSeason'/,
      'saveSystem imports the season normalizer'
    );
    assert.match(
      source('src/game/saveSystem.ts'),
      /arenaSeason: \(value\) => normalizeArenaSeason\(value\)/,
      'the save normalizer delegates to normalizeArenaSeason'
    );
    assert.match(
      source('src/game/types.ts'),
      /arenaSeason\?: ArenaSeasonState/,
      'the persisted arenaSeason field is optional'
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
  'arena-real-time-strike-timing': () => {
    const engine = source('src/game/arenaShow.ts');
    assert.match(engine, /now \+ \(isRanged \? 360 : 220\) \+ \(special \? 70 : 0\)/, 'wind-ups');
    assert.match(engine, /specialEvery: isCaster \? 3 : 4/, 'power-strike cadence');
    assert.match(engine, /\(special \? 1\.5 : 1\) \*/, 'power-strike damage multiplier');
    assert.match(engine, /\(special \? 1\.35 : 1\)/, 'power-strike cooldown multiplier');
    assert.match(engine, /stunnedMs = Math\.max\([^\n]*1200\)/, 'Superconduct stuns 1200 ms');
    assert.match(engine, /const OVERLOAD_SPLASH_DAMAGE = 8/, 'Overload splashes 8 damage');
    assert.match(engine, /const OVERLOAD_SPLASH_RADIUS = 0\.9/, 'Overload splash radius 0.9');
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
  'arena-fight-plan-ui': () => {
    const ui = source('src/components/CombatArena3D.tsx');
    assert.match(ui, /data-testid="arena-fight-plan"/, 'the panel test id');
    assert.match(ui, /data-plan=\{arenaShowPlan\}/, 'the panel exposes the current plan');
    assert.match(ui, /data-testid=\{`arena-plan-\$\{plan\.id\}`\}/, 'the four plan buttons');
    assert.match(ui, /data-plan-id=\{plan\.id\}/, 'each button names its plan id');
    assert.match(ui, /aria-pressed=\{active\}/, 'the active plan is pressed');
    assert.match(ui, /disabled=\{fightPlanSealed\}/, 'the first fall disables the buttons');
    assert.match(ui, /'The first fall has sealed the plan\.'/, 'the sealed title reason');
    assert.match(ui, /onSetArenaShowPlan\?\.\(plan\.id\);/, 'the button calls the App handler');
    assert.match(
      ui,
      /arenaShow && \(!arenaShowLive \|\| arenaShow\.liveMarket\.round > 0\)/,
      'the sealed flag keys on the live phase and the first fall'
    );

    const app = source('src/App.tsx');
    assert.match(app, /res = setArenaShowPlan\(currentCombat, plan\);/, 'App calls the pure engine setter');
    assert.match(app, /arenaAudio\.playArenaCue\('buff_chime'\);/, 'a real plan change plays the buff chime');
    assert.match(app, /setCombat\(res\.combat\)/, 'a real plan change commits the new combat');
  },
  'arena-director-camera': () => {
    const ui = source('src/components/CombatArena3D.tsx');
    assert.match(
      ui,
      /const directorFollowRef = useRef<boolean>\(\s*Boolean\(combat\.arenaShow\) && arenaPrefs\.preset === 'action',?\s*\)/,
      'the director ref initializes true for an arena show on Action'
    );
    assert.match(ui, /directorFollowRef\.current = preset === 'action';/, 'selecting Action re-enables follow');
    assert.match(ui, /const onControlStart = \(\) => \{[\s\S]*?directorFollowRef\.current = false;/, 'a drag disables follow');
    assert.match(
      ui,
      /if \(\s*directorFollowRef\.current &&\s*arenaShowLive &&\s*performance\.now\(\) >= finisherCamRef\.current\s*\) \{/,
      'follow only runs in a live show, and yields while the finisher camera holds the shot'
    );
    assert.match(ui, /ctx\.desiredTarget\.set\(goalX, 1\.0, goalZ\);/, 'the camera aims at chest height');
    assert.match(ui, /const followDistance = 8\.3 \+ goalSpread \* 0\.5;/, 'the side-on distance grows mildly with spread');
    assert.match(ui, /const followHeight = 4\.2 \+ goalSpread \* 0\.24;/, 'the camera height grows mildly with spread');
    assert.match(ui, /const followDistance = 8\.3 \+ goalSpread \* 0\.5; \/\/ ~8\.3–11\.6 world units/, 'the documented 8-12 world units');
    assert.match(ui, /const followHeight = 4\.2 \+ goalSpread \* 0\.24; \/\/ ~4\.2–5\.8 world units/, 'the documented 4-6 world units');
    assert.match(ui, /ctx\.desiredCamPos\.set\(goalX, followHeight, goalZ \+ planar\);/, 'the camera sits side-on from the centroid');
    assert.match(
      ui,
      /arenaPrefs\.preset === 'close' \|\| arenaPrefs\.preset === 'tactical'\s*\?\s*'action'\s*:\s*arenaPrefs\.preset/,
      'saved Tactical/Close reopen an arena show on Action; saved Imperator/Crowd/Overhead/Cinematic still win'
    );
  },
  'arena-blood-pool': () => {
    const vfx = source('src/components/scene3d/combatVfx3d.ts');
    assert.match(vfx, /const BLOOD_POOL_MAX_COUNT = 16;/, 'the persistent blood-pool cap is 16');
    assert.match(
      vfx,
      /while \(this\.bloodPools\.length >= BLOOD_POOL_MAX_COUNT\) \{\s*const oldest = this\.bloodPools\.shift\(\);/,
      'a seventeenth pool recycles the oldest'
    );
    assert.match(vfx, /spawnBloodPool\(opts: BloodPoolOptions\): void/, 'the documented spawnBloodPool API');
    assert.match(vfx, /export interface BloodPoolOptions \{[\s\S]*?position: Vec3Input;[\s\S]*?scale\?: number;/, 'the documented blood-pool options');
    assert.match(
      vfx,
      /while \(this\.bloodPools\.length > 0\) \{\s*const pool = this\.bloodPools\.pop\(\);\s*if \(pool\) this\.disposeBloodPool\(pool\);/,
      'dispose() disposes every persistent pool'
    );
    const ui = source('src/components/CombatArena3D.tsx');
    assert.match(
      ui,
      /bloodOnSand &&\s*Boolean\(ev\.strikeId\) &&\s*!ev\.isSplash &&\s*\(ev\.isAoE \|\| \(ev\.damage \?\? 0\) >= 14\)/,
      'only real heavy strikes stain the sand; hazard ticks and splash do not churn the pool ring'
    );
    assert.match(
      ui,
      /const fallScale = Math\.max\(\s*0\.8,\s*Math\.min\(\s*1\.25,/,
      'a defeat pool is scaled 0.8-1.25'
    );
    assert.match(ui, /vfx\.spawnBloodPool\(\{/, 'the UI calls the persistent blood-pool API');
  },
  'arena-crowd-atmosphere': () => {
    const env = source('src/components/scene3d/arenaEnvironment.ts');
    assert.match(env, /export const CROWD_FLASH_COUNT = 24;/, '24 full-fidelity crowd flashes');
    assert.match(env, /export const CROWD_FLASH_COUNT_LOW_FIDELITY = 12;/, '12 low-fidelity crowd flashes');
    assert.match(env, /export const SAND_MOTE_COUNT = 64;/, '64 full-fidelity atmosphere motes');
    assert.match(env, /export const SAND_MOTE_COUNT_LOW_FIDELITY = 32;/, '32 low-fidelity atmosphere motes');
    assert.match(
      env,
      /const flashCount = lowFidelity\s*\?\s*CROWD_FLASH_COUNT_LOW_FIDELITY\s*:\s*CROWD_FLASH_COUNT;/,
      'the flash budget respects lowFidelity'
    );
    assert.match(
      env,
      /const sandMoteCount = lowFidelity\s*\?\s*SAND_MOTE_COUNT_LOW_FIDELITY\s*:\s*SAND_MOTE_COUNT;/,
      'the motes budget respects lowFidelity'
    );
    assert.match(env, /export function crowdFlashIntensity\(/, 'the pure flash envelope helper is exported');
    assert.match(env, /export function sandMoteMotionScale\(reducedMotion: boolean\): number \{\s*return reducedMotion \? 0\.3 : 1;/, 'reduced motion slows the motes to 0.3x');
    assert.match(
      env,
      /const flashRate =\s*\(1\.05 \+ crowdFervor \* 1\.55\) \* \(reducedMotion \? 0\.6 : 1\);/,
      'crowd fervor raises flash frequency; reduced motion slows it'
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
  'arena-imperial-inset': () => {
    const ui = source('src/components/CombatArena3D.tsx');
    assert.match(ui, /insetCamera: THREE\.PerspectiveCamera;/, 'the scene context owns a second inset camera');
    assert.match(
      ui,
      /new THREE\.PerspectiveCamera\(\s*CAMERA_FRAMINGS\.imperator\.fov,\s*ARENA_CAMERA_ANCHORS\.inset\.width \/ ARENA_CAMERA_ANCHORS\.inset\.height,/,
      'the inset camera aspect is the 284/152 anchor'
    );
    assert.match(ui, /insetCamera\.name = 'imperial_inset_camera';/, 'the inset camera is named');
    assert.match(
      ui,
      /insetCamera\.position\.set\(\.\.\.CAMERA_FRAMINGS\.imperator\.position\);/,
      'the inset camera shares the Imperator transform'
    );
    assert.match(
      ui,
      /if \(arenaShowActiveRef\.current && insetEligibleRef\.current(?: && !arenaTheatreCleanRef\.current)?\) \{/,
      'the inset renders only while an arenaShow exists and the shared eligibility gate is open'
    );
    assert.match(ui, /if \(w >= 600 && h >= 240\) \{/, 'the inset renders only at container width ≥600 and height ≥240');
    assert.match(
      ui,
      /const insetW = ARENA_CAMERA_ANCHORS\.inset\.width;\s*const insetH = ARENA_CAMERA_ANCHORS\.inset\.height;\s*const margin = ARENA_CAMERA_ANCHORS\.inset\.margin;/,
      'the inset rect comes from the shared anchor (284×152, 12 px margin)'
    );
    assert.match(ui, /const x = Math\.max\(0, w - insetW - margin\);/, 'the inset hugs the right edge and clamps');
    assert.match(ui, /const y = Math\.max\(0, Math\.min\(h - insetH, margin\)\);/, 'the inset sits at the bottom with a clamped margin');
    assert.match(ui, /renderer\.setScissorTest\(true\);/, 'the inset enables the scissor test');
    assert.match(ui, /renderer\.setViewport\(x, y, insetW, insetH\);/, 'the inset viewport is set');
    assert.match(ui, /renderer\.setScissor\(x, y, insetW, insetH\);/, 'the inset scissor is set');
    assert.match(ui, /renderer\.clearDepth\(\);/, 'the inset clears depth before rendering');
    assert.match(ui, /renderer\.render\(scene, insetCamera\);/, 'the inset camera renders the same scene');
    assert.match(ui, /renderer\.setScissorTest\(false\);/, 'the scissor test is restored');
    assert.match(
      ui,
      /renderer\.getSize\(renderSizeScratch\);\s*renderer\.setViewport\(0, 0, renderSizeScratch\.x, renderSizeScratch\.y\);/,
      'the main canvas viewport is restored after the inset'
    );
    const renderFrame = ui.indexOf('const renderFrame = () => {');
    assert.ok(renderFrame >= 0, 'renderFrame exists');
    const mainRender = ui.indexOf('renderer.render(scene, camera);', renderFrame);
    const insetRender = ui.indexOf('renderer.render(scene, insetCamera);', renderFrame);
    assert.ok(mainRender > renderFrame && insetRender > mainRender, 'the inset renders after the main frame');
    assert.match(ui, /insetCamera\.removeFromParent\(\);/, 'cleanup removes only the inset camera');

    assert.match(ui, /data-testid="imperial-inset"/, 'the inset overlay test id');
    assert.match(ui, /data-inset="imperial-box"/, 'the inset data hook');
    assert.match(ui, /className="absolute right-3 bottom-3 w-\[284px\] h-\[152px\] pointer-events-none z-20/, 'the overlay matches the inset rect and stacking');
    assert.match(ui, /IMPERIAL BOX · LIVE/, 'the inset top label');
    assert.match(ui, /\{spectacleImperatorLine\}/, 'the inset shows the current Imperator line');
    assert.match(ui, /\{arenaShow && insetEligible && \(/, 'the overlay mounts only for an arena show at the eligible size');
    assert.match(
      ui,
      /window\.innerWidth >= 768 &&\s*container\.clientWidth >= 600 &&\s*container\.clientHeight >= 240/,
      'the overlay mirrors the ≥768 viewport and ≥600×240 container threshold while clearing the narrow barker box'
    );
    assert.ok(ui.includes('insetEligibleRef.current = false;'), 'the eligibility ref resets when the show ends');
    assert.ok(ui.includes('if (!isSoftwareGl) renderer.shadowMap.needsUpdate = true;'), 'the shadow map updates once in the main pass');
    assert.ok(ui.includes('controls.maxPolarAngle = Math.PI * 0.49;'), 'the Imperator anchor is reachable under the polar clamp');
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
  },
  'arena-mob-momentum-ui': () => {
    const ui = source('src/components/CombatArena3D.tsx');
    assert.match(ui, /data-testid="arena-momentum"/, 'the momentum strip test id');
    assert.match(ui, /data-momentum=\{momentumView\.momentum\}/, 'the momentum data attribute');
    assert.match(ui, /data-surge=\{momentumView\.surgeActive\}/, 'the surge data attribute');
    assert.match(ui, /data-surge-count=\{momentumView\.surgeCount\}/, 'the surge count data attribute');
    assert.match(ui, /data-finished=\{Boolean\(arenaShow\.finished\)\}/, 'the finished data attribute');
    assert.match(ui, /THE MOB'S MOMENTUM/, 'the strip label');
    assert.match(
      ui,
      /Enemy falls \+[\s\S]{0,140}?house combos \+[\s\S]{0,140}?house falls cost/,
      'the calm copy uses the momentum constants'
    );
    assert.match(
      ui,
      /CROWD SURGE ACTIVE — \{Math\.ceil\(momentumView\.surgeRemainingMs \/ 1000\)\}s/,
      'the active countdown copy'
    );
    assert.match(
      ui,
      /House \+[\s\S]{0,160}?% damage ·[\s\S]{0,160}?% attack speed ·[\s\S]{0,160}?% move/,
      'the active effect readout uses the surge multipliers'
    );
    assert.match(ui, /The sand has settled/, 'the finished copy');
    assert.match(ui, /data-testid="arena-crowd-surge"/, 'the stage surge pill test id');
    assert.match(ui, /momentumView\?\.surgeActive && !stageHudHidden/, 'the surge pill hides in clean shots');
    assert.match(ui, /arenaAudio\.playArenaCrowd\('cheer'\)/, 'a new surge cheers');
    assert.match(ui, /arenaAudio\.playArenaCue\('war_horn'\)/, 'a new surge sounds the war horn');
    assert.match(ui, /const surgeCountSeenRef = useRef<number>\(surgeCount\);/, 'the last seen surge count ref is initialized from the engine');
    assert.match(ui, /const surgeLoadSeenRef = useRef<number>\(loadEpoch\);/, 'an App load epoch rebases the surge baseline');
    assert.match(ui, /const loaded = surgeLoadSeenRef\.current !== loadEpoch;/, 'a loaded save is detected before the beat');
    assert.match(
      ui,
      /const prev = surgeCountSeenRef\.current;\s*surgeCountSeenRef\.current = surgeCount;\s*if \(loaded\) return;\s*if \(surgeCount <= prev \|\| !arenaShowLive\) return;/,
      'the surge beat fires only on a greater count while live'
    );
    assert.match(
      ui,
      /if \(surgeCount <= prev \|\| !arenaShowLive\) return;[\s\S]{0,500}?triggerImperatorReaction\?\.\('awe'\);/,
      'a new surge triggers Imperator awe once'
    );
  },
  'arena-focus-mode': () => {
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
    assert.ok(!/setSurge|surgeFervor|SURGE_FERVOR/.test(arenaEnv), 'no surge-specific stadium handle method is added');
  },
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
  'arena-callings-boon-wiring': () => {
    const app = source('src/App.tsx');
    const panel = source('src/components/ArenaCallingsPanel.tsx');
    for (const [name, next] of [
      ['launchSpectatorBout', 'const launchOwnFighterBout = useCallback('],
      ['launchOwnFighterBout', '/** Wave 12–14 — the arena callings'],
    ] as const) {
      const fn = app.slice(app.indexOf(`const ${name} = useCallback(`), app.indexOf(next));
      assert.ok(fn.includes('calling?: ArenaCallingId'), `${name} takes an optional trailing calling id`);
      assert.ok(
        fn.includes('if (calling) encounter = applyArenaCallingBoon(encounter, campaign, calling);'),
        `${name} applies the boon only when a calling id is supplied`
      );
      const created = fn.indexOf('createCombatEncounter(');
      const applied = fn.indexOf('applyArenaCallingBoon(encounter, campaign, calling)');
      const started = fn.indexOf('startArenaShow(');
      assert.ok(created >= 0 && applied > created, `${name} applies the boon after creating the encounter`);
      assert.ok(started > applied, `${name} applies the boon before startArenaShow`);
    }
    assert.ok(app.includes("if (id === 'breeder') launched = launchSpectatorBout('monstrum_match', id, offer.spectacle.assetId);"));
    assert.ok(app.includes("else if (id === 'psychiatrist') launched = launchSpectatorBout('ludi_asyli', id, offer.spectacle.assetId);"));
    assert.ok(app.includes("else if (id === 'executioner') launched = launchSpectatorBout('poultry_spectacle', id, offer.spectacle.assetId);"));
    assert.ok(app.includes("else if (id === 'eugenicist') launched = launchSpectatorBout('monstrum_match', id, offer.spectacle.assetId);"));
    assert.ok(app.includes("else if (id === 'chemist') launched = launchSpectatorBout('captivi_arena', id, offer.spectacle.assetId);"));
    assert.ok(app.includes("else if (id === 'libitinarius') launched = launchSpectatorBout('ludi_asyli', id, offer.spectacle.assetId);"));
    assert.ok(
      app.includes("else if (id === 'beastmaster') launched = launchOwnFighterBout('beast_venatio', undefined, id);")
    );
    assert.ok(app.includes("launched = launchOwnFighterBout('slave_ludus', offer.spectacle.assetId, id);"));

    assert.ok(panel.includes('const { definition, progress, trade, spectacle, boon } = offer;'));
    for (const token of [
      'data-testid={`arena-calling-boon-${offer.id}`}',
      'data-boon-tier={boon.tier}',
      '<strong>{boon.label}</strong> — {boon.detail}',
      '${boon.label}: ${boon.detail}',
    ]) {
      assert.ok(panel.includes(token), `ArenaCallingsPanel must render the boon hook ${token}`);
    }
    assert.ok(!panel.includes('{boon.tier > 0 &&'), 'the boon line is not gated by tier');
    assert.ok(!panel.includes('{spectacleAvailable &&'), 'the boon line is not gated by availability');
    const boonAt = panel.indexOf('arena-calling-boon-');
    const titleAt = panel.indexOf('${boon.label}: ${boon.detail}');
    assert.ok(boonAt >= 0 && titleAt > boonAt, 'the button title includes the boon after the line');
    assert.ok(panel.includes('Purse ${spectaclePurse} DA. Lethal card.'), 'the existing purse/lethal title stays');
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
  'slave-identity-allocation-and-dedupe': () => {
    const strategy = source('src/game/strategyEngine.ts');
    assert.ok(strategy.includes('interface SlaveIdentityReservations'));
    assert.ok(
      strategy.includes('function slaveIdentityReservations(campaign: CampaignState): SlaveIdentityReservations')
    );
    assert.match(
      strategy,
      /const taken = slaveIdentityReservations\(campaign\);\s*\n\s*const captives = \[\s*\n\s*generateSlave\(campaign, nation\.name, 0, taken\),\s*\n\s*generateSlave\(campaign, nation\.name, 1, taken\),/,
      'a joined raid passes one shared reservations bucket to both captures'
    );
    assert.ok(strategy.includes('while (taken.ids.has(id) || taken.names.has(name))'));
    const market = source('src/game/slaveEconomyEngine.ts');
    assert.ok(market.includes('while (usedIds.has(id) || usedNames.has(name))'));
    const save = source('src/game/saveSystem.ts');
    assert.ok(save.includes('if (seenIds.has(slave.id as string)) return false;'));

    // Repeated same-cycle raids (two delegated, then two joined pairs) allocate unique ids and names.
    const base = createInitialCampaign(CALLING_PROFILE);
    const nation = base.nations.find((n) => n.stance !== 'subjugated')!;
    const strong: CampaignState = {
      ...base,
      dinarii: 5000,
      characterStats: { ...base.characterStats, might: 12 },
      civicSkills: { ...base.civicSkills, brawling: 30 },
      nations: base.nations.map((n) => (n.id === nation.id ? { ...n, garrisonPower: 1 } : n)),
    };
    let state = conductSlaveRaid(strong, nation.id, false);
    state = conductSlaveRaid(state, nation.id, false);
    state = conductSlaveRaid(state, nation.id, true);
    state = conductSlaveRaid(state, nation.id, true);
    const added = state.slaves.slice(base.slaves.length);
    assert.equal(added.length, 6, 'two delegated captives and two joined pairs all arrive');
    assert.equal(new Set(state.slaves.map((s) => s.id)).size, state.slaves.length);
    assert.equal(new Set(state.slaves.map((s) => s.name)).size, state.slaves.length);
    assert.ok(added.every((slave) => /^slave_\d+_\d+$/.test(slave.id)));

    // Auction purchases skip a used name (and id), advancing the slot instead of colliding.
    const marketBase: CampaignState = {
      ...callingCampaign(),
      dominance: 50,
      cycle: 1,
      dinarii: 1000,
      slaves: [callingSlave('slave_test', { name: 'Corvus 1-2' })],
    };
    const bought = buySlave(marketBase);
    assert.equal(bought.ok, true, bought.message);
    assert.equal(new Set(bought.state.slaves.map((s) => s.name)).size, bought.state.slaves.length);
    assert.notEqual(bought.state.slaves[1].name, 'Corvus 1-2');
    assert.match(bought.state.slaves[1].name, /^Sabina 1-3$/);

    // Load repair collapses duplicate slave ids to the first occurrence, keeping its state and other fields.
    const first = {
      id: 'slave_7_0',
      name: 'Livia 7-1',
      origin: 'Raid',
      health: 85,
      working: true,
      stats: {},
    };
    const broken = {
      ...callingCampaign(),
      slaves: [
        first,
        { ...first, health: 12, working: false },
        { ...first, id: 'slave_7_1', name: 'Corvus 7-2' },
      ],
    };
    const repaired = normalizeCampaign(broken as unknown as CampaignState);
    assert.deepEqual(
      repaired.slaves.map((s) => s.id),
      ['slave_7_0', 'slave_7_1'],
      'only the first occurrence of a duplicate id survives'
    );
    assert.equal(repaired.slaves[0].health, 85, 'the surviving duplicate keeps the first state');
    assert.equal(repaired.slaves[0].working, true);
    const twice = normalizeCampaign(JSON.parse(JSON.stringify(repaired)) as CampaignState);
    assert.deepEqual(
      twice.slaves.map((s) => s.id),
      ['slave_7_0', 'slave_7_1'],
      'the repair is idempotent'
    );
  },
  'office-practica-gate-and-common-contract': () => {
    assert.deepEqual([...OFFICE_PRACTICE_IDS], [
      'eugenicist',
      'chemist',
      'psychiatrist',
      'executioner',
      'libitinarius',
    ]);
    const ready = practiceCampaign();
    for (const id of OFFICE_PRACTICE_IDS) {
      const view = officePracticeView(ready, id);
      assert.equal(view.id, id);
      assert.equal(view.protocols.length, 3);
      assert.equal(view.officeHeld, true, `${id} is officeHeld under the Imperium`);
      assert.equal(
        view.protocols.every((p) => p.available),
        true,
        `${id} is available under the Imperium`
      );
      assert.equal(
        officePracticeView({ ...ready, currentOfficeId: id }, id).protocols.every((p) => p.available),
        true,
        `${id} is available to its own office holder`
      );
    }
    const wrongOffice = officePracticeView({ ...ready, currentOfficeId: 'eugenicist' }, 'chemist');
    assert.equal(wrongOffice.protocols[0].available, false);
    assert.equal(wrongOffice.officeHeld, false);
    assert.equal(wrongOffice.protocols[0].reason, 'Requires the office of Chemist (or the Imperium).');
    assert.equal(wrongOffice.subjects.length, 2, 'subjects (slave and prisoner) are previewed even when the office is not held');

    // Reason precedence: office gate → cycle → subjects → per-protocol costs.
    const unheld = practiceCampaign({
      currentOfficeId: 'chemist',
      slaves: [],
      dinarii: 0,
      energyStockpile: 0,
      officePractices: { lastCycle: { eugenicist: 3 } },
    });
    assert.equal(
      officePracticeView(unheld, 'eugenicist').protocols[0].reason,
      'Requires the office of Eugenicist (or the Imperium).'
    );
    const used = practiceCampaign({
      currentOfficeId: 'eugenicist',
      slaves: [],
      dinarii: 0,
      energyStockpile: 0,
      officePractices: { lastCycle: { eugenicist: 3 } },
    });
    assert.equal(officePracticeView(used, 'eugenicist').protocols[0].reason, 'Already practised this cycle.');
    const empty = practiceCampaign({
      currentOfficeId: 'eugenicist',
      slaves: [],
      dinarii: 0,
      energyStockpile: 0,
    });
    assert.equal(
      officePracticeView(empty, 'eugenicist').protocols[0].reason,
      'No living slave below Splice Tier 3 is available.'
    );
    const broke = practiceCampaign({ currentOfficeId: 'eugenicist', dinarii: 0, energyStockpile: 0 });
    assert.equal(
      officePracticeView(broke, 'eugenicist').protocols[0].reason,
      'Requires 60 DA and 15 energy.'
    );
    assert.equal(
      officePracticeView(practiceCampaign({ currentOfficeId: 'eugenicist', energyStockpile: 14 }), 'eugenicist')
        .protocols[0].reason,
      'Requires 15 energy.'
    );
    assert.equal(
      officePracticeView(practiceCampaign({ currentOfficeId: 'chemist', energyStockpile: 14 }), 'chemist')
        .protocols[0].reason,
      'Requires 15 energy.'
    );
    const psychiatristBroke = officePracticeView(
      practiceCampaign({ currentOfficeId: 'psychiatrist', dinarii: 14 }),
      'psychiatrist'
    );
    assert.equal(psychiatristBroke.protocols[0].reason, 'Requires 15 DA.');
    assert.equal(psychiatristBroke.protocols[1].available, true, 'Aversion costs 5 DA and stays available');
    assert.equal(psychiatristBroke.protocols[2].available, true, 'Conditioning costs 10 DA and stays available');
    assert.equal(
      officePracticeView(practiceCampaign({ currentOfficeId: 'psychiatrist', dinarii: 4 }), 'psychiatrist')
        .protocols[0].reason,
      'Requires 15 DA.'
    );
    assert.equal(
      officePracticeView(practiceCampaign({ currentOfficeId: 'psychiatrist', dinarii: 7 }), 'psychiatrist')
        .protocols[2].reason,
      'Requires 10 DA.'
    );
    const veryBroke = officePracticeView(
      practiceCampaign({ currentOfficeId: 'psychiatrist', dinarii: 0 }),
      'psychiatrist'
    );
    assert.equal(veryBroke.protocols[0].reason, 'Requires 15 DA.');
    assert.equal(veryBroke.protocols[1].reason, 'Requires 5 DA.');
    assert.equal(veryBroke.protocols[2].reason, 'Requires 10 DA.');

    // One practice per office per cycle; only a success stamps the lock.
    const base = practiceCampaign({ currentOfficeId: 'eugenicist' });
    const rejected = performOfficePractice(base, 'eugenicist', 'legion', 'not-a-subject');
    assert.equal(rejected.ok, false);
    assert.equal(rejected.state, base, 'a failed practice leaves the campaign untouched');
    assert.equal(rejected.message, 'Choose an eligible Living slave below Splice Tier 3.');
    assert.equal(officePracticeView(rejected.state, 'eugenicist').usedThisCycle, false);
    const done = performOfficePractice(base, 'eugenicist', 'legion', 'slot_s1');
    assert.equal(done.ok, true);
    assert.equal(done.state.officePractices?.lastCycle?.eugenicist, base.cycle);
    assert.equal(done.state.officePractices?.lastCycle?.chemist, undefined, 'the lock is per office');
    assert.equal(done.state.markusBriefing, done.message);
    assert.equal(officePracticeView(done.state, 'eugenicist').usedThisCycle, true);
    assert.equal(officePracticeView(done.state, 'chemist').usedThisCycle, false);
    const again = performOfficePractice(done.state, 'eugenicist', 'legion', 'slot_s1');
    assert.equal(again.ok, false);
    assert.equal(again.state, done.state);
    assert.equal(again.message, 'Already practised this cycle.');
    assert.equal(
      officePracticeView({ ...done.state, cycle: base.cycle + 1 }, 'eugenicist').usedThisCycle,
      false,
      'the next cycle reopens the office'
    );
    assert.equal(
      performOfficePractice(base, 'eugenicist', 'not-a-protocol', 'slot_s1').message,
      'Unknown protocol for the Eugenicist.'
    );
  },
  'office-practica-costs': () => {
    const expected: Record<string, [number, number]> = {
      eugenicist: [60, 15],
      chemist: [0, 15],
      executioner: [0, 0],
      libitinarius: [0, 0],
    };
    const ready = practiceCampaign();
    for (const id of OFFICE_PRACTICE_IDS) {
      if (id === 'psychiatrist') continue;
      const [da, energy] = expected[id];
      for (const p of officePracticeView(ready, id).protocols) {
        assert.equal(p.costDinarii, da, `${id} dinarii cost`);
        assert.equal(p.costEnergy, energy, `${id} energy cost`);
      }
    }
    // The Psychiatrist has per-protocol prices: Catharsis 15 DA, Aversion 5 DA, Conditioning 10 DA.
    const psych = officePracticeView(ready, 'psychiatrist');
    assert.deepEqual(
      psych.protocols.map((p) => [p.id, p.costDinarii, p.costEnergy]),
      [
        ['catharsis', 15, 0],
        ['aversion', 5, 0],
        ['conditioning', 10, 0],
      ]
    );
    assert.equal(psych.protocols.every((p) => p.ethicalDelta !== undefined), true);
    const eugenicist = performOfficePractice(ready, 'eugenicist', 'legion', 'slot_s1');
    assert.equal(eugenicist.state.dinarii, ready.dinarii - 60);
    assert.equal(eugenicist.state.energyStockpile, ready.energyStockpile - 15);
    const chemist = performOfficePractice(ready, 'chemist', 'fury', 'slot_s1');
    assert.equal(chemist.state.energyStockpile, ready.energyStockpile - 15, 'Wave 24: a draught costs 15 energy');
    assert.equal(chemist.state.dinarii, ready.dinarii);
    const catharsis = performOfficePractice(ready, 'psychiatrist', 'catharsis', 'slot_i1');
    assert.equal(catharsis.state.dinarii, ready.dinarii - 15);
    assert.equal(catharsis.state.energyStockpile, ready.energyStockpile);
    const aversion = performOfficePractice(ready, 'psychiatrist', 'aversion', 'slot_i1');
    assert.equal(aversion.state.dinarii, ready.dinarii - 5);
    const conditioning = performOfficePractice(ready, 'psychiatrist', 'conditioning', 'slot_i1');
    assert.equal(conditioning.state.dinarii, ready.dinarii - 10);
    const zeroCost: Array<[string, string, string]> = [
      ['executioner', 'quiet_mercy', 'slot_p1'],
      ['libitinarius', 'pyre', 'slot_r1'],
    ];
    for (const [id, protocol, subject] of zeroCost) {
      const out = performOfficePractice(ready, id as never, protocol, subject);
      assert.equal(out.ok, true);
      assert.equal(out.state.dinarii, ready.dinarii, `${id} takes no dinarii`);
      assert.equal(out.state.energyStockpile, ready.energyStockpile, `${id} takes no energy`);
    }
  },
  'office-practica-eugenicist-protocols': () => {
    const base = practiceCampaign({ currentOfficeId: 'eugenicist' });
    const view = officePracticeView(base, 'eugenicist');
    assert.deepEqual(view.protocols.map((p) => p.id), ['legion', 'venator', 'oracle']);
    for (const p of view.protocols) {
      assert.equal(p.costDinarii, 60);
      assert.equal(p.costEnergy, 15);
    }
    const expected = [
      ['legion', 'Legion Strain', { might: 8, resilience: 8, agility: 5, intellect: 5, charisma: 5, cunning: 5 }, 70],
      ['venator', 'Venator Strain', { might: 7, resilience: 5, agility: 9, intellect: 5, charisma: 5, cunning: 5 }, 72],
      ['oracle', 'Oracle Strain', { might: 5, resilience: 8, agility: 5, intellect: 9, charisma: 5, cunning: 5 }, 74],
    ] as const;
    for (const [protocolId, strain, stats, health] of expected) {
      const out = performOfficePractice(base, 'eugenicist', protocolId, 'slot_s1');
      assert.equal(out.ok, true, protocolId);
      const slave = out.state.slaves[0];
      assert.equal(slave.experimentalStrain, strain);
      assert.equal(slave.geneticTier, 2, 'one splice raises the tier by one');
      assert.equal(slave.health, health);
      for (const [stat, value] of Object.entries(stats)) {
        assert.equal(slave.stats[stat as keyof typeof slave.stats], value, `${protocolId} ${stat}`);
      }
      assert.equal(
        slave.psychState,
        protocolId === 'oracle' ? 'lucid' : 'steady',
        `${protocolId} psychState (Wave 24: every splice writes its own condition)`
      );
      if (protocolId === 'oracle') {
        assert.match(out.message, /The Oracle strain gains the Lucid arena condition\./);
      } else {
        assert.match(out.message, /The splice steadies the creature and clears any prior arena condition\./);
      }
      assert.equal(out.state.dinarii, base.dinarii - 60);
      assert.equal(out.state.energyStockpile, base.energyStockpile - 15);
      assert.equal(out.state.officePractices?.lastCycle?.eugenicist, base.cycle);
    }
    // Caps and clamps: stats 1–12, health 1–100, tier cap 3.
    const capped = practiceCampaign({
      currentOfficeId: 'eugenicist',
      slaves: [
        callingSlave('capped', {
          geneticTier: 2,
          health: 100,
          stats: { might: 11, agility: 11, intellect: 11, charisma: 11, cunning: 11, resilience: 11 },
        }),
      ],
    });
    const fromTierTwo = performOfficePractice(capped, 'eugenicist', 'legion', 'capped').state.slaves[0];
    assert.equal(fromTierTwo.geneticTier, 3, 'tier 2 → 3, never 4');
    assert.equal(fromTierTwo.stats.might, 12, 'stats clamp at 12');
    assert.equal(fromTierTwo.stats.resilience, 12);
    assert.equal(fromTierTwo.health, 90);
    assert.equal(
      performOfficePractice(capped, 'eugenicist', 'venator', 'capped').state.slaves[0].stats.agility,
      12
    );
    assert.equal(
      performOfficePractice(capped, 'eugenicist', 'oracle', 'capped').state.slaves[0].stats.intellect,
      12
    );
    const fragile = practiceCampaign({
      currentOfficeId: 'eugenicist',
      slaves: [callingSlave('fragile', { geneticTier: 0, health: 5 })],
    });
    assert.equal(
      performOfficePractice(fragile, 'eugenicist', 'legion', 'fragile').state.slaves[0].health,
      1,
      'health floors at 1'
    );
    assert.equal(
      performOfficePractice(fragile, 'eugenicist', 'legion', 'fragile').state.slaves[0].geneticTier,
      1,
      'tier 0 → 1'
    );
    // Tier 3 and the dead are not eligible.
    const excluded = practiceCampaign({
      currentOfficeId: 'eugenicist',
      slaves: [callingSlave('maxed', { geneticTier: 3 }), callingSlave('dead', { health: 0 })],
    });
    assert.equal(officePracticeView(excluded, 'eugenicist').subjects.length, 0);
    const mixed = practiceCampaign({
      currentOfficeId: 'eugenicist',
      slaves: [callingSlave('maxed', { geneticTier: 3 }), callingSlave('ok', { geneticTier: 1 })],
    });
    assert.equal(
      performOfficePractice(mixed, 'eugenicist', 'legion', 'maxed').ok,
      false,
      'a tier 3 subject is refused even when another subject is eligible'
    );
    // Wave 22: the legacy gene-vat experiment is contained at Tier 3 and shares the eugenicist cycle lock.
    const legacy = experimentGenetics(base, 'slot_s1');
    assert.equal(legacy.ok, true, legacy.message);
    assert.equal(legacy.state.officePractices?.lastCycle?.eugenicist, base.cycle, 'a success stamps the eugenicist cycle');
    assert.equal(legacy.state.dinarii, base.dinarii - 80, 'the legacy experiment still costs 80 DA');
    assert.equal(legacy.state.energyStockpile, base.energyStockpile - 20, 'and 20 energy');
    const legacyAgain = experimentGenetics(legacy.state, 'slot_s1');
    assert.equal(legacyAgain.ok, false, 'the legacy experiment cannot repeat in the same cycle');
    assert.equal(legacyAgain.message, 'Already practised this cycle.');
    assert.equal(legacyAgain.state, legacy.state, 'a same-cycle refusal charges nothing');
    const practiceAfterLegacy = performOfficePractice(legacy.state, 'eugenicist', 'legion', 'slot_s1');
    assert.equal(practiceAfterLegacy.ok, false, 'a legacy success locks the Office Practica eugenicist view');
    assert.equal(practiceAfterLegacy.message, 'Already practised this cycle.');
    assert.equal(officePracticeView(legacy.state, 'eugenicist').usedThisCycle, true);
    const legacyAfterPractice = experimentGenetics(
      performOfficePractice(base, 'eugenicist', 'legion', 'slot_s1').state,
      'slot_s1'
    );
    assert.equal(legacyAfterPractice.ok, false, 'an Office Practica success locks the legacy experiment');
    assert.equal(legacyAfterPractice.message, 'Already practised this cycle.');
    const tierThreeLegacy = experimentGenetics(excluded, 'maxed');
    assert.equal(tierThreeLegacy.ok, false);
    assert.equal(
      tierThreeLegacy.message,
      'Splice Tier 3 is complete — the Office Practica has no further strain to give.'
    );
    assert.equal(tierThreeLegacy.state, excluded, 'a Tier 3 refusal leaves the campaign untouched');
    assert.equal(tierThreeLegacy.state.dinarii, excluded.dinarii, 'and charges nothing');
  },
  'office-practica-chemist-protocols': () => {
    const base = practiceCampaign({ currentOfficeId: 'chemist' });
    const view = officePracticeView(base, 'chemist');
    assert.deepEqual(view.protocols.map((p) => p.id), ['fury', 'serenity', 'clarity']);
    assert.equal(view.targetLabel, 'Living slave or war captive');
    for (const p of view.protocols) {
      assert.equal(p.costDinarii, 0);
      assert.equal(p.costEnergy, 15);
    }
    const fury = performOfficePractice(base, 'chemist', 'fury', 'slot_s1');
    assert.equal(fury.ok, true);
    assert.equal(fury.state.slaves[0].psychState, 'feral');
    assert.equal(fury.state.slaves[0].lastDraught, 'Fury Tincture');
    assert.equal(fury.state.slaves[0].experimentalStrain, undefined, 'the Chemist no longer writes experimentalStrain');
    assert.equal(fury.state.slaves[0].chemistDoses, 1);
    assert.equal(fury.state.slaves[0].stats.might, 7);
    assert.equal(fury.state.slaves[0].health, 74);
    assert.equal(fury.state.slaves[0].geneticTier, 1, 'the Chemist leaves the tier alone');
    assert.equal(fury.state.energyStockpile, 85, 'Wave 24: the base 100 energy pays 15 for the draught');
    assert.equal(fury.state.dinarii, base.dinarii);
    const serene = performOfficePractice(base, 'chemist', 'serenity', 'slot_s1');
    assert.equal(serene.state.slaves[0].psychState, 'serene');
    assert.equal(serene.state.slaves[0].lastDraught, 'Serenity Draught');
    assert.equal(serene.state.slaves[0].stats.resilience, 7);
    assert.equal(serene.state.slaves[0].health, 88);
    const clarity = performOfficePractice(base, 'chemist', 'clarity', 'slot_s1');
    assert.equal(clarity.state.slaves[0].psychState, 'lucid');
    assert.equal(clarity.state.slaves[0].lastDraught, 'Clarity Tonic');
    assert.equal(clarity.state.slaves[0].stats.intellect, 7);
    assert.equal(clarity.state.slaves[0].stats.agility, 7);
    assert.equal(clarity.state.slaves[0].health, 80);
    // A pre-existing splice marker survives a Chemist draught.
    const spliced = practiceCampaign({
      currentOfficeId: 'chemist',
      slaves: [callingSlave('spliced', { experimentalStrain: 'Legion Strain' })],
    });
    const splicedOut = performOfficePractice(spliced, 'chemist', 'clarity', 'spliced').state.slaves[0];
    assert.equal(splicedOut.experimentalStrain, 'Legion Strain');
    assert.equal(splicedOut.lastDraught, 'Clarity Tonic');
    // Only the first two doses bump stats; the third still bends the mind and health.
    const dose1 = performOfficePractice(base, 'chemist', 'fury', 'slot_s1').state;
    const dose2 = performOfficePractice({ ...dose1, cycle: dose1.cycle + 1 }, 'chemist', 'serenity', 'slot_s1').state;
    assert.equal(dose2.slaves[0].chemistDoses, 2);
    assert.equal(dose2.slaves[0].stats.resilience, 7, 'the second dose still bumps');
    assert.equal(dose2.slaves[0].health, 82);
    const dose3 = performOfficePractice({ ...dose2, cycle: dose2.cycle + 1 }, 'chemist', 'clarity', 'slot_s1').state;
    assert.equal(dose3.slaves[0].chemistDoses, 2, 'the dose counter caps at 2');
    assert.equal(dose3.slaves[0].stats.intellect, 5, 'the third dose grants no intellect');
    assert.equal(dose3.slaves[0].stats.agility, 5, 'the third dose grants no agility');
    assert.equal(dose3.slaves[0].psychState, 'lucid', 'the third dose still sets the condition');
    assert.equal(dose3.slaves[0].lastDraught, 'Clarity Tonic');
    // Wave 22: a third+ dose leaves health unchanged as well as the attributes.
    const cappedDose = practiceCampaign({
      currentOfficeId: 'chemist',
      slaves: [callingSlave('capped', { health: 60, chemistDoses: 2, psychState: 'serene' })],
    });
    for (const [protocol, state, draught] of [
      ['fury', 'feral', 'Fury Tincture'],
      ['serenity', 'serene', 'Serenity Draught'],
      ['clarity', 'lucid', 'Clarity Tonic'],
    ] as const) {
      const capped = performOfficePractice(cappedDose, 'chemist', protocol, 'capped');
      assert.equal(capped.ok, true, capped.message);
      assert.equal(capped.state.slaves[0].health, 60, `${protocol}: a third+ dose leaves health unchanged`);
      assert.equal(capped.state.slaves[0].chemistDoses, 2);
      assert.equal(capped.state.slaves[0].psychState, state);
      assert.equal(capped.state.slaves[0].lastDraught, draught);
      assert.ok(
        capped.message.includes('The attributes are set; the draught only shifts the arena condition now.')
      );
    }
    const corruptDose = performOfficePractice(
      practiceCampaign({
        currentOfficeId: 'chemist',
        slaves: [callingSlave('over', { health: 60, chemistDoses: 99 })],
      }),
      'chemist',
      'serenity',
      'over'
    );
    assert.equal(corruptDose.state.slaves[0].health, 60, 'a corrupt over-cap counter counts as two doses');
    assert.equal(corruptDose.state.slaves[0].chemistDoses, 2);
    const overHealth = performOfficePractice(
      practiceCampaign({
        currentOfficeId: 'chemist',
        slaves: [callingSlave('overhealth', { health: 150, chemistDoses: 2 })],
      }),
      'chemist',
      'serenity',
      'overhealth'
    );
    assert.equal(overHealth.ok, true, overHealth.message);
    assert.equal(
      overHealth.state.slaves[0].health,
      100,
      'Wave 22: a third+ dose health is clamped finite 1..100 (150 → 100, no +8 heal)'
    );
    // Living at any tier; health clamps 1–100.
    const tierThree = practiceCampaign({
      currentOfficeId: 'chemist',
      slaves: [callingSlave('t3', { geneticTier: 3, health: 100 })],
    });
    assert.deepEqual(
      officePracticeView(tierThree, 'chemist').subjects.map((s) => s.id),
      ['t3', 'slot_p1'],
      'living slaves at any tier and prisoners are both eligible'
    );
    assert.equal(
      performOfficePractice(tierThree, 'chemist', 'serenity', 't3').state.slaves[0].health,
      100,
      'Serenity caps health at 100'
    );
    const low = practiceCampaign({
      currentOfficeId: 'chemist',
      slaves: [callingSlave('low', { health: 4 })],
    });
    assert.equal(
      performOfficePractice(low, 'chemist', 'fury', 'low').state.slaves[0].health,
      1,
      'Fury floors health at 1'
    );
    const dead = practiceCampaign({
      currentOfficeId: 'chemist',
      slaves: [callingSlave('dead', { health: 0 })],
    });
    assert.deepEqual(
      officePracticeView(dead, 'chemist').subjects.map((s) => s.id),
      ['slot_p1'],
      'a dead slave is excluded but prisoners are still eligible'
    );
    // War captives: all prisoners are targets after the slaves, and the Chemist only sets their psychState.
    const captiveView = officePracticeView(
      practiceCampaign({
        currentOfficeId: 'chemist',
        slaves: [callingSlave('slot_s1')],
        prisoners: [callingPrisoner('cap', { psychState: 'devout', broken: true, infoValue: 60 })],
      }),
      'chemist'
    );
    assert.deepEqual(captiveView.subjects.map((s) => s.id), ['slot_s1', 'cap']);
    assert.equal(
      captiveView.subjects[1].detail,
      'War captive · Devout — +15% max HP (min +2), +4 shield, −5% attack'
    );
    const captiveBase = practiceCampaign({
      currentOfficeId: 'chemist',
      slaves: [callingSlave('slot_s1')],
      prisoners: [callingPrisoner('cap', { infoValue: 60, broken: true })],
    });
    const captiveOut = performOfficePractice(captiveBase, 'chemist', 'fury', 'cap');
    assert.equal(captiveOut.ok, true);
    assert.equal(captiveOut.state.prisoners[0].psychState, 'feral');
    assert.equal(captiveOut.state.prisoners[0].infoValue, 60);
    assert.equal(captiveOut.state.prisoners[0].broken, true);
    assert.equal('chemistDoses' in captiveOut.state.prisoners[0], false, 'prisoners get no dose counter');
    assert.equal('lastDraught' in captiveOut.state.prisoners[0], false, 'prisoners get no lastDraught');
    assert.equal(captiveOut.state.slaves[0].psychState, undefined, 'the slave is untouched');
    assert.equal(captiveOut.state.slaves[0].chemistDoses, undefined);
    assert.equal(captiveOut.state.energyStockpile, captiveBase.energyStockpile - 15);
  },
  'office-practica-psychiatrist-protocols': () => {
    const base = practiceCampaign({ currentOfficeId: 'psychiatrist' });
    const view = officePracticeView(base, 'psychiatrist');
    assert.deepEqual(view.protocols.map((p) => p.id), ['catharsis', 'aversion', 'conditioning']);
    assert.deepEqual(
      view.protocols.map((p) => p.costDinarii),
      [15, 5, 10]
    );
    assert.deepEqual(
      view.protocols.map((p) => p.costEnergy),
      [0, 0, 0]
    );
    assert.deepEqual(
      view.protocols.map((p) => p.ethicalDelta),
      [2, -3, -2]
    );
    const catharsis = performOfficePractice(base, 'psychiatrist', 'catharsis', 'slot_i1');
    assert.equal(catharsis.ok, true);
    assert.equal(catharsis.state.asylumInmates[0].psyche, 70);
    assert.equal(catharsis.state.asylumInmates[0].criminalRecord, 20);
    assert.equal(catharsis.state.asylumInmates[0].psychState, 'serene');
    assert.equal(catharsis.state.ethicalScore, base.ethicalScore + 2);
    assert.equal(catharsis.state.dinarii, base.dinarii - 15);
    const aversion = performOfficePractice(base, 'psychiatrist', 'aversion', 'slot_i1');
    assert.equal(aversion.state.asylumInmates[0].psyche, 35);
    assert.equal(aversion.state.asylumInmates[0].criminalRecord, 30);
    assert.equal(aversion.state.asylumInmates[0].psychState, 'devout');
    assert.equal(aversion.state.ethicalScore, base.ethicalScore - 3);
    assert.equal(aversion.state.dinarii, base.dinarii - 5);
    const conditioning = performOfficePractice(base, 'psychiatrist', 'conditioning', 'slot_i1');
    assert.equal(conditioning.state.asylumInmates[0].psyche, 45);
    assert.equal(conditioning.state.asylumInmates[0].psychState, 'feral');
    assert.equal(conditioning.state.ethicalScore, base.ethicalScore - 2);
    assert.equal(conditioning.state.dinarii, base.dinarii - 10);
    assert.equal(conditioning.state.asylumInmates.length, 1, 'the inmate is not removed');
    // Clamps.
    const high = practiceCampaign({
      currentOfficeId: 'psychiatrist',
      asylumInmates: [callingInmate('hi', { psyche: 95, criminalRecord: 5 })],
    });
    const healed = performOfficePractice(high, 'psychiatrist', 'catharsis', 'hi').state.asylumInmates[0];
    assert.equal(healed.psyche, 100);
    assert.equal(healed.criminalRecord, 0);
    const low = practiceCampaign({
      currentOfficeId: 'psychiatrist',
      asylumInmates: [callingInmate('lo', { psyche: 3 })],
    });
    assert.equal(performOfficePractice(low, 'psychiatrist', 'aversion', 'lo').state.asylumInmates[0].psyche, 0);
    assert.equal(
      performOfficePractice(low, 'psychiatrist', 'conditioning', 'lo').state.asylumInmates[0].psyche,
      0
    );
    const floor = practiceCampaign({ currentOfficeId: 'psychiatrist', ethicalScore: -100 });
    assert.equal(
      performOfficePractice(floor, 'psychiatrist', 'aversion', 'slot_i1').state.ethicalScore,
      -100,
      'ethicalScore floors at -100'
    );
    const top = practiceCampaign({ currentOfficeId: 'psychiatrist', ethicalScore: 100 });
    assert.equal(
      performOfficePractice(top, 'psychiatrist', 'catharsis', 'slot_i1').state.ethicalScore,
      100,
      'ethicalScore caps at 100'
    );
    // Only non-enslaved inmates are subjects.
    const guarded = practiceCampaign({
      currentOfficeId: 'psychiatrist',
      asylumInmates: [callingInmate('ward', { enslaved: true })],
    });
    assert.equal(officePracticeView(guarded, 'psychiatrist').subjects.length, 0);
    const mixed = practiceCampaign({
      currentOfficeId: 'psychiatrist',
      asylumInmates: [callingInmate('ward', { enslaved: true }), callingInmate('free')],
    });
    assert.deepEqual(officePracticeView(mixed, 'psychiatrist').subjects.map((s) => s.id), ['free']);
  },
  'office-practica-executioner-protocols': () => {
    const base = practiceCampaign({
      currentOfficeId: 'executioner',
      dominance: 50,
      imperialSuspicion: 10,
      ethicalScore: 0,
    });
    const view = officePracticeView(base, 'executioner');
    assert.deepEqual(view.protocols.map((p) => p.id), ['public_example', 'rooster_farce', 'quiet_mercy']);
    for (const p of view.protocols) {
      assert.equal(p.costDinarii, 0);
      assert.equal(p.costEnergy, 0);
    }
    assert.equal(view.subjects[0].detail, 'war captive · intel 20');
    // Public Example: executed, removed, origin nation loses 2 stability, execution deed + remains.
    const nation = base.nations[0];
    assert.ok(nation, 'the fixture campaign has at least one nation');
    const nationBase = practiceCampaign({
      currentOfficeId: 'executioner',
      dominance: 50,
      imperialSuspicion: 10,
      ethicalScore: 0,
      nations: base.nations.map((n) => (n.id === nation.id ? { ...n, stability: 50 } : n)),
      prisoners: [callingPrisoner('slot_p1', { originNationId: nation.id, originNationName: nation.name })],
    });
    const publicExample = performOfficePractice(nationBase, 'executioner', 'public_example', 'slot_p1');
    assert.equal(publicExample.ok, true);
    assert.deepEqual(publicExample.state.prisoners, [], 'the prisoner is executed and removed');
    assert.equal(publicExample.state.dominance, 54);
    assert.equal(publicExample.state.imperialSuspicion, 7);
    assert.equal(publicExample.state.alignment.tyranny, nationBase.alignment.tyranny + 2);
    assert.equal(publicExample.state.ethicalScore, -4);
    assert.equal(publicExample.state.nations.find((n) => n.id === nation.id)?.stability, 48);
    assert.equal((publicExample.state.remains ?? []).length, (nationBase.remains ?? []).length + 1);
    const executionBody = (publicExample.state.remains ?? []).find((r) => r.name === 'Prisoner slot_p1');
    assert.ok(executionBody, 'the executed prisoner queues a remains record');
    assert.equal(executionBody.kind, 'prisoner');
    assert.equal(executionBody.cause, 'executed by the Carnifex (Public Example)');
    assert.equal(
      publicExample.state.deeds?.filter((d) => d.kind === 'execution').length,
      1,
      'an execution deed is recorded'
    );
    assert.equal(publicExample.message.includes('execution deed'), true);
    // Rooster Farce (Wave 22): 50 + round(intel × 1.1), default intel 20 → 72 DA.
    const rooster = performOfficePractice(base, 'executioner', 'rooster_farce', 'slot_p1');
    assert.equal(rooster.state.dinarii, 1072);
    assert.ok(rooster.message.includes('dinarii +72 (intel 20)'));
    assert.equal(rooster.state.dominance, 51);
    assert.equal(rooster.state.ethicalScore, -4);
    assert.equal(rooster.state.alignment.tyranny, base.alignment.tyranny + 1);
    assert.deepEqual(rooster.state.prisoners, []);
    assert.equal((rooster.state.remains ?? []).length, (base.remains ?? []).length + 1);
    const roosterBody = (rooster.state.remains ?? []).find((r) => r.name === 'Prisoner slot_p1');
    assert.ok(roosterBody, 'the rooster farce queues a remains record');
    assert.equal(roosterBody.kind, 'prisoner');
    assert.equal(rooster.state.deeds?.filter((d) => d.kind === 'execution').length, 1);
    const highIntel = performOfficePractice(
      practiceCampaign({ currentOfficeId: 'executioner', prisoners: [callingPrisoner('rich', { infoValue: 100 })] }),
      'executioner',
      'rooster_farce',
      'rich'
    );
    assert.equal(highIntel.state.dinarii, 1000 + 160, 'intel 100 pays 50 + 110 = 160 DA');
    assert.ok((highIntel.state.remains ?? []).some((r) => r.name === 'Prisoner rich'), 'the high-intel farce queues a body');
    const farceEffect = view.protocols.find((p) => p.id === 'rooster_farce')!.effect;
    assert.ok(
      farceEffect.includes(
        'Dinarii +50 plus 110% of the captive’s intelligence, dominance +1, tyranny +1, ethical score −4.'
      ),
      'the farce effect advertises the Wave 22 formula'
    );
    for (const [infoValue, payout] of [
      [-20, 50],
      [0, 50],
      [10, 61],
      [50, 105],
      [99, 159],
      [250, 160],
    ] as const) {
      const farce = performOfficePractice(
        practiceCampaign({
          currentOfficeId: 'executioner',
          prisoners: [callingPrisoner('farce', { infoValue })],
        }),
        'executioner',
        'rooster_farce',
        'farce'
      );
      assert.equal(farce.ok, true, farce.message);
      assert.equal(farce.state.dinarii, 1000 + payout, `intel ${infoValue} pays ${payout}`);
    }
    // Quiet Mercy releases the prisoner; no execution deed and no remains.
    const mercy = performOfficePractice(base, 'executioner', 'quiet_mercy', 'slot_p1');
    assert.equal(mercy.state.ethicalScore, 4);
    assert.equal(mercy.state.imperialSuspicion, 11);
    assert.deepEqual(mercy.state.prisoners, [], 'the prisoner leaves the cells');
    assert.equal((mercy.state.remains ?? []).length, (base.remains ?? []).length, 'no remains are queued by mercy');
    assert.equal(mercy.state.deeds?.filter((d) => d.kind === 'mercy').length, 1);
    assert.equal(mercy.state.deeds?.filter((d) => d.kind === 'execution').length ?? 0, 0);
    assert.equal(mercy.state.dominance, base.dominance, 'mercy leaves dominance alone');
    // Broken captives show their intel and broken tag in the subject detail.
    const brokenView = officePracticeView(
      practiceCampaign({
        currentOfficeId: 'executioner',
        prisoners: [callingPrisoner('brk', { infoValue: 37.6, broken: true })],
      }),
      'executioner'
    );
    assert.equal(brokenView.subjects[0].detail, 'war captive · intel 38 · broken');
    // Clamps.
    const high = practiceCampaign({
      currentOfficeId: 'executioner',
      dominance: 99,
      imperialSuspicion: 1,
      alignment: { ...base.alignment, tyranny: 99 },
    });
    const pe = performOfficePractice(high, 'executioner', 'public_example', 'slot_p1').state;
    assert.equal(pe.dominance, 100);
    assert.equal(pe.imperialSuspicion, 0);
    assert.equal(pe.alignment.tyranny, 100);
    const low = practiceCampaign({ currentOfficeId: 'executioner', ethicalScore: -100 });
    assert.equal(
      performOfficePractice(low, 'executioner', 'rooster_farce', 'slot_p1').state.ethicalScore,
      -100
    );
    const top = practiceCampaign({ currentOfficeId: 'executioner', ethicalScore: 100 });
    assert.equal(
      performOfficePractice(top, 'executioner', 'quiet_mercy', 'slot_p1').state.ethicalScore,
      100
    );
    // Any prisoner is eligible, including ones with no other qualifications.
    assert.deepEqual(
      officePracticeView(
        practiceCampaign({ currentOfficeId: 'executioner', prisoners: [callingPrisoner('a'), callingPrisoner('b')] }),
        'executioner'
      ).subjects.map((s) => s.id),
      ['a', 'b']
    );
  },
  'office-practica-libitinarius-protocols': () => {
    const base = practiceCampaign({
      currentOfficeId: 'libitinarius',
      dominance: 50,
      ethicalScore: 0,
      imperatorArenaFavor: 0,
      energyStockpile: 100,
    });
    const view = officePracticeView(base, 'libitinarius');
    assert.deepEqual(view.protocols.map((p) => p.id), ['pyre', 'grave', 'study']);
    for (const p of view.protocols) {
      assert.equal(p.costDinarii, 0);
      assert.equal(p.costEnergy, 0);
    }
    const pyre = performOfficePractice(base, 'libitinarius', 'pyre', 'slot_r1');
    assert.equal(pyre.ok, true);
    assert.deepEqual(pyre.state.remains, [], 'the remains are consumed');
    assert.equal(pyre.state.ethicalScore, 3);
    assert.equal(pyre.state.dominance, 51);
    const grave = performOfficePractice(base, 'libitinarius', 'grave', 'slot_r1');
    assert.equal(grave.state.ethicalScore, 2);
    assert.equal(grave.state.faithLevel, base.faithLevel + 2, 'Grave adds faith +2');
    assert.equal(grave.state.imperatorArenaFavor, 2);
    assert.deepEqual(grave.state.remains, []);
    const study = performOfficePractice(base, 'libitinarius', 'study', 'slot_r1');
    assert.equal(study.state.energyStockpile, 120);
    assert.equal(study.state.ethicalScore, -2);
    assert.equal(study.state.alignment.shadow, base.alignment.shadow + 1);
    // The aether grid caps the study: aetherCapacity is 300, or 500 with the void capacitor.
    assert.equal(aetherCapacity(base), 300);
    const fullGrid = practiceCampaign({
      currentOfficeId: 'libitinarius',
      energyStockpile: 300,
      imperatorArenaFavor: 199,
    });
    const fullStudy = performOfficePractice(fullGrid, 'libitinarius', 'study', 'slot_r1');
    assert.equal(fullStudy.ok, false, 'study is unavailable with no grid headroom');
    assert.equal(fullStudy.message, 'The aether grid has no room for another charge.');
    assert.equal(fullStudy.state, fullGrid, 'the refused study changes nothing and consumes no cycle lock');
    const fullGridView = officePracticeView(fullGrid, 'libitinarius');
    assert.equal(fullGridView.protocols[2].available, false);
    assert.equal(fullGridView.protocols[2].reason, 'The aether grid has no room for another charge.');
    assert.equal(fullGridView.protocols[0].available, true, 'Pyre stays available');
    assert.equal(fullGridView.protocols[1].available, true, 'Grave stays available');
    const nearFull = practiceCampaign({ currentOfficeId: 'libitinarius', energyStockpile: 290 });
    const nearFullStudy = officePracticeView(nearFull, 'libitinarius').protocols[2];
    assert.equal(nearFullStudy.available, true, 'Wave 22: any positive headroom makes study available');
    assert.equal(nearFullStudy.reason, '');
    const nearFullOut = performOfficePractice(nearFull, 'libitinarius', 'study', 'slot_r1');
    assert.equal(nearFullOut.ok, true, nearFullOut.message);
    assert.equal(nearFullOut.state.energyStockpile, 300, '290 gains 10 to reach the 300 grid');
    assert.match(nearFullOut.message, /energy \+10 within the aether grid’s capacity/);
    const partial = performOfficePractice(
      practiceCampaign({ currentOfficeId: 'libitinarius', energyStockpile: 281, ethicalScore: 0 }),
      'libitinarius',
      'study',
      'slot_r1'
    );
    assert.equal(partial.ok, true, partial.message);
    assert.equal(partial.state.energyStockpile, 300, '281 → 300 (+19)');
    assert.match(partial.message, /energy \+19 within the aether grid’s capacity/);
    assert.equal(partial.state.ethicalScore, -2, 'the full ethical cost is still paid on partial headroom');
    const oneRoom = performOfficePractice(
      practiceCampaign({ currentOfficeId: 'libitinarius', energyStockpile: 299 }),
      'libitinarius',
      'study',
      'slot_r1'
    );
    assert.equal(oneRoom.ok, true, oneRoom.message);
    assert.equal(oneRoom.state.energyStockpile, 300, '299 → 300 (+1)');
    assert.match(oneRoom.message, /energy \+1 within the aether grid’s capacity/);
    const twentyRoom = performOfficePractice(
      practiceCampaign({ currentOfficeId: 'libitinarius', energyStockpile: 280 }),
      'libitinarius',
      'study',
      'slot_r1'
    ).state;
    assert.equal(twentyRoom.energyStockpile, 300, '20 headroom fills the 300 grid exactly');
    const voidBase = practiceCampaign({
      currentOfficeId: 'libitinarius',
      energyStockpile: 480,
      researchedTechs: [...base.researchedTechs, 'void_capacitor'],
    });
    assert.equal(aetherCapacity(voidBase), 500);
    const voidStudy = performOfficePractice(voidBase, 'libitinarius', 'study', 'slot_r1').state;
    assert.equal(voidStudy.energyStockpile, 500, 'void_capacitor raises the cap to 500');
    const voidPartial = performOfficePractice(
      { ...voidBase, energyStockpile: 481 },
      'libitinarius',
      'study',
      'slot_r1'
    );
    assert.equal(voidPartial.ok, true, voidPartial.message);
    assert.equal(voidPartial.state.energyStockpile, 500, '481 fills 19 to the 500 capacitor cap');
    assert.match(voidPartial.message, /energy \+19 within the aether grid’s capacity/);
    assert.equal(
      officePracticeView({ ...voidBase, energyStockpile: 500 }, 'libitinarius').protocols[2].available,
      false,
      'a full 500 grid blocks study'
    );
    // Faith and arena-favour clamps.
    const fullGrave = performOfficePractice(
      practiceCampaign({ currentOfficeId: 'libitinarius', faithLevel: 100, imperatorArenaFavor: 199 }),
      'libitinarius',
      'grave',
      'slot_r1'
    ).state;
    assert.equal(fullGrave.faithLevel, 100);
    assert.equal(fullGrave.imperatorArenaFavor, 200);
    const floor = practiceCampaign({ currentOfficeId: 'libitinarius', ethicalScore: -100 });
    assert.equal(performOfficePractice(floor, 'libitinarius', 'study', 'slot_r1').state.ethicalScore, -100);
    const top = practiceCampaign({ currentOfficeId: 'libitinarius', ethicalScore: 100 });
    assert.equal(performOfficePractice(top, 'libitinarius', 'pyre', 'slot_r1').state.ethicalScore, 100);
  },
  'office-practica-subject-lists': () => {
    const base = practiceCampaign({
      currentOfficeId: 'imperator',
      slaves: [
        callingSlave('alive_tier2', { geneticTier: 2, health: 70, psychState: 'feral' }),
        callingSlave('dead', { geneticTier: 1, health: 0 }),
        callingSlave('alive_tier3', { geneticTier: 3, health: 60 }),
        callingSlave('alive_tier1', { geneticTier: 1, health: 80 }),
      ],
      asylumInmates: [
        callingInmate('free', { psyche: 50, enslaved: false, psychState: 'serene' }),
        callingInmate('enslaved', { psyche: 10, enslaved: true }),
      ],
      prisoners: [
        callingPrisoner('p1'),
        callingPrisoner('p2', { infoValue: 55, broken: true }),
      ],
      remains: [callingRemains('r1'), callingRemains('r2', { kind: 'other' })],
    });
    const eugenicist = officePracticeView(base, 'eugenicist');
    assert.deepEqual(eugenicist.subjects.map((s) => s.id), ['alive_tier2', 'alive_tier1']);
    assert.equal(eugenicist.targetLabel, 'Living slave below Splice Tier 3');
    assert.equal(eugenicist.subjects[0].detail, 'Splice tier 2 · health 70');
    const chemist = officePracticeView(base, 'chemist');
    assert.deepEqual(chemist.subjects.map((s) => s.id), ['alive_tier2', 'alive_tier3', 'alive_tier1', 'p1', 'p2']);
    assert.equal(chemist.targetLabel, 'Living slave or war captive');
    assert.equal(
      chemist.subjects[0].detail,
      'Health 70 · Feral — +15% attack (min +2), −10% max HP · Dose 0/2'
    );
    assert.equal(chemist.subjects[1].detail, 'Health 60 · Steady — no arena effect · Dose 0/2');
    assert.equal(
      chemist.subjects[2].detail,
      'Health 80 · Steady — no arena effect · Dose 0/2',
      'Wave 26: every living Chemist slave subject prints its clamped dose'
    );
    assert.equal(chemist.subjects[3].detail, 'War captive · Steady — no arena effect');
    assert.equal(chemist.subjects[4].detail, 'War captive · Steady — no arena effect');
    const psychiatrist = officePracticeView(base, 'psychiatrist');
    assert.deepEqual(psychiatrist.subjects.map((s) => s.id), ['free']);
    assert.equal(psychiatrist.targetLabel, 'Non-enslaved asylum inmate');
    assert.equal(psychiatrist.subjects[0].detail, 'Psyche 50 · Serene — +8 shield');
    const executioner = officePracticeView(base, 'executioner');
    assert.deepEqual(executioner.subjects.map((s) => s.id), ['p1', 'p2']);
    assert.deepEqual(executioner.subjects.map((s) => s.detail), [
      'war captive · intel 20',
      'war captive · intel 55 · broken',
    ]);
    assert.equal(executioner.targetLabel, 'War captive');
    const libitinarius = officePracticeView(base, 'libitinarius');
    assert.deepEqual(libitinarius.subjects.map((s) => s.id), ['r1', 'r2']);
    assert.deepEqual(libitinarius.subjects.map((s) => s.detail), [
      'awaiting the rites · Slave · Fell on the sand · cycle 1',
      'awaiting the rites · Other · Fell on the sand · cycle 1',
    ]);
    assert.equal(libitinarius.targetLabel, 'Remains awaiting the rites');
    // Empty-list copy for every office.
    const empty = practiceCampaign({
      currentOfficeId: 'imperator',
      slaves: [],
      asylumInmates: [],
      prisoners: [],
      remains: [],
    });
    assert.equal(
      officePracticeView(empty, 'eugenicist').protocols[0].reason,
      'No living slave below Splice Tier 3 is available.'
    );
    assert.equal(
      officePracticeView(empty, 'chemist').protocols[0].reason,
      'No living slave or war captive is available.'
    );
    assert.equal(
      officePracticeView(empty, 'psychiatrist').protocols[0].reason,
      'No non-enslaved asylum inmate is available.'
    );
    assert.equal(officePracticeView(empty, 'executioner').protocols[0].reason, 'No prisoner awaits sentence.');
    assert.equal(officePracticeView(empty, 'libitinarius').protocols[0].reason, 'No remains await the rites.');
    // A prisoner alone keeps the Chemist available.
    const captiveOnly = practiceCampaign({
      currentOfficeId: 'chemist',
      slaves: [],
      prisoners: [callingPrisoner('only')],
    });
    assert.deepEqual(officePracticeView(captiveOnly, 'chemist').subjects.map((s) => s.id), ['only']);
    assert.equal(officePracticeView(captiveOnly, 'chemist').protocols[0].available, true);
  },
  'office-practica-psych-arena': () => {
    assert.deepEqual(PSYCH_STATE_LABELS, {
      steady: 'Steady — no arena effect',
      feral: 'Feral — +15% attack (min +2), −10% max HP',
      serene: 'Serene — +8 shield',
      devout: 'Devout — +15% max HP (min +2), +4 shield, −5% attack',
      lucid: 'Lucid — +10% attack, +4 shield',
    });
    assert.equal(psychStateOf(undefined), 'steady');
    assert.equal(psychStateOf('bogus'), 'steady');
    assert.equal(psychStateOf('feral'), 'feral');
    assert.equal(psychStateLabel('bogus'), 'Steady — no arena effect');
    const withState = (
      state: 'feral' | 'serene' | 'devout' | 'lucid' | 'steady',
      via: 'slave' | 'inmate' | 'prisoner' = 'slave'
    ): CampaignState =>
      practiceCampaign(
        via === 'slave'
          ? { slaves: [callingSlave('subject', { psychState: state })] }
          : via === 'inmate'
            ? { asylumInmates: [callingInmate('subject', { psychState: state })] }
            : { prisoners: [callingPrisoner('subject', { psychState: state })] }
      );
    const makeCombat = (extra: Record<string, unknown> = {}): CombatState =>
      ({
        ...extra,
        units: [
          { id: 'ally_bout_subject', faction: 'player', hp: 50, maxHp: 100, attack: 20, shield: 2 },
          { id: 'slave_subject', faction: 'player', hp: 50, maxHp: 100, attack: 20, shield: 2 },
          { id: 'ally_subject', faction: 'player', hp: 50, maxHp: 100, attack: 20, shield: 2 },
          { id: 'pet_subject', faction: 'player', hp: 50, maxHp: 100, attack: 20, shield: 2 },
          { id: 'ally_bout_other', faction: 'player', hp: 50, maxHp: 100, attack: 20, shield: 2 },
        ],
      }) as unknown as CombatState;
    const feralCombat = makeCombat();
    const feralBefore = JSON.stringify(feralCombat);
    const feral = applySubjectPsychologyToEncounter(feralCombat, withState('feral'), 'subject');
    assert.notEqual(feral, feralCombat, 'a changed encounter is a new object');
    assert.equal(JSON.stringify(feralCombat), feralBefore, 'the input is never mutated');
    for (const i of [0, 1, 2, 3]) {
      assert.equal(feral.units[i].attack, 23, 'feral adds max(2, round(attack × 0.15))');
      assert.equal(feral.units[i].shield, 2);
      assert.equal(feral.units[i].maxHp, 90, 'feral subtracts max(1, round(maxHp × 0.10)) from maxHp');
      assert.equal(feral.units[i].hp, 50, 'hp is clamped to the new maxHp');
    }
    assert.equal(feral.units[4].attack, 20, 'a non-matching unit is untouched');
    const serene = applySubjectPsychologyToEncounter(makeCombat(), withState('serene'), 'subject');
    for (const i of [0, 1, 2, 3]) {
      assert.equal(serene.units[i].shield, 10, 'serene adds 8 shield');
      assert.equal(serene.units[i].attack, 20);
    }
    const devout = applySubjectPsychologyToEncounter(makeCombat(), withState('devout'), 'subject');
    for (const i of [0, 1, 2, 3]) {
      assert.equal(devout.units[i].maxHp, 115, 'devout adds max(2, round(maxHp × 0.15))');
      assert.equal(devout.units[i].hp, 65, 'hp rises by the same amount');
      assert.equal(devout.units[i].attack, 19, 'devout subtracts max(1, round(attack × 0.05)) floored at 1');
      assert.equal(devout.units[i].shield, 6, 'Wave 22: devout also adds +4 shield to the existing 2');
    }
    const lucid = applySubjectPsychologyToEncounter(makeCombat(), withState('lucid'), 'subject');
    for (const i of [0, 1, 2, 3]) {
      assert.equal(lucid.units[i].attack, 22, 'lucid adds round(attack × 0.10)');
      assert.equal(lucid.units[i].shield, 6, 'lucid adds 4 shield');
    }
    // The min bonuses: tiny units still get +2 attack / +2 maxHp, −1 maxHp and −1 attack.
    const tinyCombat = {
      units: [{ id: 'ally_subject', faction: 'player', hp: 3, maxHp: 5, attack: 4, shield: 0 }],
    } as unknown as CombatState;
    const tinyFeral = applySubjectPsychologyToEncounter(tinyCombat, withState('feral'), 'subject').units[0];
    assert.equal(tinyFeral.attack, 6, 'feral attack bonus floors at +2');
    assert.equal(tinyFeral.maxHp, 4, 'feral maxHp cost floors at −1');
    assert.equal(tinyFeral.hp, 3);
    const tinyDevout = applySubjectPsychologyToEncounter(tinyCombat, withState('devout'), 'subject').units[0];
    assert.equal(tinyDevout.maxHp, 7, 'devout maxHp bonus floors at +2');
    assert.equal(tinyDevout.hp, 5);
    assert.equal(tinyDevout.attack, 3, 'devout attack cost floors at −1');
    assert.equal(tinyDevout.shield, 4, 'devout adds +4 shield even on a tiny unit');
    // A missing maxHp is floored at the unit's current hp.
    const missingMax = {
      units: [{ id: 'ally_subject', faction: 'player', hp: 50, attack: 20, shield: 2 }],
    } as unknown as CombatState;
    const missingFeral = applySubjectPsychologyToEncounter(missingMax, withState('feral'), 'subject').units[0];
    assert.equal(missingFeral.maxHp, 45);
    assert.equal(missingFeral.hp, 45);
    const missingDevout = applySubjectPsychologyToEncounter(missingMax, withState('devout'), 'subject').units[0];
    assert.equal(missingDevout.maxHp, 58);
    assert.equal(missingDevout.hp, 58);
    assert.equal(missingDevout.shield, 6, 'the missing-maxHp devout still gets its +4 shield (2 + 4)');
    // steady / absent / invalid leaves the combat object unchanged.
    const steadyCombat = makeCombat();
    assert.equal(applySubjectPsychologyToEncounter(steadyCombat, withState('steady'), 'subject'), steadyCombat);
    assert.equal(applySubjectPsychologyToEncounter(steadyCombat, withState('feral'), 'nobody'), steadyCombat);
    assert.equal(applySubjectPsychologyToEncounter(steadyCombat, withState('feral'), undefined), steadyCombat);
    // The state is also found on an inmate and (Wave 18) a prisoner, and the spectator fighter id is the fallback.
    const viaInmate = applySubjectPsychologyToEncounter(makeCombat(), withState('lucid', 'inmate'), 'subject');
    assert.equal(viaInmate.units[0].attack, 22);
    const viaPrisoner = applySubjectPsychologyToEncounter(makeCombat(), withState('feral', 'prisoner'), 'subject');
    assert.equal(viaPrisoner.units[0].attack, 23);
    assert.equal(viaPrisoner.units[0].maxHp, 90);
    const spectatorCombat = makeCombat({ spectatorBout: { fighter: { id: 'subject' } } });
    assert.equal(applySubjectPsychologyToEncounter(spectatorCombat, withState('feral')).units[0].attack, 23);
    const explicitWins = applySubjectPsychologyToEncounter(
      makeCombat({ spectatorBout: { fighter: { id: 'nobody' } } }),
      withState('feral'),
      'subject'
    );
    assert.equal(explicitWins.units[0].attack, 23, 'the explicit subject id wins');
    assert.equal(
      applySubjectPsychologyToEncounter(
        makeCombat({ spectatorBout: { fighter: { id: 'nobody' } } }),
        withState('feral')
      ).units[0].attack,
      20,
      'an unknown fallback fighter id changes nothing'
    );
    // Only living player units with the four exact id shapes are touched.
    const sideAndDead = {
      units: [
        { id: 'ally_bout_subject', faction: 'enemy', hp: 50, maxHp: 100, attack: 20, shield: 2 },
        { id: 'slave_subject', faction: 'player', hp: 0, maxHp: 100, attack: 20, shield: 2 },
        { id: 'subject', faction: 'player', hp: 50, maxHp: 100, attack: 20, shield: 2 },
        { id: 'other_ally_subject', faction: 'player', hp: 50, maxHp: 100, attack: 20, shield: 2 },
      ],
    } as unknown as CombatState;
    assert.equal(
      applySubjectPsychologyToEncounter(sideAndDead, withState('feral'), 'subject'),
      sideAndDead,
      'enemies, the dead, the bare id and near-misses are untouched'
    );
    // hp is capped at the new maxHp.
    const nearFull = {
      units: [{ id: 'ally_subject', faction: 'player', hp: 95, maxHp: 100, attack: 20, shield: 0 }],
    } as unknown as CombatState;
    const nearFullOut = applySubjectPsychologyToEncounter(nearFull, withState('devout'), 'subject');
    assert.equal(nearFullOut.units[0].maxHp, 115);
    assert.equal(nearFullOut.units[0].hp, 110);
  },
  'office-practica-ui': () => {
    const panel = source('src/components/OfficePracticesPanel.tsx');
    for (const token of [
      'OFFICE_PRACTICE_IDS.map((id) => officePracticeView(campaign, id))',
      'data-testid="office-practices"',
      'Doctrinal Office Practica',
      'The Offices at Work',
      'Hold the office (or the Imperium) · one practice per office each cycle',
      'data-office-practice={view.id}',
      "data-practice-used={view.usedThisCycle ? 'true' : 'false'}",
      "data-practice-office-held={officeLocked ? 'false' : 'true'}",
      'PERFORMED THIS CYCLE',
      'OFFICE REQUIRED',
      'NOT READY',
      'READY',
      'aria-label={`${view.name} practice subject`}',
      'office-practice-subject-${view.id}',
      'view.subjects.length > 1',
      'view.subjects.some((subject) => subject.id === preferred)',
      'view.subjects[0]?.id',
      '{subject.name} — {subject.detail}',
      'const [subjectChoices, setSubjectChoices] = useState<Partial<Record<OfficePracticeId, string>>>({});',
      'setSubjectChoices((prev) => ({ ...prev, [view.id]: event.target.value }))',
      'office-practice-${view.id}-${protocol.id}',
      'const usable = protocol.available && hasSubject;',
      'disabled={!usable}',
      'onPerformOfficePractice(view.id, protocol.id, selectedSubjectId)',
      'data-testid="office-practica-psych-legend"',
      // Wave 18 accordion
      'const [openOffices, setOpenOffices] = useState<Partial<Record<OfficePracticeId, boolean>>>({});',
      'const firstReadyOffice = OFFICE_PRACTICE_IDS.find((id) => {',
      'const open = openOffices[view.id] ?? defaultOpen;',
      'data-testid={`office-practice-toggle-${view.id}`}',
      'aria-expanded={open}',
      'aria-controls={`office-practice-body-${view.id}`}',
      'hidden={!open}',
      'const officeLocked = !view.officeHeld;',
      "const reason = view.protocols.find((p) => !p.available)?.reason ?? '';",
      // Wave 18 art
      'const OFFICE_ART: Record<OfficePracticeId, string> = {',
      'eugenicist: ASSET_PATHS.officeEugenicistArt,',
      'chemist: ASSET_PATHS.officeChemistArt,',
      'psychiatrist: ASSET_PATHS.officePsychiatristArt,',
      'executioner: ASSET_PATHS.officeExecutionerArt,',
      'libitinarius: ASSET_PATHS.officeLibitinariusArt,',
      'src={OFFICE_ART[view.id]}',
      'src={ASSET_PATHS.officeMarkusAuditArt}',
      // Wave 18 Chancery Audit strip and per-protocol chips
      'data-testid="office-practica-audit"',
      "data-markus-in-power={inPower ? 'true' : 'false'}",
      'const inPower = isMarkusInPower(campaign) && !campaign.endingReached;',
      'Chancery Audit · Markus Vellus',
      'markusStandingTier(campaign.markusDispleasure)',
      'markusPurgeImminent(campaign)',
      'const auditLabel = CHANCERY_AUDIT_LABELS[protocol.auditVerdict];',
      'data-testid={`office-practice-audit-${view.id}-${protocol.id}`}',
      'data-audit-verdict={protocol.auditVerdict}',
      'CHANCERY_AUDIT_GLOSS[protocol.auditVerdict]',
      '“{protocol.auditRemark}”',
      'The Chancery is quiet.',
      'The Chancery has noted you.',
      'A debt to the Chancery is accruing.',
      'The Chancery will levy what it is owed.',
      'The Chancery is preparing a purge.',
      // Wave 18 legend derived from the shared labels
      'const psychLegend = ',
      'PSYCH_STATE_LABELS[state]',
      'Psychological states on the sand — {psychLegend}. Steady has no effect.',
      'asylum’s recovery and private-practice measure; it does not set the arena condition — care',
      'care',
      '(Rehabilitate) returns a patient to Steady.',
    ]) {
      assert.ok(panel.includes(token), `OfficePracticesPanel must render ${JSON.stringify(token)}`);
    }
    assert.equal(panel.includes('reason.startsWith('), false, 'no reason-string sniffing');
    assert.equal(panel.includes('Feral: +15% attack'), false, 'old hard-coded feral legend is gone');
    assert.equal(panel.includes('Serene: +8 shield'), false, 'old hard-coded serene legend is gone');
    assert.equal(panel.includes('Devout: +10% max'), false, 'old hard-coded devout legend is gone');
    assert.equal(panel.includes('Lucid: +5% attack and +3 shield'), false, 'old hard-coded lucid legend is gone');
    // The legend's derived text matches the engine labels.
    const derivedLegend = (['feral', 'serene', 'devout', 'lucid'] as const)
      .map((state) => `${state[0].toUpperCase()}${state.slice(1)}: ${PSYCH_STATE_LABELS[state].split(' — ')[1]}`)
      .join(' · ');
    assert.equal(
      derivedLegend,
      'Feral: +15% attack (min +2), −10% max HP · Serene: +8 shield · Devout: +15% max HP (min +2), +4 shield, −5% attack · Lucid: +10% attack, +4 shield'
    );
    const polity = source('src/components/PolityView.tsx');
    assert.ok(polity.includes("import { OfficePracticesPanel } from './OfficePracticesPanel';"));
    assert.ok(
      polity.includes(
        'onPerformOfficePractice: (officeId: OfficePracticeId, protocolId: string, subjectId: string) => void;'
      )
    );
    const callingIndex = polity.indexOf('<ArenaCallingsPanel');
    const practiceIndex = polity.indexOf('<OfficePracticesPanel');
    assert.ok(callingIndex > 0 && practiceIndex > callingIndex, 'practica mount after the callings panel');
    assert.ok(
      polity.slice(0, practiceIndex).lastIndexOf('<div className="lg:col-span-12">') > callingIndex,
      'practica gets its own full-width lg:col-span-12 cell after ArenaCallingsPanel'
    );
    const mount = polity.slice(practiceIndex, polity.indexOf('/>', practiceIndex) + 2);
    assert.ok(mount.includes('campaign={campaign}'));
    assert.ok(mount.includes('onPerformOfficePractice={onPerformOfficePractice}'));
  },
  'office-practica-app-wiring': () => {
    const app = source('src/App.tsx');
    assert.ok(
      app.includes(
        "import { applySubjectPsychologyToEncounter, performOfficePractice } from './game/officePractices';"
      )
    );
    assert.ok(app.includes('onPerformOfficePractice={performOfficePracticeAction}'));
    const start = app.indexOf('const performOfficePracticeAction = useCallback(');
    assert.ok(start > 0, 'App defines performOfficePracticeAction');
    const fnEnd = app.indexOf('/** Open a living-world arena challenge', start);
    const fn = app.slice(start, fnEnd);
    for (const token of [
      'performOfficePractice(campaign, officeId, protocolId, subjectId)',
      'if (!res.ok) {',
      'setCampaign(res.state);',
      'showToast(res.message);',
    ]) {
      assert.ok(fn.includes(token), `performOfficePracticeAction includes ${token}`);
    }
    assert.equal(fn.includes('setTheater('), false, 'a practice never switches screens');
    const spectatorStart = app.indexOf('const launchSpectatorBout = useCallback(');
    const ownStart = app.indexOf('const launchOwnFighterBout = useCallback(');
    const ownEnd = app.indexOf('/** Wave 12–14 — the arena callings', ownStart);
    assert.ok(spectatorStart > 0 && ownStart > spectatorStart && ownEnd > ownStart);
    for (const [name, slice] of [
      ['spectator', app.slice(spectatorStart, ownStart)],
      ['own-fighter', app.slice(ownStart, ownEnd)],
    ] as const) {
      assert.equal(
        slice.split('encounter = applySubjectPsychologyToEncounter(encounter, campaign, fighter.id);').length - 1,
        1,
        `${name} applies the chosen subject's psych state once`
      );
      const psychAt = slice.indexOf('applySubjectPsychologyToEncounter(encounter, campaign, fighter.id)');
      const boonAt = slice.indexOf(
        'if (calling) encounter = applyArenaCallingBoon(encounter, campaign, calling)'
      );
      assert.ok(psychAt > slice.indexOf('createCombatEncounter('), `${name}: psychology runs after the encounter exists`);
      assert.ok(psychAt < boonAt, `${name}: psychology runs before the calling boon`);
    }
  },
  'office-practica-save-compatibility': () => {
    assert.deepEqual(normalizeOfficePractices(null), {});
    assert.deepEqual(normalizeOfficePractices('nope'), {});
    assert.deepEqual(normalizeOfficePractices({}), {});
    assert.deepEqual(
      normalizeOfficePractices({
        lastCycle: {
          eugenicist: 4.9,
          chemist: -2,
          bogus: 3,
          psychiatrist: 'x',
          executioner: NaN,
          libitinarius: 7,
        },
      }),
      { lastCycle: { eugenicist: 4, chemist: 0, libitinarius: 7 } },
      'finite stamps are floored and clamped to non-negative; unknown ids and non-numbers are dropped'
    );
    const normalized = normalizeOfficePractices({ lastCycle: { eugenicist: 3 } });
    assert.deepEqual(normalizeOfficePractices(normalized), normalized, 'the normalizer is idempotent');
    assert.equal(normalizeOfficePractices({ lastCycle: { eugenicist: Infinity } }).lastCycle, undefined);
    assert.equal(normalizeOfficePractices({ lastCycle: {} }).lastCycle, undefined);
    // No seeding on a fresh campaign; legacy saves load an empty object; stray ids are dropped.
    const fresh = createInitialCampaign(CALLING_PROFILE);
    assert.equal(fresh.officePractices, undefined);
    assert.deepEqual(normalizeCampaign(fresh).officePractices, {});
    const customSave = {
      ...callingCampaign(),
      officePractices: { lastCycle: { eugenicist: 2, bogus: 9 } },
    };
    assert.deepEqual(
      normalizeCampaign(customSave as unknown as CampaignState).officePractices,
      { lastCycle: { eugenicist: 2 } }
    );
    // The optional slave/inmate/prisoner psych fields survive the roster normalizers.
    const withPsych = {
      ...callingCampaign(),
      slaves: [
        callingSlave('slave_psych', {
          psychState: 'lucid',
          experimentalStrain: 'Clarity Tonic',
          chemistDoses: 5,
          lastDraught: 'Clarity Tonic',
        }),
      ],
      asylumInmates: [callingInmate('inmate_psych', { psychState: 'devout' })],
      prisoners: [callingPrisoner('prisoner_psych', { psychState: 'feral' })],
    };
    const reloaded = normalizeCampaign(withPsych as unknown as CampaignState);
    assert.equal(reloaded.slaves[0].psychState, 'lucid');
    assert.equal(reloaded.slaves[0].experimentalStrain, 'Clarity Tonic');
    assert.equal(reloaded.slaves[0].lastDraught, 'Clarity Tonic');
    assert.equal(reloaded.slaves[0].chemistDoses, 2, 'chemistDoses is clamped to 0..2 and floored');
    assert.equal(reloaded.asylumInmates[0].psychState, 'devout');
    assert.equal(reloaded.prisoners[0].psychState, 'feral', 'Prisoner.psychState survives the object-array');
    const doseClamp = {
      ...callingCampaign(),
      slaves: [
        callingSlave('neg', { chemistDoses: -4 }),
        callingSlave('frac', { chemistDoses: 1.9 }),
        callingSlave('str', { chemistDoses: 'x' as unknown as number }),
        callingSlave('missing'),
      ],
    };
    const clamped = normalizeCampaign(doseClamp as unknown as CampaignState);
    assert.deepEqual(
      clamped.slaves.map((s) => s.chemistDoses),
      [0, 1, 0, 0],
      'chemistDoses normalizes to a whole number in 0..2 (missing/invalid → 0)'
    );
    // The save mapping and optional type declarations are wired in source.
    const save = source('src/game/saveSystem.ts');
    assert.ok(save.includes("import { normalizeOfficePractices } from './officePractices';"));
    assert.ok(save.includes('officePractices: (value) => normalizeOfficePractices(value),'));
    assert.ok(save.includes('chemistDoses: Math.max(0, Math.min(2, Math.floor(finiteNumber(slave.chemistDoses, 0)))),'));
    // The prisoner normalizer later gained the Wave 91 drug-habit clamp; the
    // office psych fields still normalize through the same array mapping.
    assert.match(save, /prisoners: \(value\) =>\s*objectArray<Record<string, unknown>>\(value\)\.map\(\(prisoner\) => \{/);
    assert.ok(save.includes('drugAddiction: clampNumber(prisoner.drugAddiction, 0, 100, 0),'));
    assert.equal(save.includes('chanceryAudit'), false, 'the Chancery Audit adds no save field');
    const types = source('src/game/types.ts');
    assert.ok(types.includes('export type PsychState ='));
    assert.ok(types.includes('psychState?: PsychState;'));
    assert.ok(types.includes('experimentalStrain?: string;'));
    assert.ok(types.includes('chemistDoses?: number;'));
    assert.ok(types.includes('lastDraught?: string;'));
    assert.ok(types.includes('export interface OfficePracticesState {'));
    assert.ok(types.includes('lastCycle?: Partial<Record<OfficePracticeId, number>>;'));
    assert.ok(types.includes('officePractices?: OfficePracticesState;'));
  },
  'office-practica-cross-links': () => {
    for (const rel of [
      'DOCUMENTATION.md',
      'docs/arena-callings.md',
      'docs/arena-breeding-gambling.md',
      'docs/gameplay-complete-guide.md',
      'docs/eugenics-doctrine.md',
      'docs/family-relationships.md',
    ]) {
      const doc = source(rel);
      assert.ok(doc.includes('Wave 16'), `${rel} mentions Wave 16`);
      assert.ok(doc.includes('docs/office-practica.md'), `${rel} links the owner guide`);
    }
    const owner = source('docs/office-practica.md');
    for (const link of [
      'docs/arena-callings.md',
      'docs/arena-breeding-gambling.md',
      'docs/gameplay-complete-guide.md',
      'docs/eugenics-doctrine.md',
      'docs/family-relationships.md',
    ]) {
      assert.ok(owner.includes(link), `the owner guide links ${link}`);
    }
    assert.ok(source('docs/arena-callings.md').includes('officePractices.lastCycle[officeId] === cycle'));
    assert.ok(source('docs/arena-breeding-gambling.md').includes('applySubjectPsychologyToEncounter'));
    assert.ok(source('docs/eugenics-doctrine.md').includes('experimentalStrain'));
    assert.ok(source('docs/family-relationships.md').includes('AsylumInmate.psychState'));
  },
  'world3d-office-pavilions': () => {
    const world = source('src/components/ImperiumWorld3DView.tsx');
    for (const token of [
      "offices: { label: 'Doctrinal Offices', pos: [0, 7.2, 13.5], target: [0, 0.4, 2.6] },",
      'OFFICE_PRACTICE_IDS.forEach((officeId) => {',
      'const view = officePracticeView(campaign, officeId);',
      'id: `entity_office_${officeId}`',
      'name: `Office of the ${view.name}`',
      "subtitle: `${view.latin} · ${held ? 'Your Office' : 'Not currently held'}`",
      "category: 'Doctrinal Office'",
      "actionLabel: 'Open Office Practica'",
      "actionTarget: { kind: 'office_practice' }",
      'imagePath: world.imagePath',
      'position: [world.x, 0, world.z]',
      'view.subjects.length',
      "| { kind: 'office_practice' };",
      'const officeGroup = new THREE.Group();',
      'officeGroup.position.set(meta.x, 0, meta.z);',
      'new THREE.CylinderGeometry(0.78, 0.92, 0.16',
      'new THREE.BoxGeometry(0.5, 0.95, 0.5)',
      'new THREE.TorusGeometry(0.32, 0.035',
      'new THREE.OctahedronGeometry(0.3, 0)',
      'new THREE.IcosahedronGeometry(0.3, 0)',
      'new THREE.SphereGeometry(0.27',
      'new THREE.ConeGeometry(0.28, 0.52, 4)',
      'new THREE.BoxGeometry(0.4, 0.4, 0.4)',
      'new THREE.MeshBasicMaterial({ color: meta.colorNum })',
      'addStaticLabel(officeGroup, meta.name, meta.color, 2.85, meta.latin);',
      'attachPickableTo(staticPickables, officeGroup, `entity_office_${officeId}`);',
      'const heldPlayableOffice = OFFICE_PRACTICE_IDS.find(',
      'offices: heldPlayableOffice',
      'entity_office_eugenicist',
      'data-testid="world3d-offices"',
      'data-testid={`world3d-office-chip-${officeId}`}',
      'aria-pressed={selected}',
      "jumpToLandmark('offices');",
      'setSelectedEntityId(`entity_office_${officeId}`);',
      '· Your office',
      'Doctrinal Office pavilion',
    ]) {
      assert.ok(world.includes(token), `ImperiumWorld3DView includes ${JSON.stringify(token)}`);
    }
    for (const [id, x, z, color, glyph, imagePath] of [
      ['eugenicist', '-5.4', '2.7', '#7CE0C9', 'octahedron', 'officeEugenicistArt'],
      ['chemist', '-2.8', '4.0', '#E6C7F5', 'icosahedron', 'officeChemistArt'],
      ['psychiatrist', '0', '4.4', '#8FB7FF', 'sphere', 'officePsychiatristArt'],
      ['executioner', '2.8', '4.0', '#F08E8E', 'cone', 'officeExecutionerArt'],
      ['libitinarius', '5.4', '2.7', '#D8B06A', 'cube', 'officeLibitinariusArt'],
    ] as const) {
      const start = world.indexOf(`  ${id}: {`);
      assert.ok(start > 0, `OFFICE_WORLD_META has ${id}`);
      const block = world.slice(start, world.indexOf('  },', start));
      for (const token of [
        `x: ${x},`,
        `z: ${z},`,
        `color: '${color}',`,
        `glyph: '${glyph}',`,
        `imagePath: ASSET_PATHS.${imagePath},`,
      ]) {
        assert.ok(block.includes(token), `OFFICE_WORLD_META.${id} includes ${token}`);
      }
    }
    assert.equal(world.includes('imagePath: ASSET_PATHS.loreEugenicist,'), false, 'Wave 18 dossier art replaced the lore plate');
    const sim = source('src/components/world3d/worldSimulators.ts');
    const keyStart = sim.indexOf('export function computeStructuralSceneKey(');
    const keyEnd = sim.indexOf('\n}', keyStart);
    assert.ok(keyStart > 0 && keyEnd > keyStart, 'computeStructuralSceneKey exists');
    const keySource = sim.slice(keyStart, keyEnd);
    assert.equal(keySource.includes('currentOfficeId'), false, 'the structural scene key needs no office fields');
    assert.equal(keySource.includes('officePractices'), false, 'the structural scene key needs no practice fields');
  },
  'world3d-office-dossier-wiring': () => {
    const world = source('src/components/ImperiumWorld3DView.tsx');
    assert.ok(world.includes('onOpenOfficePractica?: () => void;'));
    assert.ok(world.includes("if (act.kind === 'office_practice') {"));
    assert.ok(world.includes('if (onOpenOfficePractica) onOpenOfficePractica();'));
    assert.ok(world.includes("else onNavigateTheater('polity');"));
    const app = source('src/App.tsx');
    assert.match(app, /<ImperiumWorld3DView[\s\S]{0,900}onOpenOfficePractica=\{\(\) => \{/);
    const start = app.indexOf('onOpenOfficePractica={() => {');
    assert.ok(start > 0, 'App passes an onOpenOfficePractica handler');
    const handler = app.slice(start, start + 500);
    for (const token of [
      'setGuidePolityTab(null);',
      "window.setTimeout(() => setGuidePolityTab('arena'), 0);",
      "setTheater('polity');",
    ]) {
      assert.ok(handler.includes(token), `the App office handler includes ${JSON.stringify(token)}`);
    }
    const officeTest = source('src/game/world3dOfficesUi.test.ts');
    for (const token of ['entity_office_', 'world3d-office-chip-', 'onOpenOfficePractica']) {
      assert.ok(officeTest.includes(token), `world3dOfficesUi.test.ts covers ${token}`);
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
  'wave-17-cross-links': () => {
    for (const rel of [
      'DOCUMENTATION.md',
      'docs/arena-breeding-gambling.md',
      'docs/gameplay-complete-guide.md',
      'docs/arena-callings.md',
    ]) {
      const doc = source(rel);
      assert.ok(doc.includes('Wave 17'), `${rel} mentions Wave 17`);
      assert.ok(doc.includes('docs/office-practica.md'), `${rel} links the owner guide`);
    }
    const owner = source('docs/office-practica.md');
    for (const link of [
      'docs/arena-callings.md',
      'docs/arena-breeding-gambling.md',
      'docs/gameplay-complete-guide.md',
    ]) {
      assert.ok(owner.includes(link), `the owner guide links ${link}`);
    }
  },
  'office-practica-chancery-audit': (doc) => {
    assert.deepEqual(CHANCERY_AUDIT_LABELS, { sealed: 'SEALED', noted: 'NOTED', flagged: 'FLAGGED' });
    assert.deepEqual(CHANCERY_AUDIT_DELTA, { sealed: -1, noted: 0, flagged: 2 });
    assert.deepEqual(CHANCERY_AUDIT_GLOSS, {
      sealed: 'The ledger eases.',
      noted: 'Nothing is written.',
      flagged: 'The ledger is marked against you.',
    });
    const expected: Record<string, Record<string, [string, string]>> = {
      eugenicist: {
        legion: ['noted', 'Bulk is honest, and honesty is expensive. I note the purchase.'],
        venator: ['flagged', 'A hunter answers to blood, not to the ledger. I distrust an instrument I cannot audit.'],
        oracle: ['sealed', 'A mind that reads the crowd reads the board. Seal it.'],
      },
      chemist: {
        fury: ['flagged', 'A hammer with a heartbeat. Loud, costly, and yours to explain.'],
        serenity: ['sealed', 'A calm hand is a useful hand. Seal the draught.'],
        clarity: ['noted', 'A sharper mirror, noted. See that it reflects only what you own.'],
      },
      psychiatrist: {
        catharsis: ['noted', 'You opened a wound and called the weeping a cure. I note the charity.'],
        aversion: ['sealed', 'A patient taught to recoil from every soft thought. That is governance. Seal it.'],
        conditioning: ['flagged', 'You spend a patient to make a brute. The Chancery dislikes waste.'],
      },
      executioner: {
        public_example: ['noted', 'A sentence heard across the forum is a sentence the crowd thinks it owns. Note it.'],
        rooster_farce: ['sealed', 'The crowd laughs, the fisc fills, and no one looks at the throne. Seal it.'],
        quiet_mercy: ['flagged', 'Mercy is a private luxury. The ledger is public. I mark the sentiment.'],
      },
      libitinarius: {
        pyre: ['noted', 'Ash is tidy. The Chancery notes tidiness.'],
        grave: ['flagged', 'Marble keeps what the dead should have paid forward. I mark the sentiment.'],
        study: ['sealed', 'The dead make excellent maps. Seal it.'],
      },
    };
    for (const id of OFFICE_PRACTICE_IDS) {
      const view = officePracticeView(practiceCampaign(), id);
      assert.equal(view.protocols.length, 3);
      assert.equal(
        new Set(view.protocols.map((p) => p.auditVerdict)).size,
        3,
        `${id} must carry exactly one of each stamp`
      );
      assert.deepEqual(
        [...view.protocols.map((p) => p.auditVerdict)].sort(),
        ['flagged', 'noted', 'sealed'],
        `${id} stamps are one sealed, one noted, one flagged`
      );
      for (const p of view.protocols) {
        const [verdict, remark] = expected[id][p.id];
        assert.equal(p.auditVerdict, verdict, `${id} ${p.id} verdict`);
        assert.equal(p.auditRemark, remark, `${id} ${p.id} remark`);
        assert.deepEqual(chanceryAudit(id, p.id), { verdict, remark });
        assert.ok(doc.includes(remark), `the guide quotes the ${id} ${p.id} remark`);
      }
    }
    assert.deepEqual(chanceryAudit('eugenicist', 'bogus'), { verdict: 'noted', remark: '' });
    const inPowerBase = (): CampaignState =>
      practiceCampaign({
        currentOfficeId: 'eugenicist',
        markusTakeover: { cycle: 1, previousCompanionId: 'sentinel' },
        markusDispleasure: 50,
      });
    const base = inPowerBase();
    const sealed = applyChanceryAudit(base, 'eugenicist', 'oracle');
    assert.equal(sealed.verdict, 'sealed');
    assert.equal(sealed.inPower, true);
    assert.equal(sealed.delta, -1);
    assert.equal(sealed.state.markusDispleasure, 49);
    assert.notEqual(sealed.state, base, 'an effective audit returns a new campaign');
    const flagged = applyChanceryAudit(base, 'eugenicist', 'venator');
    assert.equal(flagged.delta, 2);
    assert.equal(flagged.state.markusDispleasure, 52);
    const noted = applyChanceryAudit(base, 'eugenicist', 'legion');
    assert.equal(noted.delta, 0);
    assert.equal(noted.state, base, 'NOTED writes nothing');
    // markusAttention.takenOver is the other in-power branch.
    const viaAttention = practiceCampaign({
      markusAttention: { tier: 4, noticeCount: 0, lastTutorCycle: 0, seenLineIds: [], takenOver: true },
      markusDispleasure: 10,
    });
    assert.equal(applyChanceryAudit(viaAttention, 'chemist', 'fury').state.markusDispleasure, 12);
    // Advisory when Markus is not in power or the ending has been reached.
    const advisoryBase = practiceCampaign({ markusDispleasure: 50 });
    const advisory = applyChanceryAudit(advisoryBase, 'eugenicist', 'oracle');
    assert.equal(advisory.inPower, false);
    assert.equal(advisory.delta, 0);
    assert.equal(advisory.state, advisoryBase);
    assert.equal(advisory.state.markusDispleasure, 50);
    const ended = applyChanceryAudit(
      { ...base, endingReached: 'apotheosis_divus' },
      'eugenicist',
      'oracle'
    );
    assert.equal(ended.inPower, false);
    assert.equal(ended.delta, 0);
    // Clamps: an effective delta of 0 at either bound, never below 0 or above 100.
    const zeroBase = practiceCampaign({
      markusTakeover: { cycle: 1, previousCompanionId: 'sentinel' },
      markusDispleasure: 0,
    });
    const atZero = applyChanceryAudit(zeroBase, 'eugenicist', 'oracle');
    assert.equal(atZero.delta, 0);
    assert.equal(atZero.state, zeroBase);
    const hundredBase = practiceCampaign({
      markusTakeover: { cycle: 1, previousCompanionId: 'sentinel' },
      markusDispleasure: 100,
    });
    const atHundred = applyChanceryAudit(hundredBase, 'eugenicist', 'venator');
    assert.equal(atHundred.delta, 0);
    assert.equal(atHundred.state, hundredBase);
    // Exact suffix shapes.
    const remark = 'A mind that reads the crowd reads the board. Seal it.';
    assert.equal(
      chanceryAuditSuffix('sealed', remark, -1, true),
      ` Chancery audit — SEALED: “${remark}” The ledger eases.`
    );
    assert.equal(
      chanceryAuditSuffix('noted', remark, 0, true),
      ` Chancery audit — NOTED: “${remark}”`
    );
    assert.equal(
      chanceryAuditSuffix('flagged', remark, 2, true),
      ` Chancery audit — FLAGGED: “${remark}” The ledger is marked against you.`
    );
    assert.equal(
      chanceryAuditSuffix('flagged', remark, 0, true),
      ` Chancery audit — FLAGGED: “${remark}”`,
      'a clamped STAMP gets no ledger sentence'
    );
    assert.equal(
      chanceryAuditSuffix('sealed', remark, -1, false),
      ` Chancery audit — SEALED (advisory): “${remark}”`
    );
    assert.equal(
      chanceryAuditSuffix('flagged', remark, 2, false),
      ` Chancery audit — FLAGGED (advisory): “${remark}”`,
      'advisory never carries a ledger sentence'
    );
    // Integration: the suffix is appended to the success message and markusBriefing; failures are untouched.
    const sealedRun = performOfficePractice(base, 'eugenicist', 'oracle', 'slot_s1');
    assert.equal(sealedRun.ok, true);
    assert.equal(sealedRun.state.markusDispleasure, 49);
    assert.ok(sealedRun.message.endsWith(` Chancery audit — SEALED: “${remark}” The ledger eases.`));
    assert.equal(sealedRun.state.markusBriefing, sealedRun.message);
    const notedRun = performOfficePractice(base, 'eugenicist', 'legion', 'slot_s1');
    assert.ok(
      notedRun.message.includes(
        ' Chancery audit — NOTED: “Bulk is honest, and honesty is expensive. I note the purchase.”'
      )
    );
    assert.equal(notedRun.message.includes('The ledger eases.'), false);
    assert.equal(notedRun.state.markusDispleasure, 50);
    const advisoryRun = performOfficePractice(
      practiceCampaign({ currentOfficeId: 'eugenicist', markusDispleasure: 50 }),
      'eugenicist',
      'oracle',
      'slot_s1'
    );
    assert.ok(advisoryRun.message.includes(' Chancery audit — SEALED (advisory): '));
    assert.equal(advisoryRun.message.includes('The ledger eases.'), false);
    assert.equal(advisoryRun.state.markusDispleasure, 50);
    const failedRun = performOfficePractice(base, 'eugenicist', 'oracle', 'missing');
    assert.equal(failedRun.ok, false);
    assert.equal(failedRun.state, base);
    assert.equal(failedRun.message.includes('Chancery audit'), false);
    // No direct levy/purge and no new save field: stepMarkusLedger remains the single collector.
    const officeEngine = source('src/game/officePractices.ts');
    assert.ok(officeEngine.includes("import { isMarkusInPower } from './markusLedger';"));
    assert.equal(officeEngine.includes('applyPurge('), false);
    assert.equal(officeEngine.includes('stepMarkusLedger('), false);
  },
  'office-practica-wave18-art': () => {
    const art: Array<[keyof typeof ASSET_PATHS, string]> = [
      ['officeEugenicistArt', 'office_eugenicist_magister_generis.jpg'],
      ['officeChemistArt', 'office_chemist_magister_chemiae.jpg'],
      ['officePsychiatristArt', 'office_psychiatrist_medicus_mentis.jpg'],
      ['officeExecutionerArt', 'office_executioner_carnifex_imperii.jpg'],
      ['officeLibitinariusArt', 'office_libitinarius_undertaker_of_the_marble.jpg'],
      ['officeMarkusAuditArt', 'office_chancery_markus_vellus_audit.jpg'],
    ];
    const gallery = source('docs/artwork-gallery.md');
    for (const [key, file] of art) {
      assert.equal(ASSET_PATHS[key], `/src/assets/images/${file}`, `${key} maps to ${file}`);
      assert.ok(gallery.includes(`src/assets/images/${file}`), `artwork-gallery catalogues ${file}`);
      assert.ok(gallery.includes(file), `artwork-gallery names ${file}`);
    }
    const center = source('src/components/OfficePracticesPanel.tsx');
    const world = source('src/components/ImperiumWorld3DView.tsx');
    for (const [key] of art.slice(0, 5)) {
      assert.ok(center.includes(`ASSET_PATHS.${key}`), `panel uses ${key}`);
      assert.ok(world.includes(`imagePath: ASSET_PATHS.${key},`), `3D offce dossier uses ${key}`);
    }
    assert.ok(center.includes('src={ASSET_PATHS.officeMarkusAuditArt}'), 'audit strip uses the Markus art');
    const catalog = source('src/game/artworkCatalog.ts');
    for (const [key] of art) {
      assert.ok(catalog.includes(`key: '${key}'`), `artworkCatalog catalogues ${key}`);
    }
    for (const [, file] of art) {
      const bytes = readFileSync(join(process.cwd(), 'src/assets/images', file));
      assert.ok(bytes.length > 0, `${file} exists and is non-empty`);
    }
  },
  'office-practica-wave18-ui': () => {
    const panel = source('src/components/OfficePracticesPanel.tsx');
    for (const token of [
      'const [openOffices, setOpenOffices] = useState<Partial<Record<OfficePracticeId, boolean>>>({});',
      'const firstReadyOffice = OFFICE_PRACTICE_IDS.find((id) => {',
      'campaign.currentOfficeId === view.id ||',
      "campaign.currentOfficeId === 'imperator' && view.id === firstReadyOffice",
      'const open = openOffices[view.id] ?? defaultOpen;',
      'data-testid={`office-practice-toggle-${view.id}`}',
      'aria-expanded={open}',
      'aria-controls={`office-practice-body-${view.id}`}',
      'setOpenOffices((prev) => ({ ...prev, [view.id]: !(prev[view.id] ?? defaultOpen) }))',
      '{!open && reason ? (',
      'id={`office-practice-body-${view.id}`}',
      'hidden={!open}',
      'const officeLocked = !view.officeHeld;',
      'data-testid="office-practica-audit"',
      "data-markus-in-power={inPower ? 'true' : 'false'}",
      'const inPower = isMarkusInPower(campaign) && !campaign.endingReached;',
      '{markusStandingLine(campaign)}',
      'Chancery Audit · Markus Vellus',
      'markusPurgeImminent(campaign)',
      'markusStandingTier(campaign.markusDispleasure)',
      'CHANCERY_AUDIT_LABELS[protocol.auditVerdict]',
      'data-testid={`office-practice-audit-${view.id}-${protocol.id}`}',
      'data-audit-verdict={protocol.auditVerdict}',
      '“{protocol.auditRemark}”',
      'CHANCERY_AUDIT_GLOSS[protocol.auditVerdict]',
      'title={tooltip}',
      'const tooltip = protocolTooltip(protocol);',
      'return `${protocol.available ? protocol.effect : `${protocol.reason} ${protocol.effect}`} — ${audit}`;',
      'const psychLegend = ',
      'PSYCH_STATE_LABELS[state]',
      'Psychological states on the sand — {psychLegend}. Steady has no effect.',
      'asylum’s recovery and private-practice measure; it does not set the arena condition — care',
      'The Shadow Chancellor reads every protocol before it is performed. SEALED eases his displeasure by 1 · FLAGGED adds 2 · NOTED writes nothing.',
      'The Shadow Chancellor keeps his verdicts in the margin — SEALED, NOTED, FLAGGED. They bind only once Markus Vellus has taken the Shadow Chancellor’s seat.',
    ]) {
      assert.ok(panel.includes(token), `OfficePracticesPanel (Wave 18) must include ${JSON.stringify(token)}`);
    }
    assert.equal(panel.includes('reason.startsWith('), false);
    assert.equal(panel.includes('Feral: +15% attack'), false);
    assert.equal(panel.includes('+10% max'), false);
    assert.equal(panel.includes('+5% attack and +3 shield'), false);
  },
  'arena-season-full-width': () => {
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
  'wave-18-cross-links': () => {
    for (const rel of [
      'DOCUMENTATION.md',
      'docs/arena-breeding-gambling.md',
      'docs/arena-callings.md',
      'docs/eugenics-doctrine.md',
      'docs/family-relationships.md',
      'docs/gameplay-complete-guide.md',
    ]) {
      const doc = source(rel);
      assert.ok(doc.includes('Wave 18'), `${rel} mentions Wave 18`);
      assert.ok(doc.includes('docs/office-practica.md'), `${rel} links the owner guide`);
    }
    const owner = source('docs/office-practica.md');
    for (const link of [
      'docs/arena-callings.md',
      'docs/arena-breeding-gambling.md',
      'docs/gameplay-complete-guide.md',
      'docs/eugenics-doctrine.md',
      'docs/family-relationships.md',
      'docs/artwork-gallery.md',
    ]) {
      assert.ok(owner.includes(link), `the owner guide links ${link}`);
    }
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
  },
  'undertaker-bleed-cap': () => {
    const cases: Array<[number, number]> = [
      [0, 0],
      [14, 0],
      [15, 1],
      [54, 1],
      [55, 2],
      [95, 2],
    ];
    for (const [stigmaBefore, expectedBleed] of cases) {
      const next = stepUndertakerLife({
        ...callingCampaign(),
        currentOfficeId: 'libitinarius',
        undertakerStigma: stigmaBefore,
        ethicalScore: 0,
      });
      assert.equal(
        next.ethicalScore,
        expectedBleed === 0 ? 0 : -expectedBleed,
        `stigma ${stigmaBefore} → ${Math.min(100, stigmaBefore + 5)} bleeds ${expectedBleed}`
      );
    }
    const engine = source('src/game/undertakerLifeEngine.ts');
    assert.ok(
      engine.includes('ethicalScore: clamp(campaign.ethicalScore - Math.min(2, Math.round(stigma / 40)), -100, 100),'),
      'the Wave 19 bleed is capped at −2 and clamped to −100..100'
    );
    assert.equal(engine.includes('Math.round(stigma / 20)'), false, 'the old uncapped bleed is gone');
    for (const rel of ['docs/family-relationships.md', 'docs/gameplay-complete-guide.md']) {
      assert.equal(source(rel).includes('round(stigma / 20)') && !source(rel).includes('no more `round(stigma / 20)`'),
        false,
        `${rel} no longer claims the old uncapped bleed`
      );
    }
  },
  'libitinarius-remains-legibility': () => {
    const kinds: Array<[RemainsRecord['kind'], string]> = [
      ['heir', 'Heir'],
      ['spouse', 'Spouse'],
      ['slave', 'Slave'],
      ['prisoner', 'Prisoner'],
      ['citizen', 'Citizen'],
      ['other', 'Other'],
    ];
    const base = practiceCampaign({
      remains: kinds.map(([kind]) => callingRemains(`r_${kind}`, { kind, cause: 'Fell on the sand', cycle: 7 })),
    });
    const view = officePracticeView(base, 'libitinarius');
    assert.equal(view.targetLabel, 'Remains awaiting the rites');
    assert.deepEqual(
      view.subjects.map((s) => s.detail),
      kinds.map(([, label]) => `awaiting the rites · ${label} · Fell on the sand · cycle 7`)
    );
    const unknown = practiceCampaign({
      remains: [callingRemains('r_bogus', { kind: 'bogus' as RemainsRecord['kind'], cause: 'Unknown end', cycle: 2 })],
    });
    assert.equal(
      officePracticeView(unknown, 'libitinarius').subjects[0].detail,
      'awaiting the rites · Other · Unknown end · cycle 2'
    );
    assert.ok(source('src/game/officePractices.ts').includes("targetLabel: 'Remains awaiting the rites'"));
  },
  'enslavement-psych-state': () => {
    const base = practiceCampaign({
      asylumInmates: [
        callingInmate('feral_inmate', { psychState: 'feral' }),
        callingInmate('plain_inmate'),
      ],
    });
    const feral = enslaveInmate(base, 'feral_inmate');
    assert.equal(feral.ok, true);
    const feralSlave = feral.state.slaves.find((s) => s.id === 'slave_asylum_feral_inmate');
    assert.equal(feralSlave?.psychState, 'feral', 'the psych state travels to the new slave');
    assert.equal(
      feral.state.asylumInmates.find((i) => i.id === 'feral_inmate')?.psychState,
      'steady',
      'the source inmate is cleared to steady'
    );
    assert.equal(feral.state.asylumInmates.find((i) => i.id === 'feral_inmate')?.enslaved, true);
    const plain = enslaveInmate(base, 'plain_inmate');
    assert.equal(plain.ok, true);
    const plainSlave = plain.state.slaves.find((s) => s.id === 'slave_asylum_plain_inmate');
    assert.equal('psychState' in (plainSlave ?? {}), false, 'an absent state does not invent a field');
    const engine = source('src/game/psychwarEngine.ts');
    assert.ok(engine.includes('...(inmate.psychState ? { psychState: inmate.psychState } : {}),'));
    assert.ok(
      engine.includes("i.id === inmateId ? { ...i, enslaved: true, psychState: 'steady' } : i"),
      'the source inmate is reset to steady on enslavement'
    );
    assert.ok(
      source('src/game/officePractices.ts').includes('s.id === `slave_asylum_${id}`'),
      'arena psych-state lookup follows an enslaved inmate to the slave twin'
    );
  },
  'wave-19-cross-links': () => {
    for (const rel of [
      'DOCUMENTATION.md',
      'docs/arena-callings.md',
      'docs/arena-breeding-gambling.md',
      'docs/gameplay-complete-guide.md',
      'docs/family-relationships.md',
      'docs/office-practica.md',
    ]) {
      const doc = source(rel);
      assert.ok(doc.includes('Wave 19'), `${rel} mentions Wave 19`);
    }
    for (const rel of [
      'DOCUMENTATION.md',
      'docs/arena-callings.md',
      'docs/arena-breeding-gambling.md',
      'docs/gameplay-complete-guide.md',
      'docs/family-relationships.md',
    ]) {
      assert.ok(source(rel).includes('docs/office-practica.md'), `${rel} links the office-practica owner guide`);
    }
    const owner = source('docs/office-practica.md');
    for (const link of [
      'docs/arena-callings.md',
      'docs/arena-breeding-gambling.md',
      'docs/gameplay-complete-guide.md',
      'docs/family-relationships.md',
    ]) {
      assert.ok(owner.includes(link), `the office guide links ${link}`);
    }
    for (const rel of [
      'DOCUMENTATION.md',
      'docs/arena-callings.md',
      'docs/arena-breeding-gambling.md',
      'docs/gameplay-complete-guide.md',
    ]) {
      assert.ok(source(rel).includes('arena-quick-nav'), `${rel} mentions the Arena quick nav`);
    }
  },
  'slave-grain-yield': () => {
    assert.equal(SLAVE_GRAIN_YIELD_PER_WORKER, 1, 'one grain per working slave');
    assert.equal(slaveFoodYield(callingSlave('y_idle')), 0, 'idle slaves yield nothing');
    assert.equal(slaveFoodYield(callingSlave('y_work', { working: true })), 1, 'working slaves tend one grain');
    const fed = stepSlaveEconomy({
      ...callingCampaign(),
      slaves: [callingSlave('y_full', { working: true, rations: 'full', health: 80, workRate: 40 })],
      foodStockpile: 10,
    });
    assert.equal(fed.foodStockpile, 9, '10 + 1 yielded − 2 eaten = 9 (net −1)');
    assert.equal(fed.dinarii, 1004, 'the working slave still banks 4 DA');
    assert.equal(fed.slaves[0].health, 80, 'a fed worker is unharmed');
    assert.equal(fed.markusBriefing, 'Slaves worked (+4 DA), tended 1 grain and consumed 2 food.');
    const reduced = stepSlaveEconomy({
      ...callingCampaign(),
      slaves: [callingSlave('y_reduced', { working: true, rations: 'reduced', health: 80, workRate: 40 })],
      foodStockpile: 0,
    });
    assert.equal(reduced.foodStockpile, 0, 'a reduced working slave eats exactly what they tend');
    assert.equal(reduced.slaves.length, 1, 'the worker survives an empty granary');
    assert.equal(reduced.slaves[0].health, 80, 'no starvation drain on a food-neutral worker');
    const idle = stepSlaveEconomy({
      ...callingCampaign(),
      slaves: [callingSlave('y_idle_full', { working: false, rations: 'full', health: 85, workRate: 40 })],
      foodStockpile: 0,
    });
    assert.equal(idle.slaves[0].health, 67, 'an idle full-ration slave still starves');
    assert.match(idle.markusBriefing ?? '', /the granary ran short and the pen is weakened/);
    const perished = stepSlaveEconomy({
      ...callingCampaign(),
      slaves: [callingSlave('y_dead', { health: 1, working: false, rations: 'full' })],
      foodStockpile: 0,
    });
    assert.equal(perished.slaves.length, 0, 'a lethal shortfall still kills');
    assert.match(perished.markusBriefing ?? '', /perished this cycle/);
    assert.equal(
      perished.markusBriefing?.includes('granary ran short'),
      false,
      'the perished message wins over the shortfall suffix'
    );
    const engine = source('src/game/slaveEconomyEngine.ts');
    const yieldStep = engine.indexOf('food = Math.min(SLAVE_GRAIN_CAP, food + foodYield);');
    const mealStep = engine.indexOf('if (food >= foodCost) {');
    assert.ok(yieldStep > 0 && mealStep > yieldStep, 'yield is added before meals are counted');
    assert.equal(
      engine.includes('health -= Math.max(3, Math.round(18 * (starvation / foodCost)));'),
      true,
      'starvation health loss is unchanged'
    );
  },
  'slave-grain-market': () => {
    assert.equal(SLAVE_GRAIN_BATCH, 25, 'batch');
    assert.equal(SLAVE_GRAIN_PRICE, 40, 'price');
    assert.equal(SLAVE_GRAIN_CAP, 10000, 'cap');
    const engine = source('src/game/slaveEconomyEngine.ts');
    const start = engine.indexOf('export function buySlaveGrain');
    const end = engine.indexOf('/** Put a captured slave to work. */');
    assert.ok(start > 0 && end > start, 'buySlaveGrain exists');
    const fnText = engine.slice(start, end);
    assert.equal(fnText.includes('canUseStageGatedFeature'), false, 'buySlaveGrain has no stage gate');
    assert.match(fnText, /clamp\(num\(campaign\.foodStockpile\), 0, SLAVE_GRAIN_CAP\)/, 'stock clamped 0..cap');
    assert.match(fnText, /food >= SLAVE_GRAIN_CAP/, 'full-granary refusal');
    assert.match(fnText, /num\(campaign\.dinarii\) < SLAVE_GRAIN_PRICE/, 'poor refusal');
    assert.match(
      fnText,
      /const added = Math\.min\(SLAVE_GRAIN_BATCH, SLAVE_GRAIN_CAP - food\);/,
      'batch clipped at cap'
    );
    assert.match(
      fnText,
      /dinarii: num\(campaign\.dinarii\) - SLAVE_GRAIN_PRICE,/,
      'exact 40 DA charged'
    );
    assert.match(fnText, /markusBriefing: message,/, 'message mirrored into briefing');
    const base = { ...callingCampaign(), foodStockpile: 10, dinarii: 100 };
    const bought = buySlaveGrain(base);
    assert.equal(bought.ok, true, bought.message);
    assert.equal(bought.state.foodStockpile, 35);
    assert.equal(bought.state.dinarii, 60);
    assert.equal(bought.message, 'Bought 25 grain for 40 DA — the pens are fed.');
    assert.equal(bought.state.markusBriefing, bought.message);
    assert.equal(base.foodStockpile, 10, 'input food untouched');
    assert.equal(base.dinarii, 100, 'input purse untouched');
    const full = buySlaveGrain({ ...base, foodStockpile: SLAVE_GRAIN_CAP + 50 });
    assert.equal(full.ok, false);
    assert.equal(full.message, 'The granary is already full.');
    assert.equal(full.state.foodStockpile, SLAVE_GRAIN_CAP + 50, 'a refusal returns the campaign untouched');
    const poor = buySlaveGrain({ ...base, dinarii: 39 });
    assert.equal(poor.ok, false);
    assert.equal(poor.message, 'Requires 40 DA to buy grain.');
    assert.equal(poor.state.dinarii, 39);
    const nearFull = buySlaveGrain({ ...base, foodStockpile: 9990 });
    assert.equal(nearFull.ok, true, nearFull.message);
    assert.equal(nearFull.state.foodStockpile, 10000, 'partial batch clipped at cap');
    assert.equal(nearFull.state.dinarii, 60, 'full price charged for a partial batch');
    assert.equal(nearFull.message, 'Bought 10 grain for 40 DA — the pens are fed.');
    const corrupt = buySlaveGrain({ ...base, foodStockpile: Number.NaN });
    assert.equal(corrupt.ok, true);
    assert.equal(corrupt.state.foodStockpile, 25, 'non-finite stock treated as 0');
    const corruptPurse = buySlaveGrain({ ...base, dinarii: Number.NaN });
    assert.equal(corruptPurse.ok, false, 'non-finite purse refuses');
    assert.equal(corruptPurse.message, 'Requires 40 DA to buy grain.');
  },
  'slave-grain-ui-wiring': () => {
    const polity = source('src/components/PolityView.tsx');
    for (const token of [
      'const livingSlaves = campaign.slaves.filter((slave) => Number.isFinite(slave.health) && slave.health > 0);',
      'const granaryUpkeep = livingSlaves.reduce((sum, slave) => sum + slaveFoodCost(slave), 0);',
      'const granaryYield = livingSlaves.reduce((sum, slave) => sum + slaveFoodYield(slave), 0);',
      'const granaryShortfall = Math.max(',
      'granaryUpkeep - granaryStock - granaryYield',
      'const granaryFull = granaryStock >= SLAVE_GRAIN_CAP;',
      'const granaryPurse = Number.isFinite(campaign.dinarii) ? campaign.dinarii : 0;',
      'const grainUnaffordable = granaryPurse < SLAVE_GRAIN_PRICE;',
      'data-testid="slave-grain-status"',
      'Food {granaryStock} · fields +{granaryYield} · upkeep {granaryUpkeep}',
      '· short {granaryShortfall}',
      'data-testid="slave-buy-grain"',
      'onClick={onBuySlaveGrain}',
      'disabled={granaryFull || grainUnaffordable}',
      'Buy Grain (+{SLAVE_GRAIN_BATCH} · {SLAVE_GRAIN_PRICE} DA)',
      'Requires ${SLAVE_GRAIN_PRICE} DA to buy grain.',
      'Buy ${SLAVE_GRAIN_BATCH} grain for ${SLAVE_GRAIN_PRICE} DA.',
      'onBuySlaveGrain: () => void;',
    ]) {
      assert.ok(polity.includes(token), `PolityView (Wave 20 grain UI) must include ${JSON.stringify(token)}`);
    }
    assert.match(
      polity,
      /const granaryStock = Number\.isFinite\(campaign\.foodStockpile\)\s*\?\s*Math\.max\(0, campaign\.foodStockpile\)\s*:\s*0;/,
      'granaryStock is finite and non-negative'
    );
    const app = source('src/App.tsx');
    assert.ok(app.includes('  buySlaveGrain,'));
    assert.ok(app.includes('onBuySlaveGrain={() => {'));
    const handlerAt = app.indexOf('onBuySlaveGrain={() => {');
    const handler = app.slice(handlerAt, handlerAt + 400);
    assert.match(handler, /setCampaign\(\(prev\) => \{/, 'uses a functional updater so rapid purchases do not drop updates');
    assert.match(handler, /const res = buySlaveGrain\(prev\);/, 'calls the pure action with the queued campaign');
    assert.match(handler, /return res\.state;/, 'stores the returned state');
    assert.match(handler, /showToast\(res\.message\);/, 'shows the result toast');
    assert.match(handler, /if \(res\.ok\) audioEngine\.playCoins\(\);/, 'plays the coin cue only on a successful purchase');
    assert.equal(source('src/game/saveSystem.ts').includes('granary'), false, 'no save field is added');
  },
  'wave-20-cross-links': () => {
    for (const rel of [
      'DOCUMENTATION.md',
      'docs/gameplay-complete-guide.md',
      'docs/servitude-and-the-slaver.md',
    ]) {
      assert.ok(source(rel).includes('Wave 20'), `${rel} mentions Wave 20`);
    }
    const gameplay = source('docs/gameplay-complete-guide.md');
    assert.ok(gameplay.includes('docs/servitude-and-the-slaver.md'), 'the gameplay guide links the servitude owner guide');
    assert.ok(
      source('docs/servitude-and-the-slaver.md').includes('docs/gameplay-complete-guide.md'),
      'the servitude guide links the gameplay guide'
    );
    assert.ok(
      source('DOCUMENTATION.md').includes('docs/servitude-and-the-slaver.md'),
      'the master directory links the servitude guide'
    );
    for (const id of ['slave-grain-yield', 'slave-grain-market', 'slave-grain-ui-wiring']) {
      assert.ok(DOC_PARITY_REGISTRY.some((entry) => entry.id === id), `the registry carries ${id}`);
    }
  },
  'slave-ration-policy': () => {
    assert.deepEqual([...SLAVE_RATION_POLICIES], ['all_full', 'idle_reduced', 'all_reduced'], 'policy order');
    const base = {
      ...callingCampaign(),
      dinarii: 777,
      foodStockpile: 42,
      slaves: [
        callingSlave('rp_wf', { working: true, rations: 'full', health: 80 }),
        callingSlave('rp_wr', { working: true, rations: 'reduced', health: 70 }),
        callingSlave('rp_if', { working: false, rations: 'full', health: 60 }),
        callingSlave('rp_ir', { working: false, rations: 'reduced', health: 50 }),
        callingSlave('rp_dead', { working: true, rations: 'reduced', health: 0 }),
      ],
    };
    const originalRations = base.slaves.map((s) => s.rations);
    const assertNoSwing = (state: CampaignState) => {
      assert.equal(state.dinarii, 777, 'DA unchanged');
      assert.equal(state.foodStockpile, 42, 'food unchanged');
      state.slaves.forEach((slave, index) => {
        const before = base.slaves[index];
        assert.equal(slave.health, before.health, 'health unchanged');
        assert.equal(slave.workRate, before.workRate, 'workRate unchanged');
        assert.equal(slave.working, before.working, 'working unchanged');
      });
    };

    const full = setSlaveRationPolicy(base, 'all_full');
    assert.equal(full.ok, true, full.message);
    assert.equal(full.state.markusBriefing, full.message, 'message mirrored into briefing');
    assert.equal(full.message, 'Ration policy set — full rations for the whole pen; 2 slaves changed.');
    assert.deepEqual(full.state.slaves.map((s) => s.rations), ['full', 'full', 'full', 'full', 'reduced']);
    assert.equal(full.state.slaves[4], base.slaves[4], 'dead slave untouched (same object)');
    assertNoSwing(full.state);
    assert.deepEqual(base.slaves.map((s) => s.rations), originalRations, 'input campaign not mutated');

    const idle = setSlaveRationPolicy(base, 'idle_reduced');
    assert.equal(idle.ok, true, idle.message);
    assert.equal(
      idle.message,
      'Ration policy set — full rations for workers and reduced rations for the idle; 2 slaves changed.'
    );
    assert.deepEqual(idle.state.slaves.map((s) => s.rations), ['full', 'full', 'reduced', 'reduced', 'reduced']);
    assert.equal(idle.state.slaves[4], base.slaves[4], 'dead slave untouched by idle_reduced');
    assertNoSwing(idle.state);
    assert.deepEqual(base.slaves.map((s) => s.rations), originalRations);

    const reduced = setSlaveRationPolicy(base, 'all_reduced');
    assert.equal(reduced.ok, true, reduced.message);
    assert.equal(reduced.message, 'Ration policy set — reduced rations for the whole pen; 2 slaves changed.');
    assert.deepEqual(reduced.state.slaves.map((s) => s.rations), ['reduced', 'reduced', 'reduced', 'reduced', 'reduced']);
    assert.equal(reduced.state.slaves[4], base.slaves[4], 'dead slave untouched by all_reduced');
    assertNoSwing(reduced.state);
    assert.deepEqual(base.slaves.map((s) => s.rations), originalRations);

    const again = setSlaveRationPolicy(reduced.state, 'all_reduced');
    assert.equal(again.ok, true, again.message);
    assert.equal(again.message, 'The pen already follows the ration policy: reduced rations for the whole pen.');
    assert.equal(again.state.markusBriefing, again.message);
    assert.deepEqual(
      again.state.slaves.map((s) => ({ ...s })),
      reduced.state.slaves.map((s) => ({ ...s })),
      'an already-compliant pen is unchanged'
    );

    const single = setSlaveRationPolicy(
      { ...base, slaves: [callingSlave('rp_one', { working: false, rations: 'full', health: 60 })] },
      'all_reduced'
    );
    assert.equal(single.ok, true, single.message);
    assert.equal(single.message, 'Ration policy set — reduced rations for the whole pen; 1 slave changed.');

    const bad = setSlaveRationPolicy(base, 'bogus' as never);
    assert.equal(bad.ok, false, 'invalid policy refused');
    assert.equal(bad.message, 'Unknown ration policy.');
    assert.equal(bad.state, base, 'invalid policy returns the campaign untouched');

    const empty = setSlaveRationPolicy({ ...base, slaves: [] }, 'all_full');
    assert.equal(empty.ok, false, 'empty pen refused');
    assert.equal(empty.message, 'No living slaves in the pens.');
    assert.equal(empty.state.slaves.length, 0);
    const deadOnly = setSlaveRationPolicy({ ...base, slaves: [base.slaves[4]] }, 'all_full');
    assert.equal(deadOnly.ok, false, 'no living slaves refused');
    assert.equal(deadOnly.message, 'No living slaves in the pens.');
    assert.equal(deadOnly.state.slaves[0], base.slaves[4], 'dead slave untouched on refusal');

    assert.equal(slaveFoodCost(callingSlave('rp_cost', { working: true, rations: 'full' })), 2, 'working full-ration cost stays 2');

    const engine = source('src/game/slaveEconomyEngine.ts');
    for (const token of [
      "export type SlaveRationPolicy = 'all_full' | 'idle_reduced' | 'all_reduced';",
      'export const SLAVE_RATION_POLICIES',
      'Unknown ration policy.',
      'No living slaves in the pens.',
      'full rations for the whole pen',
      'full rations for workers and reduced rations for the idle',
      'reduced rations for the whole pen',
      "`Ration policy set — ${label}; ${changed} slave${changed === 1 ? '' : 's'} changed.`",
      '`The pen already follows the ration policy: ${label}.`',
      'markusBriefing: message,',
      'if (num(s.health) <= 0) return s;',
      'if (s.rations === rations) return s;',
    ]) {
      assert.ok(engine.includes(token), `slaveEconomyEngine (Wave 21 ration policy) must include ${JSON.stringify(token)}`);
    }
  },
  'slave-discipline-idempotence': () => {
    const base = callingCampaign();
    const atHarder = callingSlave('di_harder', { workRate: 100, health: 50 });
    const harder = disciplineSlave({ ...base, slaves: [atHarder] }, atHarder.id, 'work_harder');
    assert.equal(harder.slaves[0], atHarder, 'work_harder at 100 returns the same slave');
    assert.equal(harder.slaves[0].health, 50, 'no health loss at the limit');
    assert.equal(
      harder.markusBriefing,
      'The slave is driven harder — more output, but the body wears thin.',
      'the command briefing is still recorded'
    );

    const atLess = callingSlave('di_less', { rations: 'reduced', health: 50 });
    const less = disciplineSlave({ ...base, slaves: [atLess] }, atLess.id, 'eat_less');
    assert.equal(less.slaves[0], atLess, 'eat_less on reduced returns the same slave');
    assert.equal(less.slaves[0].health, 50, 'no −4 at the limit');

    const atLighter = callingSlave('di_lighter', { workRate: 0, health: 50 });
    const lighter = disciplineSlave({ ...base, slaves: [atLighter] }, atLighter.id, 'work_less');
    assert.equal(lighter.slaves[0], atLighter, 'work_less at 0 returns the same slave');
    assert.equal(lighter.slaves[0].health, 50, 'no healing at the limit');

    const atMore = callingSlave('di_more', { rations: 'full', health: 50 });
    const more = disciplineSlave({ ...base, slaves: [atMore] }, atMore.id, 'eat_more');
    assert.equal(more.slaves[0], atMore, 'eat_more on full returns the same slave');
    assert.equal(more.slaves[0].health, 50, 'no free heal at the limit');

    const dead = callingSlave('di_dead', { health: 0, workRate: 40, rations: 'full' });
    const deadAfter = disciplineSlave({ ...base, slaves: [dead] }, dead.id, 'eat_less');
    assert.equal(deadAfter.slaves[0], dead, 'a dead slave is untouched');
    assert.equal(deadAfter.slaves[0].rations, 'full', 'a dead slave does not change rations');

    const hardWorker = callingSlave('di_hard', { workRate: 80, health: 85, rations: 'full' });
    const harder2 = disciplineSlave({ ...base, slaves: [hardWorker] }, hardWorker.id, 'work_harder');
    assert.equal(harder2.slaves[0].workRate, 100, 'normal work_harder still raises workRate to the cap');
    assert.equal(harder2.slaves[0].health, 81, 'normal work_harder still costs 4 health');

    const eater = callingSlave('di_eater', { workRate: 40, health: 85, rations: 'full' });
    const eatLess = disciplineSlave({ ...base, slaves: [eater] }, eater.id, 'eat_less');
    assert.equal(eatLess.slaves[0].rations, 'reduced');
    assert.equal(eatLess.slaves[0].health, 81, 'normal eat_less still costs 4 health');

    const lightWorker = callingSlave('di_light', { workRate: 20, health: 85, rations: 'full' });
    const workLess = disciplineSlave({ ...base, slaves: [lightWorker] }, lightWorker.id, 'work_less');
    assert.equal(workLess.slaves[0].workRate, 0);
    assert.equal(workLess.slaves[0].health, 91, 'normal work_less still heals 6');

    const hungry = callingSlave('di_hungry', { workRate: 40, health: 95, rations: 'reduced' });
    const eatMore = disciplineSlave({ ...base, slaves: [hungry] }, hungry.id, 'eat_more');
    assert.equal(eatMore.slaves[0].rations, 'full');
    assert.equal(eatMore.slaves[0].health, 100, 'normal eat_more heals 6 capped at 100');

    const engine = source('src/game/slaveEconomyEngine.ts');
    const start = engine.indexOf('export function disciplineSlave');
    const end = engine.indexOf('/**\n * Set the ration tier');
    assert.ok(start > 0 && end > start, 'disciplineSlave exists');
    const fnText = engine.slice(start, end);
    for (const token of [
      'if (workRate >= 100) return s;',
      "if (s.rations === 'reduced') return s;",
      'if (workRate <= 0) return s;',
      "if (s.rations === 'full') return s;",
      'health: clamp(health - 4, 1, 100)',
      'health: clamp(health + 6, 1, 100)',
    ]) {
      assert.ok(fnText.includes(token), `disciplineSlave must include ${JSON.stringify(token)}`);
    }
  },
  'slave-roster-food-detail': () => {
    const polity = source('src/components/PolityView.tsx');
    for (const token of [
      'onSetSlaveRationPolicy: (policy: SlaveRationPolicy) => void;',
      '  onSetSlaveRationPolicy,',
      'data-testid="slave-ration-policy"',
      'data-testid={`slave-ration-policy-${policy}`}',
      "'Full rations'",
      "'Full rations for every living slave.'",
      "'Workers full · idle reduced'",
      "'Working slaves keep full rations; idle slaves go to reduced rations.'",
      "'All reduced'",
      "'Reduced rations for every living slave.'",
      'onClick={() => onSetSlaveRationPolicy(policy)}',
      '<span>Eats {slaveFoodCost(slave)} · tends {slaveFoodYield(slave)}</span>',
      'disabled={slave.workRate >= 100}',
      "disabled={slave.rations === 'reduced'}",
      'disabled={slave.workRate <= 0}',
      "disabled={slave.rations === 'full'}",
      'disabled:opacity-40 disabled:cursor-not-allowed',
    ]) {
      assert.ok(polity.includes(token), `PolityView (Wave 21 ration UI) must include ${JSON.stringify(token)}`);
    }
    const app = source('src/App.tsx');
    assert.ok(app.includes('  setSlaveRationPolicy,'), 'App imports setSlaveRationPolicy');
    const handlerAt = app.indexOf('onSetSlaveRationPolicy={(policy) => {');
    assert.ok(handlerAt > 0, 'App passes onSetSlaveRationPolicy');
    const handler = app.slice(handlerAt, handlerAt + 400);
    assert.match(handler, /setCampaign\(\(prev\) => \{/, 'uses a functional updater so rapid orders do not drop updates');
    assert.match(handler, /const res = setSlaveRationPolicy\(prev, policy\);/, 'calls the pure action with the queued campaign');
    assert.match(handler, /return res\.state;/, 'stores the returned state');
    assert.match(handler, /showToast\(res\.message\);/, 'shows the result toast');
    assert.equal(source('src/game/saveSystem.ts').includes('rationPolicy'), false, 'no save field is added');
  },
  'wave-21-cross-links': () => {
    for (const rel of [
      'DOCUMENTATION.md',
      'docs/gameplay-complete-guide.md',
      'docs/servitude-and-the-slaver.md',
    ]) {
      assert.ok(source(rel).includes('Wave 21'), `${rel} mentions Wave 21`);
    }
    const gameplay = source('docs/gameplay-complete-guide.md');
    assert.ok(gameplay.includes('docs/servitude-and-the-slaver.md'), 'the gameplay guide links the servitude owner guide');
    assert.ok(
      source('docs/servitude-and-the-slaver.md').includes('docs/gameplay-complete-guide.md'),
      'the servitude guide links the gameplay guide'
    );
    assert.ok(
      source('DOCUMENTATION.md').includes('docs/servitude-and-the-slaver.md'),
      'the master directory links the servitude guide'
    );
    for (const id of ['slave-ration-policy', 'slave-discipline-idempotence', 'slave-roster-food-detail']) {
      assert.ok(DOC_PARITY_REGISTRY.some((entry) => entry.id === id), `the registry carries ${id}`);
    }
  },
  'office-practica-chancery-purse': () => {
    assert.equal(CHANCERY_PURSE_DA, 10, 'the marked-protocol stipend is 10 DA');
    const rotation = (cycle: number): string[] =>
      OFFICE_PRACTICE_IDS.map((id) => chanceryChoiceProtocolId(id, cycle));
    assert.deepEqual(rotation(0), ['legion', 'fury', 'catharsis', 'public_example', 'pyre']);
    assert.deepEqual(rotation(1), ['venator', 'serenity', 'aversion', 'rooster_farce', 'grave']);
    assert.deepEqual(rotation(2), ['oracle', 'clarity', 'conditioning', 'quiet_mercy', 'study']);
    assert.deepEqual(rotation(3), rotation(0), 'the docket wraps every three cycles');
    assert.deepEqual(rotation(4.9), rotation(1), 'fractional cycles floor');
    assert.deepEqual(rotation(-5), rotation(0), 'negative cycles clamp to zero');
    assert.deepEqual(rotation(Number.NaN), rotation(0), 'NaN cycles clamp to zero');
    assert.deepEqual(rotation(Number.POSITIVE_INFINITY), rotation(0), 'non-finite cycles clamp to zero');
    assert.equal(chanceryChoiceProtocolId('bogus' as never, 1), '', 'an unknown office returns an empty id');
    const powered = practiceCampaign({
      markusAttention: { tier: 4, noticeCount: 1, lastTutorCycle: 0, seenLineIds: [], takenOver: true },
      markusDispleasure: 50,
    });
    for (const id of OFFICE_PRACTICE_IDS) {
      const chosen = chanceryChoiceProtocolId(id, powered.cycle);
      const advisoryView = officePracticeView(practiceCampaign(), id);
      assert.ok(
        advisoryView.protocols.every((p) => p.markedForPurse === false),
        `${id}: advisory view marks no protocol for the purse`
      );
      const poweredView = officePracticeView(powered, id);
      assert.deepEqual(
        poweredView.protocols.filter((p) => p.markedForPurse).map((p) => p.id),
        [chosen],
        `${id}: only the cycle's docket protocol is marked in power`
      );
      const endedView = officePracticeView({ ...powered, endingReached: 'sovereign_leviathan' }, id);
      assert.ok(
        endedView.protocols.every((p) => p.markedForPurse === false),
        `${id}: endingReached disables the purse flag`
      );
    }
    // The marked protocol pays exactly 10 DA more in power, after the audit suffix.
    const markedId = chanceryChoiceProtocolId('chemist', powered.cycle); // cycle 3 % 3 = 0 → fury
    const advisoryRun = performOfficePractice(practiceCampaign(), 'chemist', markedId, 'slot_s1');
    const paidRun = performOfficePractice(powered, 'chemist', markedId, 'slot_s1');
    assert.equal(advisoryRun.ok, true, advisoryRun.message);
    assert.equal(paidRun.ok, true, paidRun.message);
    assert.equal(paidRun.state.dinarii, advisoryRun.state.dinarii + CHANCERY_PURSE_DA);
    const payable = officePracticeView(powered, 'chemist').protocols.find((p) => p.id === markedId)!;
    const auditDelta = applyChanceryAudit(powered, 'chemist', markedId).delta;
    const suffix = chanceryAuditSuffix(
      payable.auditVerdict,
      payable.auditRemark,
      auditDelta,
      true
    );
    const purseSentence = ` The Chancery’s Purse: ${payable.name} was marked on this cycle’s docket. His clerk counts out ${CHANCERY_PURSE_DA} DA.`;
    assert.ok(paidRun.message.endsWith(purseSentence), 'the exact purse sentence closes the message');
    assert.ok(paidRun.message.endsWith(`${suffix}${purseSentence}`), 'the purse follows the audit suffix');
    assert.equal(paidRun.state.markusBriefing, paidRun.message);
    assert.equal(
      paidRun.state.markusDispleasure,
      applyChanceryAudit(powered, 'chemist', markedId).state.markusDispleasure,
      'the purse does not change the audit delta'
    );
    assert.equal(paidRun.state.officePractices?.lastCycle?.chemist, powered.cycle);
    // An unmarked protocol in power pays nothing.
    const unmarkedId = officePracticeView(powered, 'chemist').protocols.find((p) => !p.markedForPurse)!.id;
    const unmarked = performOfficePractice(powered, 'chemist', unmarkedId, 'slot_s1');
    assert.equal(unmarked.ok, true, unmarked.message);
    assert.equal(unmarked.state.dinarii, 1000, 'an unmarked protocol receives no purse');
    assert.equal(unmarked.message.includes('The Chancery’s Purse:'), false);
    // Advisory, ending, failed and repeat attempts pay nothing.
    const advisory = performOfficePractice(practiceCampaign(), 'chemist', markedId, 'slot_s1');
    assert.equal(advisory.state.dinarii, 1000, 'out of power the purse pays nothing');
    assert.equal(advisory.message.includes('The Chancery’s Purse:'), false);
    const ended = performOfficePractice(
      { ...powered, endingReached: 'sovereign_leviathan' },
      'chemist',
      markedId,
      'slot_s1'
    );
    assert.equal(ended.ok, true, ended.message);
    assert.equal(ended.state.dinarii, 1000, 'after the ending the purse pays nothing');
    assert.equal(ended.message.includes('The Chancery’s Purse:'), false);
    assert.match(ended.message, /Chancery audit — .* \(advisory\):/);
    const missing = performOfficePractice(powered, 'chemist', markedId, 'nobody');
    assert.equal(missing.ok, false);
    assert.equal(missing.state, powered, 'a failed practice leaves the exact campaign untouched');
    assert.equal(missing.message.includes('Chancery'), false);
    const repeated = performOfficePractice(paidRun.state, 'chemist', markedId, 'slot_s1');
    assert.equal(repeated.ok, false);
    assert.equal(repeated.message, 'Already practised this cycle.');
    assert.equal(repeated.state, paidRun.state, 'a repeat cannot collect the purse twice');
    const otherOffice = performOfficePractice(paidRun.state, 'libitinarius', 'pyre', 'slot_r1');
    assert.equal(otherOffice.ok, true, otherOffice.message);
    assert.equal(otherOffice.state.dinarii, paidRun.state.dinarii + CHANCERY_PURSE_DA, 'another office can still collect its own purse');
    // NaN-safe purse arithmetic, and the marked purse stacks on the farce's own income.
    const nanPaid = performOfficePractice({ ...powered, dinarii: Number.NaN }, 'chemist', markedId, 'slot_s1');
    assert.equal(nanPaid.state.dinarii, 10, 'NaN dinarii is treated as 0 before the +10 purse');
    const farceId = chanceryChoiceProtocolId('executioner', powered.cycle);
    assert.equal(farceId, 'public_example');
    const farceBase = { ...powered, cycle: 4 }; // cycle 4 % 3 = 1 → rooster_farce
    const farce = performOfficePractice(farceBase, 'executioner', 'rooster_farce', 'slot_p1');
    assert.equal(farce.ok, true, farce.message);
    assert.equal(farce.state.dinarii, 1000 + 72 + CHANCERY_PURSE_DA, 'the farce pays 72 + the 10 DA marked purse');
    assert.ok(farce.message.endsWith(
      ' The Chancery’s Purse: Rooster Farce was marked on this cycle’s docket. His clerk counts out 10 DA.'
    ));
    // Source tokens and the no-save-field promise.
    const engine = source('src/game/officePractices.ts');
    for (const token of [
      'export const CHANCERY_PURSE_DA = 10;',
      'export function chanceryChoiceProtocolId(officeId: OfficePracticeId, cycle: number): string',
      'markedForPurse: boolean;',
      'markedForPurse: inPower && purseProtocolId === p.id,',
      'markedForPurse =',
      'audit.inPower && chanceryChoiceProtocolId(officeId, campaign.cycle) === protocolId',
      '` The Chancery’s Purse: ${protocol.name} was marked on this cycle’s docket. His clerk counts out ${CHANCERY_PURSE_DA} DA.`',
      '{ dinarii: Math.max(0, finite(audit.state.dinarii)) + CHANCERY_PURSE_DA }',
    ]) {
      assert.ok(engine.includes(token), `officePractices must contain ${JSON.stringify(token)}`);
    }
    const save = source('src/game/saveSystem.ts');
    assert.equal(save.includes('CHANCERY_PURSE'), false, 'the purse adds no save field');
    assert.equal(save.includes('markedForPurse'), false, 'the purse adds no save field');
    const panel = source('src/components/OfficePracticesPanel.tsx');
    for (const token of [
      'CHANCERY_PURSE_DA',
      'chanceryChoiceProtocolId',
      'data-testid="office-practice-purse-copy"',
      '`The Chancery’s Purse · this cycle he pays ${CHANCERY_PURSE_DA} DA for the marked rite in each office. His audit still takes its due.`',
      "'The Chancery’s Purse · the rite is marked in the margin; no stipend is paid while the seal is advisory.'",
      'data-testid={`office-practice-purse-${view.id}-${protocol.id}`}',
      '`His purse · +${CHANCERY_PURSE_DA} DA`',
      "'Marked in the margin'",
      'protocol.markedForPurse ||',
      '!inPower && chanceryChoiceProtocolId(view.id, campaign.cycle) === protocol.id',
      'rounded-full border px-1.5 font-mono-num text-[7px]',
    ]) {
      assert.ok(panel.includes(token), `OfficePracticesPanel must render ${JSON.stringify(token)}`);
    }
  },
  'office-practica-wave22-crests': () => {
    assert.deepEqual(Object.keys(OFFICE_CRESTS).sort(), [...OFFICE_PRACTICE_IDS].sort());
    for (const id of OFFICE_PRACTICE_IDS) {
      assert.equal(OFFICE_CRESTS[id], `/src/assets/images/crests/office_crest_${id}.jpg`);
      const bytes = readFileSync(join(process.cwd(), 'src/assets/images/crests', `office_crest_${id}.jpg`));
      assert.ok(bytes.length > 10_000, `${id} crest exists and is not empty`);
      // Minimal JPEG SOF parse: every crest must be 512×512.
      let dims: [number, number] | null = null;
      for (let i = 2; i + 9 < bytes.length; ) {
        if (bytes[i] !== 0xff) {
          i += 1;
          continue;
        }
        const marker = bytes[i + 1];
        const len = bytes.readUInt16BE(i + 2);
        if (marker >= 0xc0 && marker <= 0xc3) {
          dims = [bytes.readUInt16BE(i + 7), bytes.readUInt16BE(i + 5)];
          break;
        }
        i += 2 + len;
      }
      assert.deepEqual(dims, [512, 512], `${id} crest is 512×512`);
    }
    assert.equal(OFFICE_CHANCERY_CREST, '/src/assets/images/crests/office_crest_chancery_markus.jpg');
    const chancery = readFileSync(join(process.cwd(), 'src/assets/images/crests/office_crest_chancery_markus.jpg'));
    assert.ok(chancery.length > 10_000, 'the Chancery crest exists');
    const crests = source('src/game/officeCrests.ts');
    assert.ok(crests.includes('export const OFFICE_CRESTS: Record<OfficePracticeId, string> = {'));
    assert.ok(crests.includes('export const OFFICE_CHANCERY_CREST ='));
    // The crest layer deliberately stays out of the 97-plate catalogue.
    assert.equal(
      Object.values(ASSET_PATHS).some((value) => String(value).includes('/crests/')),
      false,
      'no crest is registered in ASSET_PATHS'
    );
    assert.equal(source('src/game/data.ts').includes('office_crest_'), false, 'no crest in data.ts');
    assert.equal(source('src/game/artworkCatalog.ts').includes('office_crest_'), false, 'no crest in artworkCatalog.ts');
    assert.equal(source('docs/artwork-gallery.md').includes('office_crest_'), false, 'the artwork gallery stays unchanged');
    const panel = source('src/components/OfficePracticesPanel.tsx');
    for (const token of [
      "import { OFFICE_CHANCERY_CREST, OFFICE_CRESTS } from '../game/officeCrests';",
      'src={OFFICE_CRESTS[view.id]}',
      'data-testid={`office-crest-${view.id}`}',
      'h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-[#C89B54]/70',
      'src={OFFICE_CHANCERY_CREST}',
      'data-testid="office-chancery-crest"',
      'h-20 w-20 shrink-0 rounded-full object-cover ring-1 ring-[#C89B54]/70',
      'grayscale opacity-60',
      'src={ASSET_PATHS.officeMarkusAuditArt}',
    ]) {
      assert.ok(panel.includes(token), `OfficePracticesPanel must include ${JSON.stringify(token)}`);
    }
    const world = source('src/components/ImperiumWorld3DView.tsx');
    for (const token of [
      "import { OFFICE_CRESTS } from '../game/officeCrests';",
      "selectedEntity.id.startsWith('entity_office_')",
      "const officeId = selectedEntity.id.slice('entity_office_'.length) as OfficePracticeId;",
      'const crest = OFFICE_CRESTS[officeId];',
      'src={crest}',
      'data-testid="world3d-office-dossier-crest"',
      'absolute bottom-2.5 left-2.5 h-20 w-20 rounded-full object-cover ring-1 ring-[#C89B54]/80',
    ]) {
      assert.ok(world.includes(token), `ImperiumWorld3DView must include ${JSON.stringify(token)}`);
    }
  },
  'office-practica-wave22-animation': () => {
    const world = source('src/components/ImperiumWorld3DView.tsx');
    for (const token of [
      'const officeAnimations: Array<{',
      '  pivot: THREE.Group;',
      '  ring: THREE.Mesh;',
      '  phase: number;',
      '  spin: number;',
      '  direction: number;',
      '}> = [];',
      'const glyphPivot = new THREE.Group();',
      'glyphPivot.position.y = 1.62;',
      'glyphPivot.add(glyph);',
      'officeGroup.add(glyphPivot);',
      'const sigilRing = new THREE.Mesh(',
      'new THREE.TorusGeometry(0.56, 0.022, isSoftwareGl ? 3 : 6, isSoftwareGl ? 12 : 28)',
      'color: meta.colorNum,',
      'transparent: true,',
      'opacity: 0.72,',
      'depthWrite: false,',
      'sigilRing.rotation.x = Math.PI / 2;',
      'sigilRing.position.y = 1.22;',
      'officeGroup.add(sigilRing);',
      'const officeIndex = officeAnimations.length;',
      'officeAnimations.push({',
      'pivot: glyphPivot,',
      'ring: sigilRing,',
      'phase: officeIndex * 1.2566,',
      'spin: 0.55 + officeIndex * 0.05,',
      'direction: officeIndex % 2 === 0 ? 1 : -1,',
      'for (const sigil of officeAnimations) {',
      'sigil.pivot.rotation.y = simElapsed * sigil.spin * holoRate + sigil.phase;',
      'sigil.pivot.position.y =',
      '1.62 + Math.sin(simElapsed * 1.6 + sigil.phase) * 0.07 * (reducedMotion ? 0.2 : 1);',
      'sigil.ring.rotation.z = simElapsed * 0.45 * sigil.direction * holoRate;',
      'sigil.ring.scale.setScalar(',
      '1 + Math.sin(simElapsed * 2.0 + sigil.phase) * 0.07 * (reducedMotion ? 0.2 : 1)',
      'addStaticLabel(officeGroup, meta.name, meta.color, 2.85, meta.latin);',
      'attachPickableTo(staticPickables, officeGroup, `entity_office_${officeId}`);',
    ]) {
      assert.ok(world.includes(token), `ImperiumWorld3DView must include ${JSON.stringify(token)}`);
    }
    assert.equal(world.includes('officeGroup.add(glyph);'), false, 'the old direct glyph add is gone');
    assert.equal(
      world.split('officeAnimations.push(').length - 1,
      2,
      'four generic pavilion entries + the bespoke Eugenecist fifth sigil',
    );
    assert.ok(
      world.includes('eugenicistGlyphPivot.position.set(-0.62, 2.95, -0.26)'),
      'the Eugenecist pavilion carries its restored fifth sigil above the vat',
    );
    assert.equal(world.split('for (const sigil of officeAnimations)').length - 1, 1, 'one sigil loop');
    assert.equal(world.includes('THREE.TorusGeometry(0.56, 0.022,'), true);
  },
  'eugenics-gene-vat-wave22': () => {
    const base = practiceCampaign({ currentOfficeId: 'eugenicist' });
    const first = experimentGenetics(base, 'slot_s1');
    assert.equal(first.ok, true, first.message);
    assert.equal(first.state.officePractices?.lastCycle?.eugenicist, base.cycle);
    assert.equal(first.state.dinarii, base.dinarii - 80);
    assert.equal(first.state.energyStockpile, base.energyStockpile - 20);
    const again = experimentGenetics(first.state, 'slot_s1');
    assert.equal(again.ok, false);
    assert.equal(again.message, 'Already practised this cycle.');
    assert.equal(again.state, first.state, 'a same-cycle refusal leaves the exact campaign untouched');
    const tier3 = practiceCampaign({
      currentOfficeId: 'eugenicist',
      slaves: [callingSlave('maxed', { geneticTier: 3, health: 80 })],
    });
    const refused = experimentGenetics(tier3, 'maxed');
    assert.equal(refused.ok, false);
    assert.equal(
      refused.message,
      'Splice Tier 3 is complete — the Office Practica has no further strain to give.'
    );
    assert.equal(refused.state, tier3, 'a Tier 3 refusal charges nothing and writes no lock');
    // Autonomous mode skips the player's lock check and does not rewrite the stamp.
    const auto = experimentGenetics(first.state, 'slot_s1', { autonomous: true });
    assert.equal(auto.ok, true, auto.message);
    assert.equal(
      auto.state.officePractices?.lastCycle?.eugenicist,
      base.cycle,
      'an autonomous success leaves the existing eugenicist lock as it was'
    );
    assert.equal(auto.state.dinarii, first.state.dinarii - 80, 'autonomous still pays 80 DA');
    assert.equal(auto.state.energyStockpile, first.state.energyStockpile - 20, 'autonomous still pays 20 energy');
    // The Tier 3 ceiling still binds autonomous refinement.
    const autoMax = experimentGenetics(auto.state, 'slot_s1', { autonomous: true });
    assert.equal(autoMax.ok, false);
    assert.equal(
      autoMax.message,
      'Splice Tier 3 is complete — the Office Practica has no further strain to give.'
    );
    assert.equal(autoMax.state, auto.state);
    // An autonomous success with no prior lock writes none (same officePractices object).
    const unlocked = practiceCampaign({ currentOfficeId: 'eugenicist', officePractices: {} });
    const autoUnlocked = experimentGenetics(unlocked, 'slot_s1', { autonomous: true });
    assert.equal(autoUnlocked.ok, true, autoUnlocked.message);
    assert.equal(autoUnlocked.state.officePractices, unlocked.officePractices);
    assert.equal(autoUnlocked.state.officePractices?.lastCycle?.eugenicist, undefined);
    // A player stamp preserves the other offices' locks.
    const other = practiceCampaign({ currentOfficeId: 'eugenicist', officePractices: { lastCycle: { chemist: 2 } } });
    const otherStamp = experimentGenetics(other, 'slot_s1');
    assert.equal(otherStamp.ok, true, otherStamp.message);
    assert.equal(otherStamp.state.officePractices?.lastCycle?.chemist, 2);
    assert.equal(otherStamp.state.officePractices?.lastCycle?.eugenicist, other.cycle);
    // The operator's exact contract: the autonomous Eugenicist operative picks the first
    // living tier<3 slave, restores the office, and neither checks nor stamps the player lock.
    const op = {
      id: 'op_w22',
      name: 'Test Eugenist',
      roleId: 'eugenicist' as const,
      sourceRef: '',
      loyalty: 60,
      effectiveness: 5,
      missionsRun: 0,
      lastResult: '',
    };
    const opBase = practiceCampaign({
      currentOfficeId: 'civis',
      officePractices: { lastCycle: { eugenicist: 3, chemist: 2 } },
      slaves: [
        callingSlave('maxed', { geneticTier: 3, health: 80 }),
        callingSlave('ok', { geneticTier: 1, health: 80 }),
      ],
      operatives: [op],
    });
    const stepped = stepOperatives(opBase);
    assert.equal(stepped.officePractices?.lastCycle?.eugenicist, 3, 'the operative does not rewrite the eugenicist lock');
    assert.equal(stepped.officePractices?.lastCycle?.chemist, 2);
    assert.equal(stepped.slaves[0].geneticTier, 3, 'the maxed first slave is skipped');
    assert.equal(stepped.slaves[1].geneticTier, 2, 'the first eligible living slave is refined');
    assert.equal(stepped.currentOfficeId, 'civis', 'the temporary eugenicist office is restored');
    assert.equal(stepped.dinarii, opBase.dinarii - 80, 'the operative still pays the gene-vat cost');
    assert.notEqual(stepped.operatives[0].lastResult, 'Already practised this cycle.');
    assert.notEqual(stepped.operatives[0].lastResult, 'No living slave below Splice Tier 3 to refine.');
    const noEligible = stepOperatives(
      practiceCampaign({
        currentOfficeId: 'civis',
        slaves: [
          callingSlave('maxed', { geneticTier: 3 }),
          callingSlave('dead', { geneticTier: 1, health: 0 }),
        ],
        operatives: [op],
      })
    );
    assert.equal(
      noEligible.operatives[0].lastResult,
      'No living slave below Splice Tier 3 to refine.',
      'the no-eligible note is exact'
    );
    const engine = source('src/game/eugenicsGeneticsEngine.ts');
    for (const token of [
      'options?: { autonomous?: boolean }',
      'const autonomous = options?.autonomous === true;',
      'if (!autonomous && campaign.officePractices?.lastCycle?.eugenicist === cycle)',
      'officePractices: autonomous',
      '? campaign.officePractices',
      'lastCycle: { ...(campaign.officePractices?.lastCycle ?? {}), eugenicist: cycle },',
      'Splice Tier 3 is complete — the Office Practica has no further strain to give.',
    ]) {
      assert.ok(engine.includes(token), `eugenicsGeneticsEngine must contain ${JSON.stringify(token)}`);
    }
    const operative = source('src/game/operativeEngine.ts');
    for (const token of [
      'function firstEugenicistSubject(campaign: CampaignState)',
      'health > 0 && tier < 3',
      'const slave = firstEugenicistSubject(campaign);',
      'No living slave below Splice Tier 3 to refine.',
      'experimentGenetics({ ...campaign, currentOfficeId: \'eugenicist\' as const }, slave.id, { autonomous: true })',
      'currentOfficeId: campaign.currentOfficeId',
    ]) {
      assert.ok(operative.includes(token), `operativeEngine must contain ${JSON.stringify(token)}`);
    }
  },
  'wave-22-cross-links': () => {
    for (const rel of [
      'DOCUMENTATION.md',
      'docs/gameplay-complete-guide.md',
      'docs/office-practica.md',
      'docs/eugenics-doctrine.md',
      'docs/arena-breeding-gambling.md',
    ]) {
      assert.ok(source(rel).includes('Wave 22'), `${rel} mentions Wave 22`);
    }
    const gameplay = source('docs/gameplay-complete-guide.md');
    assert.ok(gameplay.includes('docs/office-practica.md'), 'the gameplay guide links the office-practica owner guide');
    const documentation = source('DOCUMENTATION.md');
    assert.ok(documentation.includes('docs/office-practica.md'), 'the master directory links the office-practica guide');
    for (const token of ['CHANCERY_PURSE_DA', '50 + round(intel × 1.1)', 'Devout', 'OFFICE_CRESTS', 'officeAnimations']) {
      assert.ok(documentation.includes(token), `DOCUMENTATION.md restates ${JSON.stringify(token)}`);
      assert.ok(gameplay.includes(token), `the gameplay guide restates ${JSON.stringify(token)}`);
    }
    assert.ok(
      source('docs/office-practica.md').includes('docs/eugenics-doctrine.md'),
      'the owner guide links the eugenics guide'
    );
    assert.ok(
      source('docs/office-practica.md').includes('docs/arena-breeding-gambling.md'),
      'the owner guide links the arena guide'
    );
    const eugenics = source('docs/eugenics-doctrine.md');
    assert.ok(eugenics.includes('Splice Tier 3 is complete — the Office Practica has no further strain to give.'));
    assert.ok(eugenics.includes('No living slave below Splice Tier 3 to refine.'));
    assert.ok(eugenics.includes('`{ autonomous: true }`'));
    const arena = source('docs/arena-breeding-gambling.md');
    assert.ok(arena.includes('`50 + round(intel × 1.1)`'), 'the arena guide carries the Wave 22 Rooster formula');
    assert.ok(arena.includes('`+4` shield'), 'the arena guide carries the Devout shield');
    assert.ok(arena.includes('**The Chancery\'s Purse (Wave 22):**'), 'the arena guide carries the Purse');
    assert.ok(arena.includes('**Legacy gene-vat (Wave 22):**'), 'the arena guide carries the gene-vat lock');
    assert.equal(arena.includes('`25 + round(intel × 0.75)`'), false, 'the old Rooster formula is gone');
    for (const id of [
      'office-practica-chancery-purse',
      'office-practica-wave22-crests',
      'office-practica-wave22-animation',
      'eugenics-gene-vat-wave22',
    ]) {
      assert.ok(DOC_PARITY_REGISTRY.some((entry) => entry.id === id), `the registry carries ${id}`);
    }
  },
  'office-practica-wave24-care-cap': () => {
    const base = practiceCampaign({
      ethicalScore: 10,
      asylumInmates: [
        callingInmate('slot_i1', { enslaved: false, psyche: 30, criminalRecord: 60, psychState: 'feral' }),
      ],
    });
    const first = rehabilitateInmate(base, 'slot_i1');
    assert.equal(first.ok, true, first.message);
    const cared = first.state.asylumInmates[0];
    assert.equal(cared.lastCareCycle, base.cycle, 'care stamps the current cycle');
    assert.equal(first.state.ethicalScore, 12, 'Wave 24: care pays +2 ethics, not +6');
    assert.equal(cared.psyche, 60, 'psyche +30');
    assert.equal(cared.criminalRecord, 45, 'criminalRecord −15');
    assert.equal(cared.psychState, 'steady', 'care returns the arena condition to steady');
    assert.ok(first.state.deeds.some((deed) => deed.kind === 'mercy'), 'care records a mercy deed');
    assert.equal(first.state.markusBriefing, first.message, 'the care briefing is mirrored');
    assert.equal(base.asylumInmates[0].lastCareCycle, undefined, 'the input campaign is not mutated');
    assert.equal(base.asylumInmates[0].psyche, 30, 'the input inmate is not mutated');

    const repeat = rehabilitateInmate(first.state, 'slot_i1');
    assert.equal(repeat.ok, false);
    assert.equal(repeat.message, 'Already received care this cycle.');
    assert.equal(repeat.state, first.state, 'a same-cycle refusal returns the exact campaign unchanged');
    assert.equal(repeat.state.ethicalScore, 12, 'the refusal pays no ethics');
    assert.equal(repeat.state.asylumInmates[0].psyche, 60, 'the refusal heals nothing');
    assert.equal(repeat.state.asylumInmates[0].lastCareCycle, base.cycle, 'the refusal leaves the stamp as it was');
    const missing = rehabilitateInmate(base, 'ghost');
    assert.equal(missing.ok, false);
    assert.equal(missing.message, 'Inmate not found.');
    assert.equal(missing.state, base);

    const nextCycle = rehabilitateInmate({ ...first.state, cycle: base.cycle + 1 }, 'slot_i1');
    assert.equal(nextCycle.ok, true, 'the next cycle reopens care');
    assert.equal(nextCycle.state.ethicalScore, 14, 'the next cycle pays another +2');
    assert.equal(nextCycle.state.asylumInmates[0].lastCareCycle, base.cycle + 1);
    assert.equal(nextCycle.state.asylumInmates[0].psyche, 90, 'psyche +30 again, capped at 100');
    assert.equal(nextCycle.state.asylumInmates[0].criminalRecord, 30, 'criminalRecord −15 again');

    // Legacy saves with no lastCareCycle stay eligible; the stamp survives normalization.
    const legacy = practiceCampaign({ asylumInmates: [callingInmate('slot_i1', { enslaved: false })] });
    assert.equal(legacy.asylumInmates[0].lastCareCycle, undefined);
    assert.equal(rehabilitateInmate(legacy, 'slot_i1').ok, true, 'legacy inmates without lastCareCycle are eligible');
    const saved = normalizeCampaign(first.state);
    assert.equal(saved.asylumInmates[0].lastCareCycle, base.cycle, 'lastCareCycle round-trips through the save normalizer');
    assert.equal(rehabilitateInmate(saved, 'slot_i1').ok, false, 'the saved care lock still holds');
    assert.equal(rehabilitateInmate(saved, 'slot_i1').message, 'Already received care this cycle.');

    const engine = source('src/game/benevolenceEngine.ts');
    for (const token of [
      'if (inmate.lastCareCycle === campaign.cycle)',
      "return { state: campaign, ok: false, message: 'Already received care this cycle.' };",
      'lastCareCycle: campaign.cycle,',
      'ethicalScore: clamp(campaign.ethicalScore + 2, -100, 100),',
      'psyche: clamp(i.psyche + 30, 0, 100),',
      'criminalRecord: clamp(i.criminalRecord - 15, 0, 100),',
    ]) {
      assert.ok(engine.includes(token), `benevolenceEngine must contain ${JSON.stringify(token)}`);
    }
    const types = source('src/game/types.ts');
    assert.ok(types.includes('lastCareCycle?: number;'), 'the optional care-cycle field is typed');
    const polity = source('src/components/PolityView.tsx');
    for (const token of [
      'const caredThisCycle = inmate.lastCareCycle === campaign.cycle;',
      'data-testid={`inmate-rehabilitate-${inmate.id}`}',
      'disabled={caredThisCycle}',
      "title={caredThisCycle ? 'Already received care this cycle.' : undefined}",
      "caredThisCycle ? 'opacity-40 cursor-not-allowed' : ''",
      'onClick={() => onRehabilitateInmate(inmate.id)}',
    ]) {
      assert.ok(polity.includes(token), `PolityView must contain ${JSON.stringify(token)}`);
    }
  },
  'office-practica-wave40-twin-care': () => {
    const base = practiceCampaign({
      ethicalScore: 10,
      asylumInmates: [
        callingInmate('slot_twin', { enslaved: true, psyche: 40, criminalRecord: 60, psychState: 'steady' }),
      ],
      slaves: [
        callingSlave('slave_asylum_slot_twin', { psychState: 'feral', health: 60 }),
      ],
    });
    assert.equal(stateOf(base, 'slot_twin'), 'feral', 'before care the twin owns the condition');
    const cared = rehabilitateInmate(base, 'slot_twin');
    assert.equal(cared.ok, true, cared.message);
    assert.equal(stateOf(cared.state, 'slot_twin'), 'steady', 'care now steadies what the arena reads');
    const twin = cared.state.slaves.find((s) => s.id === 'slave_asylum_slot_twin');
    assert.equal(twin?.psychState, 'steady', 'the twin is steadied');
    assert.equal(twin?.lastCareCycle, base.cycle, 'the twin carries the care stamp');
    assert.equal(cared.state.asylumInmates[0].psyche, 70, 'psyche +30 still lands on the ward row');
    assert.equal(cared.state.asylumInmates[0].criminalRecord, 45, 'criminalRecord −15 still lands');
    assert.equal(cared.state.ethicalScore, 12, 'care still pays +2 ethics');
    assert.ok(cared.state.deeds.some((d) => d.kind === 'mercy'));
    assert.equal(base.slaves.find((s) => s.id === 'slave_asylum_slot_twin')?.psychState, 'feral', 'input untouched');

    const repeat = rehabilitateInmate(cared.state, 'slot_twin');
    assert.equal(repeat.ok, false);
    assert.equal(repeat.state, cared.state, 'the once-per-cycle cap still holds for the twin path');
    const nextCycle = rehabilitateInmate({ ...cared.state, cycle: base.cycle + 1 }, 'slot_twin');
    assert.equal(nextCycle.ok, true, 'the next cycle reopens care');
    assert.equal(nextCycle.state.slaves.find((s) => s.id === 'slave_asylum_slot_twin')?.lastCareCycle, base.cycle + 1);

    const saved = normalizeCampaign(cared.state);
    assert.equal(saved.slaves.find((s) => s.id === 'slave_asylum_slot_twin')?.psychState, 'steady');
    assert.equal(saved.slaves.find((s) => s.id === 'slave_asylum_slot_twin')?.lastCareCycle, base.cycle);
    assert.equal(stateOf(saved, 'slot_twin'), 'steady');

    // Legacy: the twin never carried a state — stateOf falls back to the inmate's own feral value.
    const legacy = practiceCampaign({
      asylumInmates: [callingInmate('slot_legacy', { enslaved: true, psyche: 40, psychState: 'feral' })],
      slaves: [callingSlave('slave_asylum_slot_legacy')],
    });
    assert.equal(stateOf(legacy, 'slot_legacy'), 'feral');
    const legacyCared = rehabilitateInmate(legacy, 'slot_legacy');
    assert.equal(legacyCared.ok, true);
    assert.equal(stateOf(legacyCared.state, 'slot_legacy'), 'steady');
    assert.equal(legacyCared.state.slaves.find((s) => s.id === 'slave_asylum_slot_legacy')?.psychState, 'steady');

    const engine = source('src/game/benevolenceEngine.ts');
    for (const token of [
      'if (inmate.enslaved) {',
      'const twinId = `slave_asylum_${inmateId}`;',
      "{ ...s, psychState: 'steady', lastCareCycle: campaign.cycle }",
      'slaves: state.slaves.map((s) =>',
    ]) {
      assert.ok(engine.includes(token), `benevolenceEngine must contain ${JSON.stringify(token)}`);
    }
    const types = source('src/game/types.ts');
    assert.ok(types.includes('lastCareCycle?: number;'), 'the care-cycle field stays typed');
    const polity = source('src/components/PolityView.tsx');
    assert.ok(polity.includes('onClick={() => onRehabilitateInmate(inmate.id)}'), 'the care button is unchanged');
  },
  'torture-aether-coil-wave24': () => {
    const coil = TORTURE_TECHNIQUES.find((technique) => technique.id === 'aether_coil');
    assert.ok(coil, 'the Aether Coil technique exists');
    assert.equal(coil.infoYield, 2.0, 'Wave 24 doubles the Aether Coil yield');
    assert.equal(coil.coercive, true);
    assert.equal(coil.ethicalCost, 12);
    assert.equal(coil.deterrence, 30);
    assert.equal(coil.requiresOffice, 'executioner', 'the coil stays Executioner-gated');
    const serum = TORTURE_TECHNIQUES.find((technique) => technique.id === 'truth_serum');
    assert.equal(serum?.infoYield, 0.8, 'Truth Serum yield is unchanged');
    assert.equal(serum?.coercive, false);
    assert.equal(serum?.ethicalCost, 6);

    const withPrisoner = (infoValue: number, office: CampaignState['currentOfficeId']) =>
      practiceCampaign({
        currentOfficeId: office,
        ethicalScore: 0,
        prisoners: [callingPrisoner('slot_p1', { infoValue, broken: false })],
      });
    for (const [infoValue, expected] of [
      [20, 40],
      [100, 200],
    ] as const) {
      const base = withPrisoner(infoValue, 'executioner');
      const res = interrogatePrisoner(base, 'slot_p1', 'aether_coil');
      assert.equal(res.ok, true, res.message);
      assert.equal(res.state.dinarii - base.dinarii, expected, `Aether Coil pays ${expected} at intel ${infoValue}`);
      assert.equal(res.state.prisoners[0].broken, true, 'the prisoner breaks');
      assert.equal(res.state.ethicalScore, base.ethicalScore - 12, 'the coil keeps its ethical cost');
      assert.equal(res.state.dinarii, 1000 + expected, 'the reward is added to the treasury');
      assert.ok(res.message.includes('unreliable'), 'coercive intel stays unreliable');
      assert.ok(
        res.state.atrocityDebts?.some((debt) => debt.kind === 'torture'),
        'coercive interrogation still deposits an Atrocity Debt'
      );
      assert.ok(res.state.deeds.some((deed) => deed.kind === 'torture'), 'the torture deed is recorded');
    }
    // Truth Serum is non-coercive and still pays 32/160.
    for (const [infoValue, expected] of [
      [20, 32],
      [100, 160],
    ] as const) {
      const base = withPrisoner(infoValue, 'imperator');
      const res = interrogatePrisoner(base, 'slot_p1', 'truth_serum');
      assert.equal(res.ok, true, res.message);
      assert.equal(res.state.dinarii - base.dinarii, expected, `Truth Serum pays ${expected} at intel ${infoValue}`);
      assert.equal(res.state.atrocityDebts, undefined, 'non-coercive elicitation deposits no debt');
    }
    // The Executioner gate and the ethics/deterrence constants are unchanged.
    const refused = interrogatePrisoner(withPrisoner(100, 'chemist'), 'slot_p1', 'aether_coil');
    assert.equal(refused.ok, false);
    assert.equal(refused.message, 'Requires the office of executioner.');
    assert.equal(refused.state.prisoners[0].broken, false);
    assert.equal(withPrisoner(100, 'imperator').prisoners[0].broken, false);

    const engine = source('src/game/tortureEngine.ts');
    assert.ok(
      engine.includes(
        "id: 'aether_coil', name: 'Aether Coil', infoYield: 2.0, deterrence: 30, ethicalCost: 12, coercive: true, requiresOffice: 'executioner'"
      ),
      'tortureEngine carries the Wave 24 coil tuple'
    );
    assert.ok(
      engine.includes('const reward = Math.round(intel * 2 * officeBonus * (coercive ? 0.5 : 1));'),
      'the payout formula is unchanged'
    );
    assert.ok(engine.includes("const intel = Math.round(infoValue * technique.infoYield);"));
    // The interrogation and dungeon owner guides restate the same tuple.
    const overview = source('docs/feature-overview-good-and-evil.md');
    assert.ok(overview.includes('`infoYield: 2.0`'));
    assert.ok(overview.includes('`40 DA` at intel `20`'));
    assert.ok(overview.includes('`200 DA` at intel `100`'));
    assert.ok(overview.includes('`32`/`160`'));
    const tortureGuide = source('docs/zersetzung-and-propaganda.md');
    assert.ok(tortureGuide.includes('`infoYield: 2.0`'), 'the torture guide restates the coil yield');
    assert.ok(tortureGuide.includes('`40 DA` at intel `20`'), 'the torture guide restates the coil payout');
    assert.ok(tortureGuide.includes('`200 DA` at intel `100`'));
    assert.ok(tortureGuide.includes('`32`/`160`'));
  },
  'office-practica-wave24-chemist-price': () => {
    const base = practiceCampaign({ currentOfficeId: 'chemist', energyStockpile: 100 });
    for (const protocol of officePracticeView(base, 'chemist').protocols) {
      assert.equal(protocol.costDinarii, 0, `${protocol.id} costs no dinarii`);
      assert.equal(protocol.costEnergy, 15, `${protocol.id} costs 15 energy`);
    }
    const short = practiceCampaign({ currentOfficeId: 'chemist', energyStockpile: 14 });
    for (const protocol of officePracticeView(short, 'chemist').protocols) {
      assert.equal(protocol.available, false);
      assert.equal(protocol.reason, 'Requires 15 energy.');
    }
    const exact = practiceCampaign({ currentOfficeId: 'chemist', energyStockpile: 15 });
    const exactOut = performOfficePractice(exact, 'chemist', 'fury', 'slot_s1');
    assert.equal(exactOut.ok, true, exactOut.message);
    assert.equal(exactOut.state.energyStockpile, 0, 'exactly 15 energy pays for a draught');
    for (const protocol of ['fury', 'serenity', 'clarity'] as const) {
      const res = performOfficePractice(base, 'chemist', protocol, 'slot_s1');
      assert.equal(res.ok, true, res.message);
      assert.equal(res.state.energyStockpile, 85, `${protocol} spends 15 energy`);
      assert.equal(res.state.dinarii, base.dinarii, `${protocol} costs no dinarii`);
    }
    const captive = performOfficePractice(base, 'chemist', 'serenity', 'slot_p1');
    assert.equal(captive.ok, true, captive.message);
    assert.equal(captive.state.energyStockpile, 85, 'a prisoner dose costs the same 15 energy');

    const engine = source('src/game/officePractices.ts');
    const chemistBlock = engine.slice(engine.indexOf('chemist: {'), engine.indexOf('psychiatrist: {'));
    assert.ok(chemistBlock.includes('costEnergy: 15,'), 'the Chemist base costEnergy is 15');
    assert.equal(chemistBlock.includes('costEnergy: 20,'), false, 'the old 20-energy base is gone');
    // The Tincture Batch arena calling is a separate economy and still consumes 20 energy.
    assert.equal(ARENA_CALLING_CHEMIST_ENERGY, 20, 'the Chemist calling keeps its separate 20-energy cost');
  },
  'office-practica-wave24-eugenicist-strains': () => {
    const base = practiceCampaign({ currentOfficeId: 'eugenicist' });
    for (const [protocol, state, message] of [
      ['legion', 'steady', 'The splice steadies the creature and clears any prior arena condition.'],
      ['venator', 'steady', 'The splice steadies the creature and clears any prior arena condition.'],
      ['oracle', 'lucid', 'The Oracle strain gains the Lucid arena condition.'],
    ] as const) {
      const res = performOfficePractice(base, 'eugenicist', protocol, 'slot_s1');
      assert.equal(res.ok, true, res.message);
      assert.equal(res.state.slaves[0].psychState, state, `${protocol} writes ${state}`);
      assert.ok(res.message.includes(message), `${protocol} message`);
      assert.equal(res.state.slaves[0].geneticTier, 2, `${protocol} still raises the tier`);
    }
    const oracle = performOfficePractice(base, 'eugenicist', 'oracle', 'slot_s1');
    assert.equal(oracle.state.slaves[0].psychState, 'lucid');
    for (const protocol of ['legion', 'venator', 'oracle'] as const) {
      const nextCycle = { ...oracle.state, cycle: base.cycle + 1, officePractices: {} };
      const res = performOfficePractice(nextCycle, 'eugenicist', protocol, 'slot_s1');
      assert.equal(res.ok, true, res.message);
      assert.equal(res.state.slaves[0].geneticTier, 3, `${protocol} raises tier 2 → 3 on the next cycle`);
      assert.equal(
        res.state.slaves[0].psychState,
        protocol === 'oracle' ? 'lucid' : 'steady',
        `${protocol} overwrites the prior Lucid across cycles`
      );
      if (protocol === 'oracle') {
        assert.ok(res.message.includes('The Oracle strain gains the Lucid arena condition.'));
      } else {
        assert.ok(res.message.includes('The splice steadies the creature and clears any prior arena condition.'));
      }
    }
    // A Chemist state is overwritten by the splice too.
    const feral = practiceCampaign({
      currentOfficeId: 'eugenicist',
      slaves: [callingSlave('slot_s1', { geneticTier: 0, psychState: 'feral' })],
    });
    assert.equal(
      performOfficePractice(feral, 'eugenicist', 'venator', 'slot_s1').state.slaves[0].psychState,
      'steady'
    );
    // Legacy slaves with no psychState splice to the same deterministic state.
    const legacy = practiceCampaign({ currentOfficeId: 'eugenicist' });
    assert.equal(legacy.slaves[0].psychState, undefined);
    assert.equal(
      performOfficePractice(legacy, 'eugenicist', 'legion', 'slot_s1').state.slaves[0].psychState,
      'steady'
    );
    assert.equal(
      performOfficePractice(legacy, 'eugenicist', 'oracle', 'slot_s1').state.slaves[0].psychState,
      'lucid'
    );
    const engine = source('src/game/officePractices.ts');
    assert.ok(engine.includes("psychState: (protocolId === 'oracle' ? 'lucid' : 'steady') as PsychState,"));
    assert.ok(engine.includes('The splice steadies the creature and clears any prior arena condition.'));
    assert.ok(engine.includes('The Oracle strain gains the Lucid arena condition.'));
  },
  'office-practica-wave24-aether-pips': () => {
    const panel = source('src/components/OfficePracticesPanel.tsx');
    for (const token of [
      "import { aetherCapacity } from '../game/diplomacyEngine';",
      'const aetherCap = aetherCapacity(campaign);',
      'const aetherStockRaw = Number.isFinite(campaign.energyStockpile) ? campaign.energyStockpile : 0;',
      'const aetherStock = Math.min(aetherCap, Math.max(0, aetherStockRaw));',
      'const aetherPips = Math.max(1, Math.ceil(aetherCap / 20));',
      'const filledAetherPips = Math.min(aetherPips, Math.floor(aetherStock / 20));',
      'const aetherHeadroom = Math.max(0, aetherCap - aetherStock);',
      "{view.id === 'libitinarius' && (",
      'data-testid="office-aether-pips"',
      '{Array.from({ length: aetherPips }, (_, index) => (',
      "data-filled={index < filledAetherPips ? 'true' : 'false'}",
      'index < filledAetherPips',
      '{aetherStock}/{aetherCap} aether · {aetherHeadroom} free · Study up to +20',
    ]) {
      assert.ok(panel.includes(token), `OfficePracticesPanel must contain ${JSON.stringify(token)}`);
    }
    assert.equal(panel.split('data-testid="office-aether-pips"').length - 1, 1, 'the aether strip renders once');
    assert.equal(panel.split("view.id === 'libitinarius'").length - 1, 1, 'only Libitinarius is gated for the pips');
    const gateAt = panel.indexOf("{view.id === 'libitinarius' && (");
    const pipsAt = panel.indexOf('data-testid="office-aether-pips"');
    assert.ok(gateAt >= 0 && pipsAt > gateAt, 'the strip sits inside the Libitinarius gate');
    const bodyAt = panel.lastIndexOf('id={`office-practice-body-${view.id}`}', pipsAt);
    assert.ok(bodyAt >= 0 && bodyAt < pipsAt, 'the strip lives inside the office body');

    // Pip math mirrors the render: 300 → 15 pips, 500 → 25; filled = floor(stock / 20).
    const base = practiceCampaign();
    const pipsFor = (cap: number) => Math.max(1, Math.ceil(cap / 20));
    const filledFor = (cap: number, rawStock: number) => {
      const stock = Math.min(cap, Math.max(0, Number.isFinite(rawStock) ? rawStock : 0));
      return Math.min(pipsFor(cap), Math.floor(stock / 20));
    };
    assert.equal(aetherCapacity(base), 300);
    assert.equal(pipsFor(aetherCapacity(base)), 15);
    assert.equal(filledFor(300, 281), 14, '281 of 300 fills 14 of 15 pips, 19 headroom');
    assert.equal(300 - 281, 19);
    assert.equal(filledFor(300, 300), 15, 'a full grid fills every pip');
    assert.equal(filledFor(300, Number.NaN), 0, 'a non-finite stock reads as zero');
    assert.equal(filledFor(300, -50), 0, 'a negative stock reads as zero');
    assert.equal(filledFor(300, 999), 15, 'a stock above capacity displays at capacity');
    const voidCap = aetherCapacity({ ...base, researchedTechs: [...base.researchedTechs, 'void_capacitor'] });
    assert.equal(voidCap, 500);
    assert.equal(pipsFor(voidCap), 25);
    assert.equal(filledFor(500, 480), 24, '480 of 500 fills 24 of 25 pips');
    assert.equal(500 - 480, 20);
    assert.equal(source('src/components/OfficePracticesPanel.tsx').includes('office-aether-pips'), true);
    // Display-only: no save field references the strip or the pip count.
    const save = source('src/game/saveSystem.ts');
    assert.equal(save.includes('aetherPips'), false, 'the pips add no save field');
    assert.equal(save.includes('filledAetherPips'), false, 'the pips add no save field');
  },
  'wave-24-cross-links': () => {
    for (const rel of [
      'DOCUMENTATION.md',
      'docs/office-practica.md',
      'docs/gameplay-complete-guide.md',
      'docs/family-relationships.md',
      'docs/feature-overview-good-and-evil.md',
      'docs/zersetzung-and-propaganda.md',
      'docs/eugenics-doctrine.md',
      'docs/arena-breeding-gambling.md',
      'docs/arena-callings.md',
    ]) {
      assert.ok(source(rel).includes('Wave 24'), `${rel} mentions Wave 24`);
    }
    const owner = source('docs/office-practica.md');
    for (const rel of [
      'docs/feature-overview-good-and-evil.md',
      'docs/family-relationships.md',
      'docs/zersetzung-and-propaganda.md',
      'docs/gameplay-complete-guide.md',
      'docs/arena-breeding-gambling.md',
      'docs/arena-callings.md',
      'docs/eugenics-doctrine.md',
    ]) {
      assert.ok(owner.includes(rel), `the office guide links ${rel}`);
    }
    const gameplay = source('docs/gameplay-complete-guide.md');
    assert.ok(gameplay.includes('docs/office-practica.md'), 'the gameplay guide links the office-practica owner guide');
    assert.ok(
      gameplay.includes('docs/feature-overview-good-and-evil.md'),
      'the gameplay guide links the interrogation owner guide'
    );
    const family = source('docs/family-relationships.md');
    assert.ok(family.includes('docs/office-practica.md'), 'the asylum owner guide links office-practica');
    const overview = source('docs/feature-overview-good-and-evil.md');
    assert.ok(overview.includes('docs/office-practica.md'), 'the interrogation owner guide links office-practica');
    const documentation = source('DOCUMENTATION.md');
    assert.ok(documentation.includes('docs/office-practica.md'), 'the master directory links the office-practica guide');
    for (const token of ['lastCareCycle', '15 energy', 'infoYield', 'office-aether-pips', 'steady', 'lucid']) {
      assert.ok(documentation.includes(token), `DOCUMENTATION.md restates ${JSON.stringify(token)}`);
      assert.ok(gameplay.includes(token), `the gameplay guide restates ${JSON.stringify(token)}`);
    }
    for (const id of [
      'office-practica-wave24-care-cap',
      'torture-aether-coil-wave24',
      'office-practica-wave24-chemist-price',
      'office-practica-wave24-eugenicist-strains',
      'office-practica-wave24-aether-pips',
    ]) {
      assert.ok(DOC_PARITY_REGISTRY.some((entry) => entry.id === id), `the registry carries ${id}`);
    }
    // No stale Wave 22-era office values remain in the current-cost / splice prose.
    for (const rel of ['docs/office-practica.md', 'docs/arena-breeding-gambling.md', 'docs/arena-callings.md']) {
      assert.equal(source(rel).includes('Requires 20 energy.'), false, `${rel} carries no stale 20-energy reason`);
    }
    assert.equal(owner.includes('the Chemist still charges'), false, 'the old Chemist price claim is gone');
    assert.equal(owner.includes("does **not** clear a Chemist's state"), false, 'the old splice-condition claim is gone');
    const eugenics = source('docs/eugenics-doctrine.md');
    assert.ok(eugenics.includes("**Legion** and **Venator** set **`'steady'`**"), 'the eugenics guide carries the steady strains');
    assert.ok(eugenics.includes('only **Oracle** sets **`\'lucid\'`**'), 'the eugenics guide keeps Oracle Lucid');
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
  'envoy-letter-tones': (doc) => {
    const campaign = createInitialCampaign({
      name: 'Lucia Vex',
      gender: 'female',
      roleId: 'tactician',
      companionId: 'sentinel',
      sigilId: 'trident',
      traitIds: ['silver_tongued', 'ascetic_jurist'],
    });
    const cases = [
      [{ victory: true, spectacle: 90 }, 'triumph', ['accept_homage', 'demand_more', 'decline_gift'], [60, 100, 0], [0, 0, 0]],
      [{ victory: true, spectacle: 50 }, 'win', ['accept_courtesy', 'press_for_more', 'decline_politely'], [30, 50, 0], [0, 0, 0]],
      [{ victory: true, spectacle: 20 }, 'dull_win', ['promise_better', 'send_gift', 'dismiss_complaint'], [0, 0, 0], [0, 40, 0]],
      [{ victory: false, spectacle: 50 }, 'brave_loss', ['accept_condolence', 'ask_for_loan', 'decline_with_dignity'], [0, 50, 0], [0, 0, 0]],
      [{ victory: false, spectacle: 20 }, 'disgrace', ['appease', 'defy', 'shift_blame'], [0, 0, 0], [80, 0, 0]],
    ] as const;
    for (const [result, tone, ids, dinarii, costs] of cases) {
      const letter = planEnvoyLetter(campaign, result);
      assert.ok(letter && letter.kind === 'envoy_letter', `${tone} writes a letter`);
      assert.equal(letter.payload.tone, tone);
      assert.equal(letter.source, 'nation');
      assert.equal(letter.status, 'pending');
      assert.equal(letter.expiresCycle, campaign.cycle + 2, `${tone} lapses after two cycles`);
      assert.deepEqual(letter.responses.map((response) => response.id), ids, `${tone} answer ids`);
      assert.deepEqual(
        letter.responses.map((response) => response.effects.player?.dinarii ?? 0),
        dinarii,
        `${tone} purse effects`
      );
      assert.deepEqual(
        letter.responses.map((response) => response.requiresDinarii),
        costs,
        `${tone} priced answers`
      );
      assert.ok(
        letter.responses.every((response) => response.label.length > 0 && response.outcomeText.length > 0),
        `${tone} answers have copy`
      );
    }
    assert.equal(ENVOY_LETTER_LAPSE_STANDING, -3);
    assert.match(doc, /ten dispatch kinds/, 'the living-world guide counts ten dispatch kinds');
    assert.match(doc, /Envoy's Letter/, 'the living-world guide owns the letter table');
    assert.match(
      source('src/game/livingWorld/step.ts'),
      /case 'envoy_letter':[\s\S]{0,220}delta: -3/,
      'a lapsed envoy letter costs -3 standing'
    );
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
  'arena-menagerie-keep-it-simple': (doc) => {
    const polity = source('src/components/PolityView.tsx');
    // Local single-open drawer state.
    assert.match(polity, /const \[managePetId, setManagePetId\] = useState<string \| null>\(null\);/);
    assert.match(polity, /setManagePetId\(\(current\) => \(current === beast\.id \? null : beast\.id\)\)/);
    // One primary CTA with its original labels.
    assert.ok(polity.includes("? 'Active 3D Combat Companion'"), 'active CTA label preserved');
    assert.ok(polity.includes("? 'Deploy in 3D Battle'"), 'inactive tamed CTA label preserved');
    assert.ok(polity.includes('`Adopt / Tame (${beast.costDinarii} DA)`'), 'untamed CTA label preserved');
    // The Manage disclosure hooks.
    assert.ok(polity.includes('data-testid={`menagerie-manage-${beast.id}`}'));
    assert.ok(polity.includes('aria-expanded={isManaging}'));
    assert.ok(polity.includes('aria-controls={`menagerie-actions-${beast.id}`}'));
    assert.ok(polity.includes('<span>Manage</span>'));
    // The open drawer region and its three groups.
    assert.ok(polity.includes('id={`menagerie-actions-${beast.id}`}'));
    assert.ok(polity.includes('data-testid={`menagerie-actions-${beast.id}`}'));
    assert.ok(polity.includes('role="region"'));
    assert.ok(polity.includes('aria-label={`${beast.name} actions`}'));
    assert.ok(polity.includes('aria-label="Train &amp; Gear"'));
    assert.ok(polity.includes('<div className={groupLabel}>Train &amp; Gear</div>'));
    assert.ok(polity.includes('aria-label="War-Stock"'));
    assert.ok(polity.includes('<div className={groupLabel}>War-Stock</div>'));
    assert.ok(polity.includes('aria-label="The House\'s Justice"'));
    assert.ok(polity.includes("<div className={groupLabel}>The House&apos;s Justice</div>"));
    // Original action labels/costs/testids preserved inside the drawer.
    for (const label of [
      'Train (50 DA)',
      'Arm: Iron Fang (60 DA)',
      '3D Lab',
      'Breed w/ {partner.name.split(\' \')[0]} (250 DA)',
      'Cross-Breed (350 DA)',
      'Splice Genetics (180 DA)',
      'Clone (200 DA + 60 E)',
      'Chemical Bath (70 DA)',
      'Gene-Mod (130 DA)',
      'Radiation (110 DA)',
      'Hybrid w/ Slave:',
      'Hybrid w/ Heir:',
      'Hybrid w/ Spouse:',
      'Sell',
      'Exile',
      'Arena',
      'Terminate Before Family',
      'Trade to {nation.name.split(\' \')[0]}',
    ]) {
      assert.ok(polity.includes(label), `Menagerie drawer keeps the action label ${label}`);
    }
    assert.ok(polity.includes('data-testid={`beast-experiment-${st.id}`}'));
    assert.ok(polity.includes('{already ? `${st.name} ✓` : `Experiment: ${st.name} (${st.costDinarii} DA)`}'));
    assert.ok(polity.includes('onClick={() => onTrainBeast(beast.id)}'));
    assert.ok(polity.includes('onClick={() => onArmBeast(beast.id, \'iron_fang\')}'));
    assert.ok(polity.includes('onClick={() => onSellBeast(beast.id)}'));
    // Group gating: each group renders only with at least one action.
    assert.match(polity, /const hasWarStockActions =\s*hasPartner \|\| hasSplicing \|\| stage === 'hegemon' \|\| EXPERIMENTAL_STRAINS\.length > 0;/);
    assert.match(polity, /const hasJusticeActions =\s*!isActive \|\| Boolean\(campaign\.dynasty\.spouseName\) \|\| \(hasTradeNation && !isActive\);/);
    // Collapsed-card button count: between the beast card and the isManaging guard
    // only the primary CTA and the Manage toggle exist; every action button is
    // inside the guard (unmounted while collapsed).
    const cardStart = polity.indexOf('data-testid="menagerie-beast-card"');
    const guardAt = polity.indexOf('{isManaging && (', cardStart);
    const sectionEnd = polity.indexOf('<ArenaCallingsPanel', cardStart);
    assert.ok(cardStart > 0 && guardAt > cardStart && sectionEnd > guardAt, 'Menagerie card / drawer / section anchors exist');
    const buttons = (slice: string) => (slice.match(/<button\b/g) ?? []).length;
    const collapsedButtons = buttons(polity.slice(cardStart, guardAt));
    const expandedButtons = buttons(polity.slice(guardAt, sectionEnd));
    assert.equal(collapsedButtons, 2, 'a collapsed tamed card renders only its primary CTA and its Manage toggle');
    assert.equal(expandedButtons, 19, 'the open drawer mounts its 19 grouped action button templates (the fifth experiment strain is the mapped template)');
    assert.equal(
      buttons(polity.slice(guardAt, sectionEnd).split('{isManaging && (')[1] ?? ''),
      expandedButtons,
      'no action button lives outside the isManaging guard'
    );
    // Quick nav keeps its four buttons (and the Menagerie anchor stays mounted).
    const navStart = polity.indexOf('data-testid="arena-quick-nav"');
    const navEnd = polity.indexOf('Ludi Cursus — strictly non-combat', navStart);
    const nav = polity.slice(navStart, navEnd);
    assert.ok(navStart > 0 && navEnd > navStart);
    assert.ok(
      nav.includes('arena-quick-nav-${key}') || nav.includes("'arena-quick-nav-' + key"),
      'quick nav keeps its per-key test ids (template literal or string concatenation)'
    );
    for (const key of ['tournament', 'callings', 'offices', 'menagerie']) {
      assert.ok(nav.includes(`'${key}'`), `quick nav keeps the ${key} button`);
    }
    assert.ok(polity.includes('data-testid="arena-menagerie"'));
    assert.ok(polity.includes('onClick={onViewBeastZoo3D}'), 'the 3D Zoo header button is untouched');
    // The header + 3D Zoo were not simplified away, and the five strains live on.
    assert.ok(polity.includes('EXPERIMENTAL_STRAINS.map((st) => {'));
    assert.ok(doc.includes("### The Keeper's Ledger — the Menagerie simplified"));
    assert.ok(doc.includes('a collapsed tamed card carries at most **two** buttons (primary + `Manage`), an untamed card only its primary'));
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

  'arena-race-careers': (doc) => {
    const engine = source('src/game/raceEngine.ts');
    assert.match(engine, /export function raceBynameFor/);
    assert.match(engine, /minWins: 8, label: 'the Course Tyrant'/);
    assert.match(engine, /minStreak: 4, label: 'the Unbroken'/);
    assert.match(engine, /minWins: 3, label: 'the Laurel Chaser'/);
    assert.match(engine, /minRaces: 6, label: 'the Course Regular'/);
    assert.match(engine, /export function raceCareerBoon/);
    assert.match(engine, /stamina \+= 2/);
    assert.match(engine, /speed \+= 2/);
    assert.match(engine, /stamina \+= 3/);
    assert.match(engine, /speed \+= 4/);
    assert.match(engine, /comedy \+= 2/);
    assert.match(source('src/game/types.ts'), /raceCareers\?: Record<string, RaceCareer>/);
    assert.match(source('src/game/saveSystem.ts'), /raceCareers: \(value\) =>/);
    assert.match(source('src/components/PolityView.tsx'), /Hall of the Course/);
    assert.match(source('src/components/RaceTrack3D.tsx'), /race\.winnerByname/);
    assert.match(doc, /Non-rival entrants build persistent \*\*racing careers\*\* \(`raceCareers`, the \*\*Hall of the Course\*\*\)/);
  },

  'arena-cursus-championship': (doc) => {
    const engine = source('src/game/cursusChampionship.ts');
    assert.match(engine, /export const CURSUS_POINTS: readonly number\[\] = \[10, 6, 4, 2, 1\]/);
    assert.match(engine, /export const CURSUS_BOND_DA = 120/);
    assert.match(engine, /export const CURSUS_FINAL_AWARDS: readonly number\[\] = \[500, 200, 75\]/);
    assert.match(engine, /export const CURSUS_HILARITY_DIVIDEND_RATE = 0\.3/);
    assert.match(engine, /export const CURSUS_HILARITY_BANDS/);
    assert.match(engine, /export function cursusSoftnessBoos/);
    assert.match(engine, /export function cursusThroneLedger/);
    assert.match(source('src/game/raceEngine.ts'), /cursusChampionship/);
    assert.match(source('src/game/types.ts'), /cursusChampionship\?: CursusChampionship/);
    assert.match(source('src/components/RaceTrack3D.tsx'), /data-testid="race-cursus-banner"/);
    assert.match(doc, /### 4\. The Cursus Championship Series — three races, one laurel \(Wave 40\)/);
  },

  'arena-stewards-inquiry': (doc) => {
    const engine = source('src/game/raceEngine.ts');
    assert.match(engine, /const bookVoided = \(race\.interventions \?\? \[\]\)\.length > 0;/);
    assert.match(engine, /\(bookVoided \? 0 : race\.wager \* 2\)/);
    assert.match(engine, /const wagerRefund = bookVoided && Number\.isFinite\(race\.wager\) \? Math\.max\(0, race\.wager\) : 0;/);
    assert.match(engine, /The stewards void the side book;/);
    assert.match(engine, /hellhoundHazards/);
    assert.match(source('src/game/raceEngine.test.ts'), /Stewards|voids the side book|void the side book/);
    assert.match(doc, /\*\*Wave 41 — The Stewards' Inquiry \(Wave 40 follow-ups closed\)\.\*\*/);
  },

  'arena-autofocus': (doc) => {
    const ui = source('src/components/CombatArena3D.tsx');
    assert.match(ui, /autoScrolledShowRef/);
    assert.match(ui, /stage\.scrollIntoView\(\{/);
    assert.match(ui, /behavior: prefersReducedMotion\(\) \? 'auto' : 'smooth',/);
    assert.match(ui, /block: 'center',/);
    assert.match(ui, /data-testid="arena-stage"/);
    assert.match(doc, /\*\*Opening autofocus\.\*\*/);
    assert.match(doc, /A non-arena mission \(no `arenaShow`\) never auto-scrolls\./);
  },

  'arena-crowd-arms': (doc) => {
    const env = source('src/components/scene3d/arenaEnvironment.ts');
    assert.match(env, /crowdArm\.name = 'arena_crowd_arms'/);
    assert.match(env, /pulse > 0\.2 \? Math\.min\(1, \(pulse - 0\.2\) \/ 0\.6\) : 0/);
    assert.match(env, /scratch\.rotation\.set\(0, seat\.yaw, -0\.32 \+ laughShake\)/);
    assert.match(env, /const armSide = 0\.17 \* seat\.scale/);
    assert.match(env, /crowdWaveStrength\(waveKind, waveProgress, seat\.waveAngle\)/);
    assert.match(doc, /\*\*Crowd arms — the roar made visible\.\*\*/);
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

  'arena-wave32-demand-brackets': (doc) => {
    const engine = source('src/game/arenaCircuitEngine.ts');
    assert.match(engine, /category: 'monstrum_match'/);
    assert.match(engine, /category: 'pram_spectacle'/);
    assert.match(engine, /category: 'cruelty_match'/);
    assert.match(engine, /category: 'hybrid_spectacle'/);
    assert.match(doc, /\*\*The Gilded Pram\*\* \(`pram_spectacle`\)/);
    assert.match(doc, /the Gilded Pram asks for `pram_spectacle`/);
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
  },
  'office-practica-wave26-fineprint': (doc) => {
    for (const [intel, expected] of [
      [-20, 50],
      [-0.4, 50],
      [0, 50],
      [0.4, 50],
      [10, 61],
      [20, 72],
      [24.4, 76],
      [24.6, 78],
      [50, 105],
      [99, 159],
      [99.4, 159],
      [100, 160],
      [250, 160],
      [Number.NaN, 72],
      [Number.POSITIVE_INFINITY, 72],
      [Number.NEGATIVE_INFINITY, 72],
      [undefined as unknown as number, 72],
    ] as const) {
      assert.equal(roosterFarcePurse(intel), expected, `roosterFarcePurse(${String(intel)})`);
    }
    // Executioner subjects expose the same clamped intel the detail prints, and nothing else exposes it.
    const executionerBase = practiceCampaign({
      currentOfficeId: 'executioner',
      prisoners: [
        callingPrisoner('p20', { infoValue: 20 }),
        callingPrisoner('p0', { infoValue: -20 }),
        callingPrisoner('p250', { infoValue: 250 }),
        callingPrisoner('pnan', { infoValue: Number.NaN }),
        callingPrisoner('pmissing', { infoValue: undefined as unknown as number, broken: true }),
        callingPrisoner('p50', { infoValue: 50.4 }),
      ],
    });
    const executioner = officePracticeView(executionerBase, 'executioner');
    assert.deepEqual(
      executioner.subjects.map((s) => [s.id, s.intel]),
      [
        ['p20', 20],
        ['p0', 0],
        ['p250', 100],
        ['pnan', 20],
        ['pmissing', 20],
        ['p50', 50],
      ]
    );
    assert.deepEqual(
      executioner.subjects.map((s) => s.detail),
      [
        'war captive · intel 20',
        'war captive · intel 0',
        'war captive · intel 100',
        'war captive · intel 20',
        'war captive · intel 20 · broken',
        'war captive · intel 50',
      ]
    );
    for (const officeId of ['eugenicist', 'chemist', 'psychiatrist', 'libitinarius'] as const) {
      for (const subject of officePracticeView(executionerBase, officeId).subjects) {
        assert.equal('intel' in subject, false, `${officeId} subject ${subject.id} exposes no intel`);
      }
    }
    // Every Rooster Farce protocol call pays exactly what the shared helper quotes.
    for (const infoValue of [-20, 0, 10, 20, 24.6, 50, 99, 100, 250, Number.NaN]) {
      const intel = Math.max(0, Math.min(100, Math.round(Number.isFinite(infoValue) ? infoValue : 20)));
      const expectedPurse = roosterFarcePurse(intel);
      const base = practiceCampaign({
        currentOfficeId: 'executioner',
        dinarii: 1000,
        prisoners: [callingPrisoner('farce', { infoValue, broken: true })],
      });
      const run = performOfficePractice(base, 'executioner', 'rooster_farce', 'farce');
      assert.equal(run.ok, true, run.message);
      assert.equal(run.state.dinarii, 1000 + expectedPurse, `intel ${infoValue}: payout ${expectedPurse}`);
      assert.equal(run.state.dinarii - 1000, 50 + Math.round(intel * 1.1));
      assert.ok(run.message.includes(`dinarii +${expectedPurse} (intel ${intel})`), 'message quotes the same purse');
      assert.equal(run.state.prisoners?.length, 0, 'the prisoner is consumed');
      assert.equal(
        run.state.remains?.length,
        (base.remains?.length ?? 0) + 1,
        'the remains are recorded'
      );
    }
    // Chemist slave detail appends the floored/clamped dose; prisoners and other offices do not.
    const chemistBase = practiceCampaign({
      currentOfficeId: 'chemist',
      energyStockpile: 100,
      slaves: [
        callingSlave('d0', { health: 80, psychState: 'steady' }),
        callingSlave('d1', { health: 61, psychState: 'serene', chemistDoses: 1 }),
        callingSlave('d2', { health: 90, psychState: 'feral', chemistDoses: 2 }),
        callingSlave('over', { health: 70, chemistDoses: 5 }),
        callingSlave('under', { health: 70, chemistDoses: -3 }),
        callingSlave('frac', { health: 70, chemistDoses: 1.9 }),
        callingSlave('nan', { health: 70, chemistDoses: Number.NaN }),
        callingSlave('dead', { health: 0, chemistDoses: 2 }),
      ],
      prisoners: [
        callingPrisoner('p1', { psychState: 'steady' }),
        callingPrisoner('p2', { psychState: 'devout' }),
      ],
    });
    const chemist = officePracticeView(chemistBase, 'chemist');
    assert.deepEqual(chemist.subjects.map((s) => s.id), [
      'd0',
      'd1',
      'd2',
      'over',
      'under',
      'frac',
      'nan',
      'p1',
      'p2',
    ]);
    const chemDetail = (id: string) => chemist.subjects.find((s) => s.id === id)!.detail;
    assert.equal(chemDetail('d0'), 'Health 80 · Steady — no arena effect · Dose 0/2');
    assert.equal(chemDetail('d1'), 'Health 61 · Serene — +8 shield · Dose 1/2');
    assert.equal(chemDetail('d2'), 'Health 90 · Feral — +15% attack (min +2), −10% max HP · Dose 2/2');
    assert.equal(chemDetail('over'), 'Health 70 · Steady — no arena effect · Dose 2/2');
    assert.equal(chemDetail('under'), 'Health 70 · Steady — no arena effect · Dose 0/2');
    assert.equal(chemDetail('frac'), 'Health 70 · Steady — no arena effect · Dose 1/2');
    assert.equal(chemDetail('nan'), 'Health 70 · Steady — no arena effect · Dose 0/2');
    assert.equal(chemDetail('p1'), 'War captive · Steady — no arena effect', 'prisoners keep no dose suffix');
    assert.equal(chemDetail('p2'), 'War captive · Devout — +15% max HP (min +2), +4 shield, −5% attack');
    for (const officeId of ['eugenicist', 'psychiatrist', 'executioner', 'libitinarius'] as const) {
      for (const subject of officePracticeView(chemistBase, officeId).subjects) {
        assert.ok(!subject.detail.includes('Dose '), `${officeId} subject ${subject.id} has no dose suffix`);
      }
    }
    const engine = source('src/game/officePractices.ts');
    for (const token of [
      'export function roosterFarcePurse(intel: number): number {',
      'const safeIntel = clamp(Math.round(finite(intel, 20)), 0, 100);',
      'return 50 + Math.round(safeIntel * 1.1);',
      'intel?: number;',
      'detail: `Health ${Math.floor(finite(s.health))} · ${psychStateLabel(s.psychState)} · Dose ${clamp(Math.floor(finite(s.chemistDoses)), 0, 2)}/2`,',
      'const purse = roosterFarcePurse(intel);',
      'intel,',
    ]) {
      assert.ok(engine.includes(token), `officePractices must contain ${JSON.stringify(token)}`);
    }
    const panel = source('src/components/OfficePracticesPanel.tsx');
    for (const token of [
      'roosterFarcePurse,',
      'const selectedSubject = view.subjects.find((subject) => subject.id === selectedSubjectId);',
      "view.id === 'executioner' && selectedSubject?.intel !== undefined",
      'data-testid="office-executioner-preview"',
      "Sentence preview · Rooster Farce on {selectedSubject.name}:{' '}",
      '+{roosterFarcePurse(selectedSubject.intel)} DA',
      '(intel {selectedSubject.intel}) · Public Example +4 dominance · Quiet Mercy +4 ethics',
    ]) {
      assert.ok(panel.includes(token), `OfficePracticesPanel must contain ${JSON.stringify(token)}`);
    }
    assert.ok(doc.includes('`office-executioner-preview`'), 'the owner guide pins the preview test id');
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
  'wave-26-cross-links': (doc) => {
    for (const rel of [
      'DOCUMENTATION.md',
      'docs/office-practica.md',
      'docs/arena-breeding-gambling.md',
      'docs/arena-callings.md',
      'docs/gameplay-complete-guide.md',
    ]) {
      assert.ok(source(rel).includes('Wave 26'), `${rel} mentions Wave 26`);
    }
    const office = source('docs/office-practica.md');
    for (const link of [
      'docs/arena-breeding-gambling.md',
      'docs/arena-callings.md',
      'docs/gameplay-complete-guide.md',
      'DOCUMENTATION.md',
    ]) {
      assert.ok(office.includes(link), `the office owner guide links ${link}`);
    }
    assert.ok(office.includes('## XIV. Wave 26 — Fine Print & Favour'), 'the Wave 26 owner section exists');
    assert.ok(office.includes('## XVIII. Archival Provenance & Cross-References'), 'the provenance section is renumbered');
    const documentation = source('DOCUMENTATION.md');
    for (const token of [
      'arenaFavorPrizeMultiplier',
      'roosterFarcePurse(intel)',
      'office-executioner-preview',
      'Dose N/2',
      'psychStateLabel',
      'docs/office-practica.md',
    ]) {
      assert.ok(documentation.includes(token), `DOCUMENTATION.md restates ${JSON.stringify(token)}`);
    }
    assert.ok(documentation.includes('**Doctrinal Office Practica (Waves 16–38)**'), 'the docs map header is current');
    const gameplay = source('docs/gameplay-complete-guide.md');
    for (const token of [
      'arenaFavorPrizeMultiplier(favor)',
      'roosterFarcePurse(intel)',
      'office-executioner-preview',
      'Dose N/2',
      'psychStateLabel',
      'docs/office-practica.md',
    ]) {
      assert.ok(gameplay.includes(token), `the gameplay guide restates ${JSON.stringify(token)}`);
    }
    const arena = source('docs/arena-breeding-gambling.md');
    assert.ok(arena.includes('**The Imperator\'s favour on the *Ludi Cursus* purse (Wave 26).**'));
    assert.ok(arena.includes('office-practica.md) §XIV'), 'the arena guide links the Wave 26 owner section');
    const callings = source('docs/arena-callings.md');
    assert.ok(callings.includes('**Wave 26 — the Psychiatrist selector prints the arena condition.**'));
    assert.ok(callings.includes('docs/office-practica.md'), 'the callings guide links the office owner guide');
    for (const id of [
      'race-favor-wave26',
      'office-practica-wave26-fineprint',
      'arena-callings-wave26-psych-state',
      'wave-26-cross-links',
    ]) {
      assert.ok(DOC_PARITY_REGISTRY.some((entry) => entry.id === id), `the registry carries ${id}`);
    }
  },

  'office-practica-wave29-psych-preview': (doc) => {
    // Engine contract: the shared statline arithmetic and the exported preview helper.
    const office = source('src/game/officePractices.ts');
    for (const token of [
      'export interface PsychArenaStatline {',
      'maxHp: number;',
      'export function previewPsychArenaStats(',
      'function applyPsychStateToStatline(',
      'return applyPsychStateToStatline(psychStateOf(state), {',
      'const next = applyPsychStateToStatline(state, { hp, maxHp, attack, shield });',
    ]) {
      assert.ok(office.includes(token), `officePractices must include ${JSON.stringify(token)}`);
    }
    const combat = source('src/game/combatEngine.ts');
    assert.ok(combat.includes('export const LUDI_ASYLI_FIGHTER_BASE = { hp: 34, attack: 9, shield: 0 } as const;'));
    assert.ok(
      combat.includes('ludi_asyli: { hp: LUDI_ASYLI_FIGHTER_BASE.hp, attack: LUDI_ASYLI_FIGHTER_BASE.attack'),
      'boutStats.ludi_asyli reads the exported base'
    );
    assert.deepEqual(LUDI_ASYLI_FIGHTER_BASE, { hp: 34, attack: 9, shield: 0 });

    // The five-state table on the real Ludi Asyli base (preview side).
    const expected: Record<PsychState, { maxHp: number; hp: number; attack: number; shield: number }> = {
      steady: { maxHp: 34, hp: 34, attack: 9, shield: 0 },
      serene: { maxHp: 34, hp: 34, attack: 9, shield: 8 },
      devout: { maxHp: 39, hp: 39, attack: 8, shield: 4 },
      feral: { maxHp: 31, hp: 31, attack: 11, shield: 0 },
      lucid: { maxHp: 34, hp: 34, attack: 10, shield: 4 },
    };
    const states: PsychState[] = ['steady', 'feral', 'serene', 'devout', 'lucid'];
    for (const state of states) {
      assert.deepEqual(previewPsychArenaStats(state, LUDI_ASYLI_FIGHTER_BASE), expected[state], `${state} statline`);
    }
    // Corrupt / absent inputs are floored, unknown states behave like Steady, base is never mutated.
    assert.deepEqual(previewPsychArenaStats('serene', { hp: NaN, attack: Infinity, shield: NaN }), {
      maxHp: 0,
      hp: 0,
      attack: 0,
      shield: 8,
    });
    assert.deepEqual(previewPsychArenaStats('devout', { hp: NaN, attack: NaN, shield: Infinity }), {
      maxHp: 2,
      hp: 2,
      attack: 1,
      shield: 4,
    });
    assert.deepEqual(
      previewPsychArenaStats('bogus' as unknown as PsychState, LUDI_ASYLI_FIGHTER_BASE),
      expected.steady
    );
    assert.deepEqual(LUDI_ASYLI_FIGHTER_BASE, { hp: 34, attack: 9, shield: 0 }, 'the helper never mutates its base');

    // Preview ↔ live application parity: full health for every state.
    const campaignFor = (state: PsychState): CampaignState =>
      practiceCampaign({ asylumInmates: [callingInmate('w29', { psychState: state })] });
    const unitFrom = (seed: { hp?: number; maxHp?: number; attack?: number; shield?: number } = {}) =>
      ({
        id: 'ally_bout_w29',
        faction: 'player',
        hp: 34,
        maxHp: 34,
        attack: 9,
        shield: 0,
        ...seed,
      }) as unknown as CombatState['units'][number];
    for (const state of states) {
      const input: CombatState = { units: [unitFrom()] } as unknown as CombatState;
      const before = JSON.stringify(input);
      const out = applySubjectPsychologyToEncounter(input, campaignFor(state), 'w29');
      const unit = out.units[0];
      assert.deepEqual(
        { maxHp: unit.maxHp, hp: unit.hp, attack: unit.attack, shield: unit.shield },
        expected[state],
        `${state}: live unit equals the preview`
      );
      assert.equal(JSON.stringify(input), before, 'live application never mutates its input');
    }
    // Partial health stays live: the devout bonus raises current hp by the same amount, capped.
    const partial = (state: PsychState, seed: { hp?: number; maxHp?: number; attack?: number; shield?: number } = {}) =>
      applySubjectPsychologyToEncounter(
        { units: [unitFrom({ hp: 20, ...seed })] } as unknown as CombatState,
        campaignFor(state),
        'w29'
      ).units[0];
    const partialDevout = partial('devout');
    assert.deepEqual(
      {
        maxHp: partialDevout.maxHp,
        hp: partialDevout.hp,
        attack: partialDevout.attack,
        shield: partialDevout.shield,
      },
      { maxHp: 39, hp: 25, attack: 8, shield: 4 }
    );
    assert.equal(partial('feral').hp, 20, 'feral clamps the penalty without lowering current hp');
    assert.equal(partial('devout', { attack: 1 }).attack, 1, 'the devout attack floor stays 1');
    // Dead / corrupt-health units and unknown subjects are untouched, preserving the old contract.
    const dead: CombatState = { units: [unitFrom({ hp: 0 })] } as unknown as CombatState;
    assert.equal(applySubjectPsychologyToEncounter(dead, campaignFor('serene'), 'w29'), dead);
    const unknownSubject: CombatState = { units: [unitFrom()] } as unknown as CombatState;
    assert.equal(applySubjectPsychologyToEncounter(unknownSubject, campaignFor('feral'), 'nobody'), unknownSubject);

    // The generated Ludi Asyli bout fields the exported base and keeps shield 0.
    const campaign = createInitialCampaign(CALLING_PROFILE);
    const encounter = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign, {
      spectator: true,
      spectatorBout: {
        category: 'ludi_asyli',
        fighter: { kind: 'asylum', id: 'w29', name: 'Mad Livia' },
      },
    });
    const fielded = encounter.units.find((unit) => unit.id === 'ally_bout_w29');
    assert.ok(fielded, 'the asylum inmate is fielded as ally_bout_<id>');
    assert.equal(fielded!.faction, 'player');
    assert.equal(fielded!.hp, LUDI_ASYLI_FIGHTER_BASE.hp);
    assert.equal(fielded!.maxHp, LUDI_ASYLI_FIGHTER_BASE.hp);
    assert.equal(fielded!.attack, LUDI_ASYLI_FIGHTER_BASE.attack);
    assert.equal(fielded!.shield, 0);
    assert.deepEqual(
      { maxHp: fielded!.maxHp, hp: fielded!.hp, attack: fielded!.attack, shield: fielded!.shield },
      previewPsychArenaStats('steady', LUDI_ASYLI_FIGHTER_BASE)
    );

    // The Polity line shows the effective (twin-aware) state, never the raw record.
    const twinCampaign: CampaignState = practiceCampaign({
      asylumInmates: [callingInmate('twin', { enslaved: true, psychState: 'steady' })],
      slaves: [callingSlave('slave_asylum_twin', { psychState: 'feral' })],
    });
    assert.equal(stateOf(twinCampaign, 'twin'), 'feral');
    assert.equal(psychStateLabel(stateOf(twinCampaign, 'twin')), 'Feral — +15% attack (min +2), −10% max HP');

    // Panel: the preview is rendered only inside the Psychiatrist's collapsible body, once, in position.
    const panel = source('src/components/OfficePracticesPanel.tsx');
    for (const token of [
      "import { LUDI_ASYLI_FIGHTER_BASE } from '../game/combatEngine';",
      'previewPsychArenaStats,',
      'stateOf,',
      'function psychArenaPreviewCopy(campaign: CampaignState, subjectId: string): string {',
      'const stats = previewPsychArenaStats(state, base);',
      'const nowState = stateOf(campaign, subjectId);',
      "const nowLabel = PSYCH_STATE_LABELS[nowState].split(' — ')[0];",
      '`On the sand, before calling boons (Ludi Asyli ${base.hp} HP · ${base.attack} ATK · ${base.shield} shield): ` +',
      "`now ${nowLabel} ${statline(nowState)} · Serene ${statline('serene')} · Devout ${statline('devout')} · Feral ${statline('feral')}`",
      "view.id === 'psychiatrist' && selectedSubject && (",
      'data-testid="office-psych-arena-preview"',
      '{psychArenaPreviewCopy(campaign, selectedSubject.id)}',
      'hidden={!open}',
    ]) {
      assert.ok(panel.includes(token), `OfficePracticesPanel must contain ${JSON.stringify(token)}`);
    }
    assert.equal(panel.split('data-testid="office-psych-arena-preview"').length - 1, 1, 'one preview element');
    const bodyStart = panel.indexOf('id={`office-practice-body-${view.id}`}');
    const bodyEnd = panel.indexOf('</article>', bodyStart);
    assert.ok(bodyStart >= 0 && bodyEnd > bodyStart, 'the preview sits inside the office body');
    const body = panel.slice(bodyStart, bodyEnd);
    const targetBox = body.indexOf('{view.targetLabel}');
    const preview = body.indexOf('data-testid="office-psych-arena-preview"');
    const protocolGrid = body.indexOf('<div className="grid grid-cols-1 gap-1.5 md:grid-cols-3">');
    assert.ok(targetBox >= 0 && preview > targetBox, 'preview renders after the subject box');
    assert.ok(protocolGrid > preview, 'preview renders before the protocol grid');

    // Polity: the effective-state line and its data hooks.
    const polity = source('src/components/PolityView.tsx');
    for (const token of [
      "import { psychStateLabel, stateOf } from '../game/officePractices';",
      'const psychState = stateOf(campaign, inmate.id);',
      'data-testid={`inmate-psych-state-${inmate.id}`}',
      'data-psych-state={psychState}',
      'psyche {inmate.psyche} · {psychStateLabel(psychState)}',
    ]) {
      assert.ok(polity.includes(token), `PolityView must contain ${JSON.stringify(token)}`);
    }
    const lineStart = polity.indexOf('psyche {inmate.psyche}');
    const lineBlock = polity.slice(polity.lastIndexOf('<div', lineStart), polity.indexOf('</div>', lineStart));
    assert.equal(lineBlock.includes('inmate.psychState'), false, 'the line never shows the raw inmate state');

    // Doc: owner guide carries the section, helper contract, table and preview copy.
    assert.ok(doc.includes('## XV. Wave 29 — Asylum on the Sand'));
    assert.ok(doc.includes('## XVIII. Archival Provenance & Cross-References'));
  },

  'wave-29-cross-links': () => {
    for (const rel of [
      'DOCUMENTATION.md',
      'docs/office-practica.md',
      'docs/family-relationships.md',
      'docs/arena-breeding-gambling.md',
      'docs/arena-callings.md',
      'docs/gameplay-complete-guide.md',
    ]) {
      assert.ok(source(rel).includes('Wave 29'), `${rel} mentions Wave 29`);
    }
    const office = source('docs/office-practica.md');
    assert.ok(office.includes('## XV. Wave 29 — Asylum on the Sand'), 'the Wave 29 owner section exists');
    assert.ok(office.includes('## XVIII. Archival Provenance & Cross-References'), 'provenance follows at XVIII');
    for (const link of [
      'docs/arena-breeding-gambling.md',
      'docs/arena-callings.md',
      'docs/family-relationships.md',
      'docs/gameplay-complete-guide.md',
      'DOCUMENTATION.md',
    ]) {
      assert.ok(office.includes(link), `the office owner guide links ${link}`);
    }
    const documentation = source('DOCUMENTATION.md');
    for (const token of [
      'Wave 29 — Asylum on the Sand',
      'previewPsychArenaStats(state, base)',
      'office-psych-arena-preview',
      'LUDI_ASYLI_FIGHTER_BASE = { hp: 34, attack: 9, shield: 0 } as const',
      'inmate-psych-state-<id>',
      'Doctrinal Office Practica (Waves 16–38)',
      'docs/office-practica.md',
      'docs/family-relationships.md',
    ]) {
      assert.ok(documentation.includes(token), `DOCUMENTATION.md restates ${JSON.stringify(token)}`);
    }
    const gameplay = source('docs/gameplay-complete-guide.md');
    for (const token of [
      'Wave 29 — Asylum on the Sand',
      'previewPsychArenaStats(state, base)',
      'LUDI_ASYLI_FIGHTER_BASE = { hp: 34, attack: 9, shield: 0 } as const',
      'office-psych-arena-preview',
      'inmate-psych-state-<id>',
      'data-psych-state={psychState}',
      'docs/office-practica.md',
      '§XV',
    ]) {
      assert.ok(gameplay.includes(token), `the gameplay guide restates ${JSON.stringify(token)}`);
    }
    const family = source('docs/family-relationships.md');
    for (const token of [
      'Wave 29 — the asylum card names the effective condition.',
      'psyche {inmate.psyche} · {psychStateLabel(psychState)}',
      'inmate-psych-state-<id>',
      'data-psych-state={psychState}',
      'stateOf(campaign, inmate.id)',
      'slave_asylum_<id>',
      'docs/office-practica.md',
      '§XV',
    ]) {
      assert.ok(family.includes(token), `the asylum guide restates ${JSON.stringify(token)}`);
    }
    const arena = source('docs/arena-breeding-gambling.md');
    for (const token of [
      '**Wave 29 — Asylum on the Sand.**',
      'office-psych-arena-preview',
      'previewPsychArenaStats(state, base)',
      'LUDI_ASYLI_FIGHTER_BASE = { hp: 34, attack: 9, shield: 0 }',
      'docs/office-practica.md',
      '§XV',
    ]) {
      assert.ok(arena.includes(token), `the arena guide restates ${JSON.stringify(token)}`);
    }
    const callings = source('docs/arena-callings.md');
    for (const token of [
      'Wave 29',
      'office-psych-arena-preview',
      'previewPsychArenaStats',
      'docs/office-practica.md',
      '§XV',
    ]) {
      assert.ok(callings.includes(token), `the callings guide restates ${JSON.stringify(token)}`);
    }
    for (const id of ['office-practica-wave29-psych-preview', 'wave-29-cross-links']) {
      assert.ok(DOC_PARITY_REGISTRY.some((entry) => entry.id === id), `the registry carries ${id}`);
    }
    assert.ok(
      source('src/game/arenaDocParity.test.ts').includes('Wave 29 — Asylum on the Sand'),
      'arenaDocParity pins the Wave 29 arena paragraph'
    );
  },

  'office-practica-wave34-docket-ledger': (doc) => {
    // Helper contract: floor the current cycle at 0 (non-finite/missing → 0) then advance one.
    assert.equal(nextDocketCycle(0), 1);
    assert.equal(nextDocketCycle(1), 2);
    assert.equal(nextDocketCycle(2), 3);
    assert.equal(nextDocketCycle(3), 4);
    assert.equal(nextDocketCycle(2.9), 3, 'fractional cycles floor before advancing');
    for (const corrupt of [
      -0.5,
      -1,
      -7,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
      undefined as unknown as number,
    ]) {
      assert.equal(nextDocketCycle(corrupt), 1, `corrupt cycle ${String(corrupt)} reads as 0 then advances to 1`);
    }

    const rotations: Record<string, string[]> = {
      eugenicist: ['legion', 'venator', 'oracle'],
      chemist: ['fury', 'serenity', 'clarity'],
      psychiatrist: ['catharsis', 'aversion', 'conditioning'],
      executioner: ['public_example', 'rooster_farce', 'quiet_mercy'],
      libitinarius: ['pyre', 'grave', 'study'],
    };
    for (const officeId of OFFICE_PRACTICE_IDS) {
      const ids = rotations[officeId];
      for (const cycle of [-2, 0, 1, 2, 3, 4, 5.9, Number.NaN]) {
        const current = chanceryChoiceProtocolId(officeId, cycle);
        const next = chanceryChoiceProtocolId(officeId, nextDocketCycle(cycle));
        const safe = Math.max(0, Math.floor(Number.isFinite(cycle) ? cycle : 0));
        assert.equal(current, ids[safe % 3], `${officeId} cycle ${String(cycle)} current mark`);
        assert.equal(next, ids[(safe + 1) % 3], `${officeId} cycle ${String(cycle)} next docket`);
        assert.notEqual(next, current, `${officeId} cycle ${String(cycle)}: the next docket never repeats the current rite`);
      }
    }

    // The view exposes the next protocol, but markedForPurse stays on the current cycle only.
    const powered: CampaignState = practiceCampaign({
      cycle: 1,
      markusAttention: { tier: 4, noticeCount: 1, lastTutorCycle: 0, seenLineIds: [], takenOver: true },
      markusDispleasure: 50,
    });
    for (const officeId of OFFICE_PRACTICE_IDS) {
      const view = officePracticeView(powered, officeId);
      const nextId = chanceryChoiceProtocolId(officeId, nextDocketCycle(powered.cycle));
      assert.ok(view.protocols.some((p) => p.id === nextId), `${officeId}: the next docket resolves in view.protocols`);
      assert.equal(
        view.protocols.find((p) => p.id === nextId)!.markedForPurse,
        false,
        `${officeId}: the next docket is not marked for the purse`
      );
      assert.deepEqual(
        view.protocols.filter((p) => p.markedForPurse).map((p) => p.id),
        [chanceryChoiceProtocolId(officeId, powered.cycle)],
        `${officeId}: only the current-cycle rite is marked in power`
      );
      const advisory = officePracticeView(practiceCampaign({ cycle: 1 }), officeId);
      assert.ok(advisory.protocols.every((p) => p.markedForPurse === false), `${officeId}: no purse mark out of power`);
      const ended = officePracticeView({ ...powered, endingReached: 'sovereign_leviathan' }, officeId);
      assert.ok(ended.protocols.every((p) => p.markedForPurse === false), `${officeId}: endingReached clears the purse mark`);
      assert.ok(
        ended.protocols.some((p) => p.id === chanceryChoiceProtocolId(officeId, nextDocketCycle(powered.cycle))),
        `${officeId}: the next docket still resolves after the ending`
      );
    }

    // The purse still pays the current mark only: at cycle 0 the Chemist's fury pays, the next serenity does not.
    assert.equal(chanceryChoiceProtocolId('chemist', 0), 'fury');
    assert.equal(chanceryChoiceProtocolId('chemist', nextDocketCycle(0)), 'serenity');
    const purseBase = practiceCampaign({
      cycle: 0,
      dinarii: 1000,
      slaves: [callingSlave('w34_purse', { health: 61, chemistDoses: 1, psychState: 'serene' })],
      markusAttention: { tier: 4, noticeCount: 1, lastTutorCycle: 0, seenLineIds: [], takenOver: true },
      markusDispleasure: 50,
    });
    const currentRun = performOfficePractice(purseBase, 'chemist', 'fury', 'w34_purse');
    assert.equal(currentRun.ok, true, currentRun.message);
    assert.equal(
      currentRun.state.dinarii - purseBase.dinarii,
      CHANCERY_PURSE_DA,
      'the current marked rite still pays the +10 DA purse'
    );
    assert.ok(currentRun.message.includes('The Chancery’s Purse: Fury Tincture was marked on this cycle’s docket.'));
    const nextRun = performOfficePractice(purseBase, 'chemist', 'serenity', 'w34_purse');
    assert.equal(nextRun.ok, true, nextRun.message);
    assert.equal(nextRun.state.dinarii, purseBase.dinarii, 'performing the next cycle’s rite now pays nothing');
    assert.equal(nextRun.message.includes('The Chancery’s Purse:'), false);

    // The ledger metadata: Chemist and Eugenicist slave subjects only, detail strings unchanged.
    const ledgerStats = { might: 9, agility: 4, intellect: 11, charisma: 6, cunning: 7, resilience: 8 };
    const campaign: CampaignState = practiceCampaign({
      slaves: [
        callingSlave('w34_chem', { stats: ledgerStats, health: 61, chemistDoses: 1, psychState: 'serene', geneticTier: 2 }),
        callingSlave('w34_eug', { stats: ledgerStats, health: 70.9, geneticTier: 2, chemistDoses: 5, psychState: 'feral' }),
        callingSlave('w34_corrupt', { health: 50, chemistDoses: Number.NaN, geneticTier: Number.NaN }),
        callingSlave('w34_over', { health: 55, chemistDoses: 5, geneticTier: 9 }),
        callingSlave('w34_frac', { health: 57.9, chemistDoses: 1.9, geneticTier: 1.9 }),
        callingSlave('w34_tier3', { health: 45, geneticTier: 3 }),
        callingSlave('w34_nostats', { health: 33, stats: undefined as unknown as Slave['stats'] }),
      ],
      prisoners: [callingPrisoner('w34_prisoner', { psychState: 'devout' })],
      asylumInmates: [callingInmate('w34_inmate', { enslaved: false })],
      remains: [callingRemains('w34_remains')],
    });
    const chemist = officePracticeView(campaign, 'chemist');
    const chemOpt = chemist.subjects.find((s) => s.id === 'w34_chem')!;
    assert.deepEqual(chemOpt.stats, ledgerStats);
    assert.equal(chemOpt.health, 61);
    assert.equal(chemOpt.chemistDoses, 1);
    assert.equal(chemOpt.psychState, 'serene');
    assert.equal(chemOpt.geneticTier, undefined, 'Chemist subjects do not expose the Eugenicist tier');
    assert.equal(chemOpt.detail, 'Health 61 · Serene — +8 shield · Dose 1/2');
    assert.equal(chemist.subjects.find((s) => s.id === 'w34_corrupt')!.chemistDoses, 0);
    assert.equal(
      chemist.subjects.find((s) => s.id === 'w34_corrupt')!.detail,
      'Health 50 · Steady — no arena effect · Dose 0/2'
    );
    assert.equal(chemist.subjects.find((s) => s.id === 'w34_over')!.chemistDoses, 2);
    assert.equal(chemist.subjects.find((s) => s.id === 'w34_frac')!.chemistDoses, 1);
    assert.equal(chemist.subjects.find((s) => s.id === 'w34_frac')!.health, 57);
    const noStatsChem = chemist.subjects.find((s) => s.id === 'w34_nostats')!;
    assert.equal(noStatsChem.stats, undefined);
    assert.equal(noStatsChem.health, 33, 'health metadata survives a corrupt stat block');
    assert.equal(noStatsChem.chemistDoses, 0);
    assert.equal(noStatsChem.detail, 'Health 33 · Steady — no arena effect · Dose 0/2');
    const prisonerOpt = chemist.subjects.find((s) => s.id === 'w34_prisoner')!;
    assert.equal(prisonerOpt.detail, 'War captive · Devout — +15% max HP (min +2), +4 shield, −5% attack');
    for (const field of ['stats', 'health', 'geneticTier', 'chemistDoses', 'psychState'] as const) {
      assert.equal(prisonerOpt[field], undefined, `Chemist prisoner options carry no ${field} metadata`);
    }

    const eugenicist = officePracticeView(campaign, 'eugenicist');
    const eugOpt = eugenicist.subjects.find((s) => s.id === 'w34_eug')!;
    assert.deepEqual(eugOpt.stats, ledgerStats);
    assert.equal(eugOpt.health, 70);
    assert.equal(eugOpt.geneticTier, 2);
    assert.equal(eugOpt.chemistDoses, undefined);
    assert.equal(eugOpt.psychState, undefined);
    assert.equal(eugOpt.detail, 'Splice tier 2 · health 70');
    assert.equal(eugenicist.subjects.find((s) => s.id === 'w34_corrupt')!.geneticTier, 0);
    assert.equal(eugenicist.subjects.find((s) => s.id === 'w34_frac')!.geneticTier, 1);
    assert.equal(eugenicist.subjects.find((s) => s.id === 'w34_frac')!.health, 57);
    assert.ok(!eugenicist.subjects.some((s) => s.id === 'w34_tier3'), 'tier 3 slaves stay ineligible');
    assert.ok(!eugenicist.subjects.some((s) => s.id === 'w34_over'), 'over-cap tiers stay ineligible');
    assert.equal(eugenicist.subjects.find((s) => s.id === 'w34_nostats')!.stats, undefined);
    assert.equal(eugenicist.subjects.find((s) => s.id === 'w34_nostats')!.health, 33);

    for (const officeId of ['psychiatrist', 'executioner', 'libitinarius'] as const) {
      for (const subject of officePracticeView(campaign, officeId).subjects) {
        for (const field of ['stats', 'health', 'geneticTier', 'chemistDoses', 'psychState'] as const) {
          assert.equal(subject[field], undefined, `${officeId} subject ${subject.id} exposes no ${field} ledger metadata`);
        }
      }
    }
    const executionerOption = officePracticeView(campaign, 'executioner').subjects.find((s) => s.id === 'w34_prisoner')!;
    assert.equal(executionerOption.intel, 20, 'Executioner intel metadata is untouched');
    assert.equal(executionerOption.detail, 'war captive · intel 20');

    // No save-field change: the helper and ledger are pure display reads.
    const save = source('src/game/saveSystem.ts');
    for (const token of ['nextDocketCycle', 'office-next-docket', 'office-subject-ledger', 'ledgerStat', 'hasSubjectLedger']) {
      assert.equal(save.includes(token), false, `the save system carries no Wave 34 field (${token})`);
    }
    const office = source('src/game/officePractices.ts');
    for (const token of [
      'export function nextDocketCycle(cycle: unknown): number {',
      'return Math.max(0, Math.floor(finite(cycle))) + 1;',
      'stats?: CharacterStats;',
      'health?: number;',
      'geneticTier?: number;',
      'chemistDoses?: number;',
      'psychState?: PsychState;',
      'stats: s.stats,',
      'geneticTier: tier,',
      'chemistDoses: clamp(Math.floor(finite(s.chemistDoses)), 0, 2),',
      'psychState: psychStateOf(s.psychState),',
    ]) {
      assert.ok(office.includes(token), `officePractices must contain ${JSON.stringify(token)}`);
    }

    // The panel: exact collapsed next-docket markup and the Chemist/Eugenicist ledger.
    const panel = source('src/components/OfficePracticesPanel.tsx');
    for (const token of [
      'nextDocketCycle,',
      'const nextProtocolId = chanceryChoiceProtocolId(view.id, nextDocketCycle(campaign.cycle));',
      'const nextProtocolName = view.protocols.find((p) => p.id === nextProtocolId)?.name;',
      '{nextProtocolName ? (',
      'data-testid={`office-next-docket-${view.id}`}',
      'data-next-protocol={nextProtocolId}',
      'title="Next cycle\'s marked rite (Chancery\'s Purse)."',
      'Next docket · {nextProtocolName}',
      'data-testid={`office-subject-ledger-${view.id}`}',
      "view.id === 'chemist' || view.id === 'eugenicist'",
      'MGT {ledgerStat(ledgerStats.might)} · AGI {ledgerStat(ledgerStats.agility)} · INT{\' \'}',
      '{ledgerStat(ledgerStats.intellect)} · CHA {ledgerStat(ledgerStats.charisma)} · CUN{\' \'}',
      '{ledgerStat(ledgerStats.cunning)} · RES {ledgerStat(ledgerStats.resilience)}',
      '<span>health {ledgerHealthValue}</span>',
      '<span>Dose {ledgerDoses}/2</span>',
      '<span>{psychStateLabel(selectedSubject?.psychState)}</span>',
      '<span>Splice tier {ledgerTier}/3</span>',
      'function hasSubjectLedger(subject: OfficePracticeSubjectOption | undefined): boolean {',
      'function ledgerStat(value: unknown): number {',
      'Math.max(0, Math.min(12, Math.round(finiteNumber(value) ?? 0)))',
      'Math.max(0, Math.min(100, Math.round(n)))',
      'Math.max(0, Math.min(max, Math.floor(n)))',
    ]) {
      assert.ok(panel.includes(token), `OfficePracticesPanel must contain ${JSON.stringify(token)}`);
    }
    assert.equal(panel.split('data-testid={`office-next-docket-${view.id}`}').length - 1, 1, 'one next-docket line per office card');
    assert.equal(panel.split('data-testid={`office-subject-ledger-${view.id}`}').length - 1, 1, 'one shared subject ledger in the card markup');

    // Placement: the docket line is after the toggle button and before the hidden body.
    const toggleStart = panel.indexOf('data-testid={`office-practice-toggle-${view.id}`}');
    const toggleClose = panel.indexOf('</button>', toggleStart);
    const docketStart = panel.indexOf('data-testid={`office-next-docket-${view.id}`}');
    const bodyStart = panel.indexOf('id={`office-practice-body-${view.id}`}');
    assert.ok(toggleStart > 0 && toggleClose > toggleStart, 'the accordion toggle button exists');
    assert.ok(docketStart > toggleClose, 'the docket line follows the toggle button, not inside it');
    assert.ok(docketStart < bodyStart, 'the docket line sits before the collapsible body so it stays visible while collapsed');
    const body = panel.slice(bodyStart, panel.indexOf('</article>', bodyStart));
    assert.ok(body.slice(0, 200).includes('hidden={!open}'), 'the body still carries hidden={!open}');
    assert.equal(body.includes('office-next-docket-${view.id}'), false, 'the docket line is not inside the hidden body');
    const docketBlockStart = panel.lastIndexOf('{nextProtocolName ? (', docketStart);
    const docketBlock = panel.slice(docketBlockStart, panel.indexOf('</p>', docketStart) + 4);
    assert.equal(docketBlock.includes('inPower'), false, 'the next docket is not gated on Markus power');
    assert.equal(docketBlock.includes('endingReached'), false, 'the next docket is not gated on the ending');
    assert.equal(docketBlock.includes('hidden='), false, 'the next docket is never hidden behind the collapse');
    assert.equal(docketBlock.includes('markedForPurse'), false, 'the next docket never rewrites the current purse flag');

    // Placement: the ledger is inside the body after the subject box and before previews/protocols.
    const ledgerInBody = body.indexOf('office-subject-ledger-${view.id}');
    assert.ok(ledgerInBody > 0, 'the ledger is inside the collapsible body');
    const subjectBox = body.indexOf('{view.targetLabel}');
    const psychPreview = body.indexOf('office-psych-arena-preview');
    const executionerPreview = body.indexOf('office-executioner-preview');
    const protocolGrid = body.indexOf('office-practice-${view.id}-${protocol.id}');
    assert.ok(subjectBox > 0 && subjectBox < ledgerInBody, 'the ledger follows the subject box');
    assert.ok(ledgerInBody < psychPreview, 'the ledger precedes the Psychiatrist preview');
    assert.ok(ledgerInBody < executionerPreview, 'the ledger precedes the Executioner preview');
    assert.ok(ledgerInBody < protocolGrid, 'the ledger precedes the protocol grid');

    // Doc: the owner guide states the helper, the visibility, the metadata and the no-change promise.
    for (const token of [
      '## XVI. Wave 34 — The Docket & the Ledger',
      '`nextDocketCycle(cycle)`',
      '`max(0, floor(finite(cycle))) + 1`',
      '`office-next-docket-<office>`',
      '`data-next-protocol={nextProtocolId}`',
      "`Next cycle's marked rite (Chancery's Purse).`",
      '`Next docket · {nextProtocolName}`',
      '`hidden={!open}`',
      '`office-subject-ledger-<office>`',
      '`MGT n · AGI n · INT n · CHA n · CUN n · RES n`',
      '`health n`',
      '`Dose n/2`',
      '`Splice tier n/3`',
      '## XVIII. Archival Provenance & Cross-References',
    ]) {
      assert.ok(doc.includes(token), `docs/office-practica.md must include ${JSON.stringify(token)}`);
    }
  },

  'wave-34-cross-links': () => {
    for (const rel of ['DOCUMENTATION.md', 'docs/office-practica.md', 'docs/gameplay-complete-guide.md']) {
      assert.ok(source(rel).includes('Wave 34'), `${rel} mentions Wave 34`);
    }
    const office = source('docs/office-practica.md');
    assert.ok(office.includes('## XVI. Wave 34 — The Docket & the Ledger'), 'the Wave 34 owner section exists');
    assert.ok(office.includes('## XVIII. Archival Provenance & Cross-References'), 'provenance follows at XVIII');
    for (const link of ['docs/gameplay-complete-guide.md', 'DOCUMENTATION.md', 'docs/arena-breeding-gambling.md', 'docs/arena-callings.md']) {
      assert.ok(office.includes(link), `the office owner guide links ${link}`);
    }
    assert.ok(office.includes('src/game/wave34DocketLedger.test.ts'), 'the office guide cites the Wave 34 unit suite');
    const documentation = source('DOCUMENTATION.md');
    for (const token of [
      'Wave 34 — The Docket & the Ledger',
      'nextDocketCycle(cycle)',
      'office-next-docket-<office>',
      'office-subject-ledger-<office>',
      'data-next-protocol',
      'markedForPurse',
      'Doctrinal Office Practica (Waves 16–38)',
      'docs/office-practica.md',
      '§XVI',
    ]) {
      assert.ok(documentation.includes(token), `DOCUMENTATION.md restates ${JSON.stringify(token)}`);
    }
    const gameplay = source('docs/gameplay-complete-guide.md');
    for (const token of [
      'The Docket & the Ledger — office previews (Wave 34)',
      'nextDocketCycle(cycle)',
      'office-next-docket-<office>',
      'office-subject-ledger-<office>',
      'data-next-protocol',
      'hidden={!open}',
      'markedForPurse',
      'Dose n/2',
      'Splice tier n/3',
      'docs/office-practica.md',
      '§XVI',
    ]) {
      assert.ok(gameplay.includes(token), `the gameplay guide restates ${JSON.stringify(token)}`);
    }
    for (const id of ['office-practica-wave34-docket-ledger', 'wave-34-cross-links']) {
      assert.ok(DOC_PARITY_REGISTRY.some((entry) => entry.id === id), `the registry carries ${id}`);
    }
  },

  'office-practica-wave38-outcome-preview': (doc) => {
    // Doc: section numbering, API, caps, copy and the parity promise.
    for (const token of [
      '## XVII. Wave 38 — Before the Dose',
      '## XVIII. Archival Provenance & Cross-References',
      '`previewChemistOutcome(subject, protocolId)`',
      '`previewEugenicistOutcome(subject, protocolId)`',
      '`ChemistOutcomePreview`',
      '`EugenicistOutcomePreview`',
      '`PracticeStatChange`',
      '`CHEMIST_EFFECTS`',
      '`EUGENICIST_EFFECTS`',
      '`rawHealth?: number`',
      '`rawHealth: finite(s.health)`',
      '`dosesBefore = clamp(Math.floor(finite(subject.chemistDoses)), 0, 2)`',
      '`tierBefore = clamp(Math.floor(finite(subject.geneticTier)), 0, 3)`',
      '`healthAfter = clamp(finite(health) - effect.healthLoss, 1, 100)`',
      '`healthAfter = capped ? clamp(finite(health), 1, 100) : clamp(finite(health) + effect.healthDelta, 1, 100)`',
      '`stats fixed · only the condition shifts`',
      '`Chemist outcome preview · Dose {dosesBefore}/2`',
      '`Eugenicist outcome preview`',
      '`office-chemist-outcome-preview`',
      '`office-eugenicist-outcome-preview`',
    ]) {
      assert.ok(doc.includes(token), `docs/office-practica.md must include ${JSON.stringify(token)}`);
    }

    // Engine: shared tables, exported types/helpers, clamps, null guards and the real-branch wiring.
    const engine = source('src/game/officePractices.ts');
    for (const token of [
      'const CHEMIST_EFFECTS: Record<string, ChemistEffectDef> = {',
      'const EUGENICIST_EFFECTS: Record<string, EugenicistEffectDef> = {',
      "fury: { bumps: { might: 2 }, healthDelta: -6, state: 'feral' },",
      "serenity: { bumps: { resilience: 2 }, healthDelta: 8, state: 'serene' },",
      "clarity: { bumps: { intellect: 2, agility: 2 }, healthDelta: 0, state: 'lucid' },",
      "legion: { bumps: { might: 3, resilience: 3 }, healthLoss: 10, state: 'steady' },",
      "venator: { bumps: { agility: 4, might: 2 }, healthLoss: 8, state: 'steady' },",
      "oracle: { bumps: { intellect: 4, resilience: 3 }, healthLoss: 6, state: 'lucid' },",
      'export interface PracticeStatChange {',
      '  stat: keyof CharacterStats;',
      '  from: number;',
      '  to: number;',
      'export interface ChemistOutcomePreview {',
      '  protocolId: string;',
      '  strain: string;',
      '  nextState: PsychState;',
      '  dosesBefore: number;',
      '  dosesAfter: number;',
      '  capped: boolean;',
      '  rawHealth?: number;',
      '  statsBefore: CharacterStats;',
      '  statsAfter: CharacterStats;',
      '  healthBefore: number;',
      '  healthAfter: number;',
      '  healthDelta: number;',
      '  statChanges: PracticeStatChange[];',
      'export interface EugenicistOutcomePreview {',
      '  tierBefore: number;',
      '  tierAfter: number;',
      'export function previewChemistOutcome(',
      'export function previewEugenicistOutcome(',
      '  rawHealth: finite(s.health),',
      'const health = subject.rawHealth ?? subject.health;',
      'const health = outcomeHealth(subject);',
      'if (!effect || !subject || health === undefined) return null;',
      'const dosesBefore = clamp(Math.floor(finite(subject.chemistDoses)), 0, 2);',
      'const capped = dosesBefore >= 2;',
      'dosesAfter: Math.min(2, dosesBefore + 1),',
      'const statsAfter = capped ? statsBefore : bumpStats(subject.stats, effect.bumps);',
      'healthAfter = capped',
      'clamp(finite(health), 1, 100)',
      'clamp(finite(health) + effect.healthDelta, 1, 100)',
      'healthDelta: capped ? 0 : effect.healthDelta,',
      'statChanges: capped ? [] : statChangesOf(statsBefore, statsAfter, effect.bumps),',
      'const tierBefore = clamp(Math.floor(finite(subject.geneticTier)), 0, 3);',
      'tierAfter: Math.min(3, tierBefore + 1),',
      'healthAfter: clamp(finite(health) - effect.healthLoss, 1, 100),',
      'statChanges: statChangesOf(statsBefore, statsAfter, effect.bumps),',
      'const outcome = previewEugenicistOutcome(slave, protocolId);',
      'const outcome = previewChemistOutcome(slave, protocolId);',
      'if (!outcome) return null;',
      'stats: outcome.statsAfter,',
      'health: outcome.healthAfter,',
      'geneticTier: outcome.tierAfter,',
      'experimentalStrain: outcome.strain,',
      'stats: outcome.statsAfter,',
      'psychState: outcome.nextState,',
      'lastDraught: outcome.strain,',
      'chemistDoses: outcome.dosesAfter,',
      "psychState: (protocolId === 'oracle' ? 'lucid' : 'steady') as PsychState,",
      'outcome.nextState',
      'outcome.strain',
    ]) {
      assert.ok(engine.includes(token), `officePractices.ts must contain ${JSON.stringify(token)}`);
    }
    // The real branch no longer keeps a second copy of the protocol tables.
    assert.equal(engine.includes('const healthLoss = protocolId ==='), false, 'no duplicate health-loss table in spliceOrDose');
    assert.equal(engine.includes("const psychState: PsychState = protocolId === 'fury'"), false, 'no duplicate Chemist state table in spliceOrDose');
    assert.equal(engine.includes('stats: outcome.capped ? slave.stats : outcome.statsAfter,'), false, 'the capped Chemist dose writes the sanitized preview stats');

    // Engine behaviour matches the documented baseline copy, caps and null guards.
    const baseline: CharacterStats = { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 };
    const fury = previewChemistOutcome({ stats: baseline, health: 80, chemistDoses: 0 }, 'fury');
    assert.ok(fury, 'Fury previews at baseline');
    assert.equal(fury.strain, 'Fury Tincture');
    assert.equal(fury.nextState, 'feral');
    assert.equal(fury.dosesBefore, 0);
    assert.equal(fury.dosesAfter, 1);
    assert.equal(fury.capped, false);
    assert.equal(fury.healthBefore, 80);
    assert.equal(fury.healthAfter, 74);
    assert.equal(fury.healthDelta, -6);
    assert.deepEqual(fury.statChanges, [{ stat: 'might', from: 5, to: 7 }]);
    assert.equal(fury.statsAfter.might, 7);

    const serenity = previewChemistOutcome({ stats: baseline, health: 80, chemistDoses: 0 }, 'serenity');
    assert.ok(serenity);
    assert.equal(serenity.nextState, 'serene');
    assert.equal(serenity.healthAfter, 88);
    assert.deepEqual(serenity.statChanges, [{ stat: 'resilience', from: 5, to: 7 }]);

    const clarity = previewChemistOutcome({ stats: baseline, health: 80, chemistDoses: 0 }, 'clarity');
    assert.ok(clarity);
    assert.equal(clarity.nextState, 'lucid');
    assert.equal(clarity.healthDelta, 0);
    assert.equal(clarity.healthAfter, 80);
    assert.deepEqual(clarity.statChanges, [
      { stat: 'intellect', from: 5, to: 7 },
      { stat: 'agility', from: 5, to: 7 },
    ]);

    const cappedDose = previewChemistOutcome({ stats: baseline, health: 80, chemistDoses: 2 }, 'fury');
    assert.ok(cappedDose);
    assert.equal(cappedDose.capped, true);
    assert.equal(cappedDose.dosesBefore, 2);
    assert.equal(cappedDose.dosesAfter, 2);
    assert.equal(cappedDose.healthDelta, 0);
    assert.equal(cappedDose.healthAfter, 80);
    assert.deepEqual(cappedDose.statChanges, []);
    assert.deepEqual(cappedDose.statsAfter, cappedDose.statsBefore);
    const cappedOverHealth = previewChemistOutcome({ stats: baseline, health: 150, chemistDoses: 2 }, 'serenity');
    assert.ok(cappedOverHealth);
    assert.equal(cappedOverHealth.healthBefore, 150);
    assert.equal(cappedOverHealth.healthAfter, 100);
    const cappedAtTwelve = previewChemistOutcome(
      { stats: { ...baseline, might: 12 }, health: 80, chemistDoses: 0 },
      'fury'
    );
    assert.ok(cappedAtTwelve);
    assert.deepEqual(cappedAtTwelve.statChanges, [{ stat: 'might', from: 12, to: 12 }]);
    const floorHealth = previewChemistOutcome({ stats: baseline, health: 3, chemistDoses: 1 }, 'fury');
    assert.ok(floorHealth);
    assert.equal(floorHealth.healthAfter, 1);
    const corruptDose = previewChemistOutcome({ stats: baseline, health: 80, chemistDoses: 99 }, 'fury');
    assert.ok(corruptDose);
    assert.equal(corruptDose.dosesBefore, 2);
    assert.equal(corruptDose.capped, true);
    assert.equal(corruptDose.dosesAfter, 2);
    const rawFraction = previewChemistOutcome({ stats: baseline, health: 80, rawHealth: 80.7, chemistDoses: 0 }, 'fury');
    assert.ok(rawFraction);
    assert.equal(rawFraction.healthBefore, 80.7, 'rawHealth overrides the floored ledger health');
    assert.equal(rawFraction.healthAfter, 74.7, 'fractional health is previewed unrounded');
    const noRawFraction = previewChemistOutcome({ stats: baseline, health: 80.7, chemistDoses: 0 }, 'fury');
    assert.ok(noRawFraction);
    assert.equal(noRawFraction.healthBefore, 80.7, 'health alone still previews unrounded');
    const rawEug = previewEugenicistOutcome({ stats: baseline, health: 80, rawHealth: 80.5, geneticTier: 0 }, 'legion');
    assert.ok(rawEug);
    assert.equal(rawEug.healthBefore, 80.5);
    assert.equal(rawEug.healthAfter, 70.5);

    assert.equal(previewChemistOutcome(undefined, 'fury'), null);
    assert.equal(previewChemistOutcome({ stats: baseline, health: 80 }, 'legion'), null);
    assert.equal(previewChemistOutcome({ stats: baseline, health: Number.NaN }, 'fury'), null);
    assert.equal(previewChemistOutcome({ stats: baseline }, 'fury'), null, 'a war captive has no health metadata and no preview');

    const legion = previewEugenicistOutcome({ stats: baseline, health: 80, geneticTier: 0 }, 'legion');
    assert.ok(legion);
    assert.equal(legion.strain, 'Legion Strain');
    assert.equal(legion.nextState, 'steady');
    assert.equal(legion.tierBefore, 0);
    assert.equal(legion.tierAfter, 1);
    assert.equal(legion.healthBefore, 80);
    assert.equal(legion.healthAfter, 70);
    assert.deepEqual(legion.statChanges, [
      { stat: 'might', from: 5, to: 8 },
      { stat: 'resilience', from: 5, to: 8 },
    ]);

    const venator = previewEugenicistOutcome({ stats: baseline, health: 80, geneticTier: 0 }, 'venator');
    assert.ok(venator);
    assert.equal(venator.nextState, 'steady');
    assert.equal(venator.healthAfter, 72);
    assert.deepEqual(venator.statChanges, [
      { stat: 'agility', from: 5, to: 9 },
      { stat: 'might', from: 5, to: 7 },
    ]);

    const oracle = previewEugenicistOutcome({ stats: baseline, health: 80, geneticTier: 0 }, 'oracle');
    assert.ok(oracle);
    assert.equal(oracle.strain, 'Oracle Strain');
    assert.equal(oracle.nextState, 'lucid');
    assert.equal(oracle.healthAfter, 74);
    assert.deepEqual(oracle.statChanges, [
      { stat: 'intellect', from: 5, to: 9 },
      { stat: 'resilience', from: 5, to: 8 },
    ]);

    const topTier = previewEugenicistOutcome({ stats: baseline, health: 80, geneticTier: 99 }, 'legion');
    assert.ok(topTier);
    assert.equal(topTier.tierBefore, 3);
    assert.equal(topTier.tierAfter, 3);
    const fracTier = previewEugenicistOutcome({ stats: baseline, health: 80, geneticTier: 2.9 }, 'oracle');
    assert.ok(fracTier);
    assert.equal(fracTier.tierBefore, 2);
    assert.equal(fracTier.tierAfter, 3);
    const lowHealth = previewEugenicistOutcome({ stats: baseline, health: 5, geneticTier: 0 }, 'legion');
    assert.ok(lowHealth);
    assert.equal(lowHealth.healthAfter, 1);
    const fullHealth = previewEugenicistOutcome({ stats: baseline, health: 100, geneticTier: 0 }, 'oracle');
    assert.ok(fullHealth);
    assert.equal(fullHealth.healthAfter, 94);
    const clampedEug = previewEugenicistOutcome(
      { stats: { ...baseline, might: 12, resilience: 12 }, health: 80, geneticTier: 0 },
      'legion'
    );
    assert.ok(clampedEug);
    assert.deepEqual(clampedEug.statChanges, [
      { stat: 'might', from: 12, to: 12 },
      { stat: 'resilience', from: 12, to: 12 },
    ]);
    assert.equal(previewEugenicistOutcome(undefined, 'legion'), null);
    assert.equal(previewEugenicistOutcome({ stats: baseline, health: 80 }, 'fury'), null);
    assert.equal(previewEugenicistOutcome({ stats: baseline, health: Number.POSITIVE_INFINITY }, 'legion'), null);
    assert.equal(previewEugenicistOutcome({ stats: baseline }, 'legion'), null);

    // Panel: imports, helpers, exact copy, one block per own office and inside-body placement.
    const panel = source('src/components/OfficePracticesPanel.tsx');
    for (const token of [
      'previewChemistOutcome,',
      'previewEugenicistOutcome,',
      'type ChemistOutcomePreview,',
      'type EugenicistOutcomePreview,',
      'type PracticeStatChange,',
      'function statChangeCopy(changes: PracticeStatChange[]): string {',
      'function chemistOutcomeCopy(outcome: ChemistOutcomePreview): string {',
      'function eugenicistOutcomeCopy(outcome: EugenicistOutcomePreview): string {',
      "fury: 'Fury',",
      "serenity: 'Serenity',",
      "clarity: 'Clarity',",
      "legion: 'Legion',",
      "venator: 'Venator',",
      "oracle: 'Oracle',",
      "steady: 'Steady',",
      "feral: 'Feral',",
      "serene: 'Serene',",
      "devout: 'Devout',",
      "lucid: 'Lucid',",
      'stats fixed · only the condition shifts',
      'Chemist outcome preview · Dose {chemistOutcomes[0].dosesBefore}/2',
      "{chemistOutcomes[0].capped ? ' · capped' : ''}",
      'Eugenicist outcome preview',
      'tier ${outcome.tierBefore}/3→${outcome.tierAfter}/3',
      'health ${outcome.healthBefore}→${outcome.healthAfter}',
      'outcome.healthAfter !== outcome.healthBefore',
      'const chemistOutcomes =',
      'const eugenicistOutcomes =',
      "view.id === 'chemist' && showLedger",
      "view.id === 'eugenicist' && showLedger",
      '.map((protocol) => previewChemistOutcome(selectedSubject, protocol.id))',
      '.map((protocol) => previewEugenicistOutcome(selectedSubject, protocol.id))',
      'data-testid="office-chemist-outcome-preview"',
      'data-testid="office-eugenicist-outcome-preview"',
      "{view.id === 'chemist' && chemistOutcomes.length > 0 && (",
      "{view.id === 'eugenicist' && eugenicistOutcomes.length > 0 && (",
      '{chemistOutcomes.map((outcome) => (',
      '{eugenicistOutcomes.map((outcome) => (',
      'data-testid={`office-subject-ledger-${view.id}`}',
      'data-testid="office-psych-arena-preview"',
      'data-testid="office-executioner-preview"',
      'data-testid={`office-practice-${view.id}-${protocol.id}`}',
    ]) {
      assert.ok(panel.includes(token), `OfficePracticesPanel.tsx must contain ${JSON.stringify(token)}`);
    }
    assert.equal((panel.match(/office-chemist-outcome-preview/g) ?? []).length, 1, 'exactly one Chemist outcome preview block');
    assert.equal((panel.match(/office-eugenicist-outcome-preview/g) ?? []).length, 1, 'exactly one Eugenicist outcome preview block');
    assert.equal((panel.match(/outcome-preview/g) ?? []).length, 2, 'no other office gains an outcome preview');
    assert.equal((panel.match(/previewChemistOutcome\(/g) ?? []).length, 1, 'only the Chemist card calls the Chemist preview');
    assert.equal((panel.match(/previewEugenicistOutcome\(/g) ?? []).length, 1, 'only the Eugenicist card calls the Eugenicist preview');

    const bodyStart = panel.indexOf('id={`office-practice-body-${view.id}`}');
    const bodyEnd = panel.indexOf('</article>', bodyStart);
    const body = panel.slice(bodyStart, bodyEnd);
    assert.ok(body.slice(0, 120).includes('hidden={!open}'), 'the body still carries hidden={!open}');
    const ledgerInBody = body.indexOf('office-subject-ledger-${view.id}');
    const chemPreview = body.indexOf('office-chemist-outcome-preview');
    const eugPreview = body.indexOf('office-eugenicist-outcome-preview');
    const psychPreview = body.indexOf('office-psych-arena-preview');
    const executionerPreview = body.indexOf('office-executioner-preview');
    const protocolGrid = body.indexOf('office-practice-${view.id}-${protocol.id}');
    assert.ok(ledgerInBody > 0, 'the subject ledger is still inside the body');
    assert.ok(chemPreview > ledgerInBody, 'the Chemist preview follows the subject ledger');
    assert.ok(eugPreview > ledgerInBody, 'the Eugenicist preview follows the subject ledger');
    assert.ok(chemPreview < psychPreview && eugPreview < psychPreview, 'both previews precede the Psychiatrist preview');
    assert.ok(chemPreview < executionerPreview && eugPreview < executionerPreview, 'both previews precede the Executioner preview');
    assert.ok(chemPreview < protocolGrid && eugPreview < protocolGrid, 'both previews precede the protocol grid');
    assert.ok(chemPreview < eugPreview, 'the Chemist preview comes before the Eugenicist preview');
  },

  'wave-38-cross-links': () => {
    for (const rel of [
      'DOCUMENTATION.md',
      'docs/office-practica.md',
      'docs/gameplay-complete-guide.md',
      'docs/arena-breeding-gambling.md',
    ]) {
      assert.ok(source(rel).includes('Wave 38'), `${rel} mentions Wave 38`);
    }
    const office = source('docs/office-practica.md');
    assert.ok(office.includes('## XVII. Wave 38 — Before the Dose'), 'the Wave 38 owner section exists');
    assert.ok(office.includes('## XVIII. Archival Provenance & Cross-References'), 'provenance follows at XVIII');
    for (const link of ['docs/gameplay-complete-guide.md', 'DOCUMENTATION.md', 'docs/arena-breeding-gambling.md']) {
      assert.ok(office.includes(link), `the office owner guide links ${link}`);
    }
    assert.ok(office.includes('src/game/wave38OutcomePreview.test.ts'), 'the office guide cites the Wave 38 unit suite');
    const documentation = source('DOCUMENTATION.md');
    for (const token of [
      'Wave 38 — Before the Dose',
      'CHEMIST_EFFECTS',
      'EUGENICIST_EFFECTS',
      'previewChemistOutcome',
      'previewEugenicistOutcome',
      'office-chemist-outcome-preview',
      'office-eugenicist-outcome-preview',
      'stats fixed · only the condition shifts',
      '**Doctrinal Office Practica (Waves 16–38)**',
      'docs/office-practica.md',
      '§XVII',
    ]) {
      assert.ok(documentation.includes(token), `DOCUMENTATION.md restates ${JSON.stringify(token)}`);
    }
    const gameplay = source('docs/gameplay-complete-guide.md');
    for (const token of [
      'Before the Dose — Chemist & Eugenicist outcome previews (Wave 38)',
      'CHEMIST_EFFECTS',
      'EUGENICIST_EFFECTS',
      'previewChemistOutcome(subject, protocolId)',
      'previewEugenicistOutcome(subject, protocolId)',
      'office-chemist-outcome-preview',
      'office-eugenicist-outcome-preview',
      'Chemist outcome preview · Dose N/2',
      'Eugenicist outcome preview',
      'stats fixed · only the condition shifts',
      'Fury → Feral · might 5→7 · health 80→74',
      'Legion → might 5→8 · resilience 5→8 · health 80→70 · tier 0/3→1/3 · Steady',
      'hidden={!open}',
      'docs/office-practica.md',
      '§XVII',
    ]) {
      assert.ok(gameplay.includes(token), `the gameplay guide restates ${JSON.stringify(token)}`);
    }
    const arena = source('docs/arena-breeding-gambling.md');
    for (const token of [
      'Before the Dose — Chemist & Eugenicist outcome previews (Wave 38)',
      'previewChemistOutcome(subject, protocolId)',
      'previewEugenicistOutcome(subject, protocolId)',
      'office-chemist-outcome-preview',
      'office-eugenicist-outcome-preview',
      'stats fixed · only the condition shifts',
      'docs/office-practica.md',
      '§XVII',
    ]) {
      assert.ok(arena.includes(token), `the arena guide restates ${JSON.stringify(token)}`);
    }
    for (const id of ['office-practica-wave38-outcome-preview', 'wave-38-cross-links', 'arena-fallen-wall']) {
      assert.ok(DOC_PARITY_REGISTRY.some((entry) => entry.id === id), `the registry carries ${id}`);
    }
  },


  'constitutional-core-intercessio': () => {
    const gating = source('src/game/actionGating.ts');
    assert.match(gating, /INTERCESSIO_OPPOSITION_THRESHOLD = 55/, 'intercessio Opposition threshold is 55');
    assert.match(gating, /INTERCESSIO_OVERRIDE_DOMINANCE_COST = 6/, 'override costs 6 Dominance');
    assert.match(gating, /INTERCESSIO_OVERRIDE_TYRANNY = 4/, 'override adds 4 Tyranny');
    assert.match(gating, /export function intercessioVeto\(/, 'intercessioVeto predicate exists');
    assert.match(gating, /export function resolveIntercessio\(/, 'resolveIntercessio exists');
    assert.match(gating, /emergency_statute: 'imperator'/, 'emergency_statute is a gated action');
  },
  'constitutional-core-quorum': () => {
    const engine = source('src/game/strategyEngine.ts');
    const data = source('src/game/data.ts');
    assert.match(engine, /CONSTITUTIONAL_STATUTE_IDS: readonly string\[\] = \['law_lex_ultima'\]/);
    assert.match(engine, /export function isConstitutionalStatute\(/);
    assert.match(engine, /export function statuteRequiresBftQuorum\(/);
    assert.match(engine, /'emergency_law_ratify'/, 'ratification quorum topic is wired');
    assert.match(engine, /'emergency_law_repeal'/, 'repeal quorum topic is wired');
    assert.match(data, /id: 'law_lex_ultima',[\s\S]*?constitutional: true/, 'Lex Ultima is flagged constitutional');
  },
  'constitutional-core-provocatio': () => {
    const engine = source('src/game/strategyEngine.ts');
    assert.match(engine, /PROVOCATIO_APPEAL_COST = 60/, 'appeal stay costs 60 DA');
    assert.match(engine, /PROVOCATIO_REVOKE_COST = 120/, 'revocation costs 120 DA');
    assert.match(engine, /export function provocatio\(/);
    assert.match(engine, /export function lodgeProvocatio\(/);
    assert.match(engine, /export function resolveProvocatio\(/);
    assert.match(source('src/game/types.ts'), /'pending' \| 'appealed' \| 'exiled' \| 'executed' \| 'acquitted'/);
  },
  'arena-wave43-strains-humiliations': (doc) => {
    const gear = source('src/game/arenaGear.ts');
    assert.match(gear, /export const HUMILIATION_FAVOR_BY_MOOD/);
    assert.match(gear, /export const HUMILIATION_CROWD_ECHO_BY_MOOD/);
    assert.match(gear, /export function humiliationImperatorFavor/);
    assert.match(gear, /export function humiliationCrowdEcho/);
    assert.match(gear, /id: 'cap_and_bells'/);
    assert.match(gear, /id: 'wooden_rudis'/);
    assert.match(source('src/game/spectacleGrade.ts'), /humiliationLine: HUMILIATION_LINES\[mood\]/);
    assert.match(source('src/game/types.ts'), /humiliationLine\?: string/);
    const settle = source('src/game/strategyEngine.ts');
    assert.match(settle, /outcome\.spectacleGrade\?\.humiliationFavor \?\? humiliationImperatorFavor\(outcome\.gear, wickedness\)/);
    assert.match(settle, /outcome\.victory && !outcome\.spectacleGrade/);
    assert.match(source('src/components/CombatArena3D.tsx'), /data-testid="arena-humiliation-reaction"/);
    const lab = source('src/game/beastLabEngine.ts');
    assert.match(lab, /export const EXPERIMENTAL_STRAINS/);
    assert.match(lab, /export function runBeastExperiment/);
    assert.match(lab, /export function beastStrainOf/);
    assert.match(source('src/game/lifeSimEngine.ts'), /export function heirStatVariance/);
    const rig = source('src/components/scene3d/rigFactory.ts');
    assert.match(rig, /extra\.name = 'extra_eye'/);
    assert.match(rig, /tip\.name = 'mandible_tip'/);
    assert.match(source('src/components/BeastBreeding3D.tsx'), /lab_summoning_sigil/);
    assert.match(source('src/components/BeastZoo3D.tsx'), /zoo_strain_aura/);
    assert.match(source('src/game/wave43StrainsAndHumiliations.test.ts'), /Wave 43 experimental strains/);
    assert.match(doc, /Experimental Strains/);
  },
  'corridor-ledger': (doc) => {
    const ledger = source('src/game/corridorLedger.ts');
    const engine = source('src/game/strategyEngine.ts');
    const missions = source('src/game/imperialMissionEngine.ts');
    const save = source('src/game/saveSystem.ts');
    assert.match(ledger, /export const CORRIDOR_CLOSURE_CYCLES = 3/, 'closures last 3 cycles');
    assert.match(ledger, /export const CORRIDOR_CLOSURE_CHANCE = 0\.4/, '40% closure chance');
    assert.match(ledger, /export const NAVAL_GARRISON_MIN = 3/, 'naval threshold garrisonPower >= 3');
    assert.match(ledger, /export const CORRIDOR_THREAT_PER_CLOSURE = 6/, '+6 threat per closure');
    assert.match(ledger, /export const OVERLAND_YIELD_MULTIPLIER = 0\.65/, 'overland -35%');
    for (const id of ["'gibraltar'", "'bosphorus'", "'suez'", "'hormuz'", "'malacca'", "'panama'"]) {
      assert.ok(ledger.includes(`id: ${id}`), `corridor ${id} is defined`);
    }
    assert.match(ledger, /export function stepCorridors\(/, 'stepCorridors exists');
    assert.match(ledger, /export function normalizeCorridors\(/, 'normalizeCorridors exists');
    assert.match(engine, /const withCorridors = stepCorridors\(campaign\)/, 'cycle steps the ledger');
    assert.match(engine, /refreshTradeRoutes\(withCorridors\)/, 'routes refresh after the ledger step');
    assert.match(engine, /isRouteClosedByCorridor\(campaign, route\)/, 'blocked lanes consult the ledger');
    assert.match(engine, /corridorYieldMultiplier\(/, 'route yields apply the overland multiplier');
    assert.match(missions, /corridorThreatBonus\(campaign\)/, 'threat assessment reads closures');
    assert.match(save, /corridors: \(value\) => normalizeCorridors\(value\)/, 'save normalizer wired');
    assert.match(doc, /`stepCorridors` runs at the top of `advanceGlobalCycle`/);
  },
  'war-table-pair-standing': (doc) => {
    const ledger = source('src/game/courtLedger.ts');
    const view = source('src/components/WarTableView.tsx');
    assert.match(ledger, /export function courtLedgerFor\(campaign: CampaignState, nationId: string\): CourtLedger/);
    for (const band of ["'admiring'", "'warm'", "'neutral'", "'wary'", "'scornful'"]) {
      assert.ok(ledger.includes(band), `Court Ledger mood includes ${band}`);
    }
    assert.match(view, /import \{ courtLedgerFor \} from '\.\.\/game\/courtLedger';/);
    assert.match(view, /const courtLedger = courtLedgerFor\(campaign, selectedNation\?\.id \?\? selectedNationId\);/);
    assert.match(view, /data-testid="war-table-pair-standing"/);
    assert.match(view, /data-standing=\{courtLedger\.standing\}/);
    assert.match(view, /data-mood=\{courtLedger\.mood\}/);
    assert.match(view, /courtLedger\.moodLabel/);
    assert.match(view, /courtLedger\.casusBelli/);
    assert.match(view, /courtLedger\.atWarWith/);
    assert.match(view, /courtLedger\.lastConsequence/);
    assert.ok(!doc.includes('courtLedgerForNation'), 'arena guide no longer names the superseded selector');
    assert.ok(!view.includes('courtLedgerForNation'), 'War Table no longer uses the superseded selector');
    assert.match(doc, /\*\*The Court Ledger on the War Table\.\*\*/);
    assert.ok(doc.includes('`courtLedgerFor(campaign, nationId)` in `src/game/courtLedger.ts`'));
    assert.ok(doc.includes('**Admiring** ≥ `35` · **Warm** ≥ `10` · **Neutral** ≥ `−10` · **Wary** ≥ `−35` · **Scornful** below `−35`'));
  },
  'living-world-favor-called': (doc) => {
    const agency = source('src/game/livingWorld/characterAgency.ts');
    const model = source('src/game/livingWorld/model.ts');
    const step = source('src/game/livingWorld/step.ts');
    assert.match(agency, /function planFavorCalled\(/, 'planner exists');
    assert.match(agency, /planFavorCalled\(campaign, cycle, seq\) \?\?/, 'planner is in the character chain');
    assert.match(agency, /favors: -1/, 'honour spends one favour');
    assert.match(agency, /kind: 'release_prisoner'/, 'release command wired');
    assert.match(model, /'favor_called',/, 'kind registered');
    assert.match(model, /case 'favor_called':/, 'payload normalizer case');
    assert.match(step, /case 'favor_called':[\s\S]{0,200}affinity: -8, loyalty: -4/, 'lapse costs affinity/loyalty');
    assert.match(doc, /ten dispatch kinds/);
  },
};

for (const entry of DOC_PARITY_REGISTRY) {
  test(`doc parity: ${entry.id}`, () => {
    const doc = readFileSync(join(process.cwd(), entry.doc), 'utf8');
    for (const pattern of entry.patterns ?? []) {
      assert.match(doc, pattern, `${entry.id}: ${entry.doc} must match ${pattern}`);
    }
    for (const literal of entry.includes ?? []) {
      assert.ok(doc.includes(literal), `${entry.id}: ${entry.doc} must include ${JSON.stringify(literal)}`);
    }
    const check = ENGINE_CHECKS[entry.id];
    assert.ok(check, `registry entry ${entry.id} has an engine check`);
    check!(doc);
  });
}
