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
import { GENERAL_LIMIT, LLM_LIMIT, LLM_ROUTES } from './httpRateLimit';
import { DOCTRINAL_OFFICES } from './polityEngine';
import { WUNDERWAFFEN_CATALOG } from './psychwarEngine';
import { CREED_COST_DA, DEIFICATION_COST_DA, DIVUS_COST_DA } from './religionEngine';
import { slaveValue } from './slaveEconomyEngine';
import { PRAGMATIC_TITHE_RATE } from './titheEngine';
import { WORLD_LIMITS, WORLD_STAGE_RANK } from './livingWorld/model';
import { CHAMPION_BOOST, challengeStakeEffect } from './championCourt';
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
import { RIVAL_COUNT, rivalShowcaseLaurels } from './arenaRivals';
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
import { createCombatEncounter } from './combatEngine';
import { createInitialCampaign } from './strategyEngine';
import { spectacleBuyMob } from './spectacleInterventions';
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
  ArenaRecord,
  CampaignState,
  CombatState,
  CrowdDemand,
  CrowdDemandKind,
  Slave,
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
    assert.match(ui, /if \(directorFollowRef\.current && arenaShowLive\) \{/, 'follow only runs in a live show');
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
      /if \(arenaShowActiveRef\.current && insetEligibleRef\.current\) \{/,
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
