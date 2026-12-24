// @consolidated-by scripts/consolidate-tests.mjs
/**
 * World/core guide-domain parity checks and the shared value-free source-pin table
 * (Wave 92 split of `docParityRegistry.test.ts`, W2-PROGRAMMER-91-01).
 *
 * Beyond the remaining guide rows, this file is the single home of the 43 pure
 * `assert.match` / `assert.ok` engine checks: `PURE_PINS` is plain data for every
 * regex, literal and failure message, run by one loop. Three entries keep a tiny
 * `run` callback for slice/order assertions that cannot be expressed as a row.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { DOC_PARITY_REGISTRY } from './docParityRegistry';
import { createInitialCulturaeEntries } from './culturaeEngine';
import { CENSUS_AUDIT_SUSPICION, CENSUS_AUDIT_THRESHOLD, CENSUS_CLASS_THRESHOLDS, CENSUS_FINE_CAP, CENSUS_INTERVAL_CYCLES, CENSUS_OFFICE_MIN_CLASS } from './censusEngine';
import { DAMNATIO_COST_DA, DAMNATIO_EXPOSURE_DELAY, DAMNATIO_INFLUENCE_DELTA, DAMNATIO_STATE_CONTROL_SHIELD } from './damnatioEngine';
import { CENSUS_TRIBUTUM_RATE, censusTributum, IMPERIAL_TRIBUTE_PER_SUBJUGATION, IMPERIAL_UPKEEP_PER_OCCUPATION } from './financeEngine';
import { GENERAL_LIMIT, LLM_LIMIT, LLM_ROUTES, MAX_TRACKED_KEYS, RATE_LIMIT_IDLE_MS, canonicalRoutePath, createTokenBucket, isLlmRoute } from './httpRateLimit';
import { DOCTRINAL_OFFICES } from './polityEngine';
import { WUNDERWAFFEN_CATALOG, enslaveInmate } from './psychwarEngine';
import { stepUndertakerLife } from './undertakerLifeEngine';
import { CREED_COST_DA, DEIFICATION_COST_DA, DIVUS_COST_DA } from './religionEngine';
import { SLAVE_GRAIN_BATCH, SLAVE_GRAIN_CAP, SLAVE_GRAIN_PRICE, SLAVE_GRAIN_YIELD_PER_WORKER, SLAVE_RATION_POLICIES, buySlave, buySlaveGrain, disciplineSlave, setSlaveRationPolicy, slaveFoodCost, slaveFoodYield, slaveValue, stepSlaveEconomy } from './slaveEconomyEngine';
import { PRAGMATIC_TITHE_RATE } from './titheEngine';
import { WORLD_LIMITS, WORLD_STAGE_RANK } from './livingWorld/model';
import { ENVOY_LETTER_LAPSE_STANDING, planEnvoyLetter } from './arenaDiplomacy';
import { conductSlaveRaid, createInitialCampaign } from './strategyEngine';
import { normalizeCampaign } from './saveSystem';
import { experimentGenetics } from './eugenicsGeneticsEngine';
import { TORTURE_TECHNIQUES, interrogatePrisoner } from './tortureEngine';
import { stepOperatives } from './operativeEngine';
import { NATION_DISPATCH_LOGIC } from './livingWorld/nationAgency';
import { MARKUS_APPROVAL_DELTA, MARKUS_LEVY_DINARII, MARKUS_LEVY_SETTLED, MARKUS_LEVY_SUSPICION, MARKUS_LEVY_THRESHOLD, MARKUS_PURGE_DOMINANCE, MARKUS_PURGE_SETTLED, MARKUS_PURGE_SUSPICION, MARKUS_PURGE_THRESHOLD, MARKUS_RENT_PER_CYCLE } from './markusLedger';
import type { AsylumInmate, CampaignState, Prisoner, RemainsRecord, Slave } from './types';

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
  'peststurm-arena-fervor': () => {
    const weapon = WUNDERWAFFEN_CATALOG.find((w) => w.id === 'pest_sturm');
    assert.ok(weapon, 'Peststurm exists in the catalog');
    assert.equal(weapon!.arenaFervor, 6, 'Peststurm carries arenaFervor 6');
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
};

type PinValue = RegExp | string | { not: RegExp | string };
type PinRow = [key: string, pin: PinValue, message?: string];
type PureCheck = PinRow[] | { pins: PinRow[]; run: () => void };

const PURE_PINS: Record<string, PureCheck> = {
  'office-operations-definition': [
    ['src/game/polityEngine.ts', /siegesWon/], ['src/game/polityEngine.ts', /regulatorsAssassinated/], ['src/game/polityEngine.ts', /schemesExecuted/],
  ],
  'combat-cover-flanking': [
    ['src/game/combatEngine.ts', /raw \*= 0\.7/, 'cover multiplier'], ['src/game/combatEngine.ts', /raw \*= 1\.35/, 'flanking multiplier'],
    ['src/game/combatEngine.ts', /terrain === 'ruins'/, 'cover terrain rule'],
  ],
  'arena-skill-point-cadence': [
    ['src/game/strategyEngine.ts', /gladiatorWins % 2 === 0/],
  ],
  'arena-laurel-shower': [
    ['src/components/scene3d/arenaEnvironment.ts', /LAUREL_SHOWER_DURATION = 7/], ['src/components/scene3d/arenaEnvironment.ts', /LAUREL_PETAL_COUNT = 140/],
    ['src/components/scene3d/arenaEnvironment.ts', /LAUREL_PETAL_COUNT_LOW_FIDELITY = 48/], ['src/components/scene3d/arenaEnvironment.ts', /triggerLaurelShower\?\(\): void/],
    ['src/components/CombatArena3D.tsx', /triggerLaurelShower\?\.\(\)/],
  ],
  'beast-interrogation-debt': [
    ['src/game/tortureEngine.ts', /beastInterrogation[\s\S]*?depositAtrocityDebt\(/, 'the beast path deposits Atrocity Debt'],
  ],
  'swarm-agenda-alias-and-cap': [
    ['server.ts', /directive = ''/], ['server.ts', /\.slice\(0, 5\)/],
  ],
  'cloned-beast-resale-cap': [
    ['src/game/beastLabEngine.ts', /CLONED_BEAST_RESALE_CAP = 200/, 'clone resale cap is 200 DA'], ['src/game/beastLabEngine.ts', /cloneOf/, 'clones are marked by provenance'],
  ],
  'arena-iteration-4-fallen-and-training': [
    ['src/game/strategyEngine.ts', /for \(const report of outcome\.arenaFighters \?\? \[\]\) \{[\s\S]{0,160}report\.survived === false[\s\S]{0,140}removeFallenHouseFighter\(withFallenRemoved, report\.fighterKey\)/, 'RF-1: every survived === false report leaves the roster before wounds are applied'],
    ['src/game/strategyEngine.ts', /export function removeFallenHouseFighter\([\s\S]{0,120}cause = 'slain on the sand'/, 'RF-1: the exported helper defaults to the pinned cause'],
    ['src/game/strategyEngine.ts', /return recordRemains\(without, \{ name: pet\.name \|\| id, kind: 'other', cause \}\);/],
    ['src/game/raceEngine.ts', /removeRacerEntity\(settledRoster, hazardDead, 'killed by a hazard at the Ludi Cursus'\)/, 'RF-3: each hazard death is removed with the pinned cause'],
    ['src/game/raceEngine.ts', /e\.alive === false && !existingEulogies\.some/, 'the sweep predicate is the documented one'],
    ['src/game/arenaTraining.ts', /export function normalizeArenaTraining\(value: unknown, campaign\?: CampaignState\)/], ['src/game/arenaTraining.ts', /export const ARENA_TRAINING_LIMIT = 64;/],
    ['src/game/saveSystem.ts', /arenaTraining: \(value, raw\) => normalizeArenaTraining\(value, raw\)/], ['doc', /\*\*Fallen means off the roster \(Iteration 4\)\.\*\*/],
    ['doc', { not: /hazard maulings and overdose collapses remove a racer from that race only/i }, 'the stale "that race only" hazard-death claim is gone'],
  ],
  'ludus-magni-laurels': [
    ['src/game/arenaSeason.ts', /if \(victory\) laurelsDelta \+= 3/, 'a win pays 3 laurels'], ['src/game/arenaSeason.ts', /if \(goodOrBetter\) laurelsDelta \+= 1/, 'a good grade pays +1'],
    ['src/game/arenaSeason.ts', /if \(crowdDemandMet\) laurelsDelta \+= 1/, 'a met demand pays +1'],
    ['src/game/arenaSeason.ts', /if \(!victory && magnificentOrBetter\) laurelsDelta \+= 1/, 'a Magnificent-or-better defeat pays +1'],
    ['src/game/arenaSeason.ts', /if \(patronSettled && patronMet\) laurelsDelta \+= 1/, 'a met patron pays +1'],
    ['src/game/arenaSeason.ts', /gradeId === 'good' \|\| gradeId === 'magnificent' \|\| gradeId === 'legendary'/, 'good-or-better is graded good/magnificent/legendary'],
    ['src/game/arenaSeason.ts', /gradeId === 'magnificent' \|\| gradeId === 'legendary' \|\| spectacle >= 80/, 'Magnificent-or-better is graded or spectacle 80+'],
    ['src/game/arenaSeason.ts', /: spectacle >= 60/, 'a legacy outcome without a grade falls back to spectacle 60+'], ['@contract', 'laurels `3` for a win plus `+1` for a Good-or-better grade'],
    ['@contract', 'a met crowd demand, a met patron or a Magnificent-or-better defeat'],
  ],
  'ludus-magni-board-hooks': [
    ['src/components/ArenaSeasonBoard.tsx', 'Ludus Magni — The Patron Season', 'the ArenaSeasonBoard implements "Ludus Magni — The Patron Season"'],
    ['src/components/ArenaSeasonBoard.tsx', 'arena-season-board', 'the ArenaSeasonBoard implements "arena-season-board"'],
    ['src/components/ArenaSeasonBoard.tsx', 'arena-open-season', 'the ArenaSeasonBoard implements "arena-open-season"'],
    ['src/components/ArenaSeasonBoard.tsx', 'arena-patron-stage', 'the ArenaSeasonBoard implements "arena-patron-stage"'],
    ['src/components/ArenaSeasonBoard.tsx', 'arena-finale-btn', 'the ArenaSeasonBoard implements "arena-finale-btn"'],
    ['src/components/ArenaSeasonBoard.tsx', 'arena-season-honours', 'the ArenaSeasonBoard implements "arena-season-honours"'],
    ['src/components/ArenaSeasonBoard.tsx', 'Proclaim the Ludus Magni', 'the ArenaSeasonBoard implements "Proclaim the Ludus Magni"'],
    ['src/components/ArenaSeasonBoard.tsx', 'Stage the patron\'s card', 'the ArenaSeasonBoard implements "Stage the patron\'s card"'],
    ['src/components/PolityView.tsx', /<ArenaSeasonBoard[\s\S]{0,200}onOpenArenaSeason/, 'the board is mounted in the Arena tab of PolityView'], ['@contract', 'board path/labels'],
  ],
  'ludus-magni-save-safety': [
    ['src/game/saveSystem.ts', /import \{ normalizeArenaSeason \} from '\.\/arenaSeason'/, 'saveSystem imports the season normalizer'],
    ['src/game/saveSystem.ts', /arenaSeason: \(value\) => normalizeArenaSeason\(value\)/, 'the save normalizer delegates to normalizeArenaSeason'],
    ['src/game/types.ts', /arenaSeason\?: ArenaSeasonState/, 'the persisted arenaSeason field is optional'],
  ],
  'arena-real-time-strike-timing': [
    ['src/game/arenaShow.ts', /now \+ contactMsForShowStyle\(style, isBeastUnit\(unit\) \? 'quadruped' : 'humanoid'\)/, 'contact-key wind-ups'], ['src/game/arenaShow.ts', /specialEvery: isCaster \? 3 : 4/, 'power-strike cadence'],
    ['src/game/arenaShow.ts', /\(special \? 1\.5 : 1\) \*/, 'power-strike damage multiplier'], ['src/game/arenaShow.ts', /\(special \? 1\.35 : 1\)/, 'power-strike cooldown multiplier'],
    ['src/game/arenaShow.ts', /stunnedMs = Math\.max\([^\n]*1200\)/, 'Superconduct stuns 1200 ms'], ['src/game/arenaShow.ts', /const OVERLOAD_SPLASH_DAMAGE = 8/, 'Overload splashes 8 damage'],
    ['src/game/arenaShow.ts', /const OVERLOAD_SPLASH_RADIUS = 0\.9/, 'Overload splash radius 0.9'],
  ],
  'arena-fight-plan-ui': [
    ['src/components/CombatArena3D.tsx', /data-testid="arena-fight-plan"/, 'the panel test id'],
    ['src/components/CombatArena3D.tsx', /data-plan=\{arenaShowPlan\}/, 'the panel exposes the current plan'],
    ['src/components/CombatArena3D.tsx', /data-testid=\{`arena-plan-\$\{plan\.id\}`\}/, 'the four plan buttons'],
    ['src/components/CombatArena3D.tsx', /data-plan-id=\{plan\.id\}/, 'each button names its plan id'], ['src/components/CombatArena3D.tsx', /aria-pressed=\{active\}/, 'the active plan is pressed'],
    ['src/components/CombatArena3D.tsx', /disabled=\{fightPlanSealed\}/, 'the first fall disables the buttons'],
    ['src/components/CombatArena3D.tsx', /'The first fall has sealed the plan\.'/, 'the sealed title reason'],
    ['src/components/CombatArena3D.tsx', /onSetArenaShowPlan\?\.\(plan\.id\);/, 'the button calls the App handler'],
    ['src/components/CombatArena3D.tsx', /arenaShow && \(!arenaShowLive \|\| arenaShow\.liveMarket\.round > 0\)/, 'the sealed flag keys on the live phase and the first fall'],
    ['src/App.tsx', /res = setArenaShowPlan\(currentCombat, plan\);/, 'App calls the pure engine setter'],
    ['src/App.tsx', /arenaAudio\.playArenaCue\('buff_chime'\);/, 'a real plan change plays the buff chime'], ['src/App.tsx', /setCombat\(res\.combat\)/, 'a real plan change commits the new combat'],
  ],
  'arena-director-camera': [
    ['src/components/CombatArena3D.tsx', /const directorFollowRef = useRef<boolean>\(\s*Boolean\(combat\.arenaShow\) && arenaPrefs\.preset === 'action',?\s*\)/, 'the director ref initializes true for an arena show on Action'],
    ['src/components/CombatArena3D.tsx', /directorFollowRef\.current = preset === 'action';/, 'selecting Action re-enables follow'],
    ['src/components/CombatArena3D.tsx', /const onControlStart = \(\) => \{[\s\S]*?directorFollowRef\.current = false;/, 'a drag disables follow'],
    ['src/components/CombatArena3D.tsx', /if \(\s*directorFollowRef\.current &&\s*arenaShowLive &&\s*performance\.now\(\) >= finisherCamRef\.current\s*\) \{/, 'follow only runs in a live show, and yields while the finisher camera holds the shot'],
    ['src/components/CombatArena3D.tsx', /ctx\.desiredTarget\.set\(goalX, 1\.0, goalZ\);/, 'the camera aims at chest height'],
    ['src/components/CombatArena3D.tsx', /const followDistance = 8\.3 \+ goalSpread \* 0\.5;/, 'the side-on distance grows mildly with spread'],
    ['src/components/CombatArena3D.tsx', /const followHeight = 4\.2 \+ goalSpread \* 0\.24;/, 'the camera height grows mildly with spread'],
    ['src/components/CombatArena3D.tsx', /const followDistance = 8\.3 \+ goalSpread \* 0\.5; \/\/ ~8\.3–11\.6 world units/, 'the documented 8-12 world units'],
    ['src/components/CombatArena3D.tsx', /const followHeight = 4\.2 \+ goalSpread \* 0\.24; \/\/ ~4\.2–5\.8 world units/, 'the documented 4-6 world units'],
    ['src/components/CombatArena3D.tsx', /ctx\.desiredCamPos\.set\(goalX, followHeight, goalZ \+ planar\);/, 'the camera sits side-on from the centroid'],
    ['src/components/CombatArena3D.tsx', /arenaPrefs\.preset === 'close' \|\| arenaPrefs\.preset === 'tactical'\s*\?\s*'action'\s*:\s*arenaPrefs\.preset/, 'saved Tactical/Close reopen an arena show on Action; saved Imperator/Crowd/Overhead/Cinematic still win'],
  ],
  'arena-blood-pool': [
    ['src/components/scene3d/combatVfx3d.ts', /const BLOOD_POOL_MAX_COUNT = 16;/, 'the persistent blood-pool cap is 16'],
    ['src/components/scene3d/combatVfx3d.ts', /while \(this\.bloodPools\.length >= BLOOD_POOL_MAX_COUNT\) \{\s*const oldest = this\.bloodPools\.shift\(\);/, 'a seventeenth pool recycles the oldest'],
    ['src/components/scene3d/combatVfx3d.ts', /spawnBloodPool\(opts: BloodPoolOptions\): void/, 'the documented spawnBloodPool API'],
    ['src/components/scene3d/combatVfx3d.ts', /export interface BloodPoolOptions \{[\s\S]*?position: Vec3Input;[\s\S]*?scale\?: number;/, 'the documented blood-pool options'],
    ['src/components/scene3d/combatVfx3d.ts', /while \(this\.bloodPools\.length > 0\) \{\s*const pool = this\.bloodPools\.pop\(\);\s*if \(pool\) this\.disposeBloodPool\(pool\);/, 'dispose() disposes every persistent pool'],
    ['src/components/CombatArena3D.tsx', /bloodOnSand &&\s*Boolean\(ev\.strikeId\) &&\s*!ev\.isSplash &&\s*\(ev\.isAoE \|\| \(ev\.damage \?\? 0\) >= 14\)/, 'only real heavy strikes stain the sand; hazard ticks and splash do not churn the pool ring'],
    ['src/components/CombatArena3D.tsx', /const fallScale = Math\.max\(\s*0\.8,\s*Math\.min\(\s*1\.25,/, 'a defeat pool is scaled 0.8-1.25'],
    ['src/components/CombatArena3D.tsx', /vfx\.spawnBloodPool\(\{/, 'the UI calls the persistent blood-pool API'],
  ],
  'arena-crowd-atmosphere': [
    ['src/components/scene3d/arenaEnvironment.ts', /export const CROWD_FLASH_COUNT = 24;/, '24 full-fidelity crowd flashes'],
    ['src/components/scene3d/arenaEnvironment.ts', /export const CROWD_FLASH_COUNT_LOW_FIDELITY = 12;/, '12 low-fidelity crowd flashes'],
    ['src/components/scene3d/arenaEnvironment.ts', /export const SAND_MOTE_COUNT = 64;/, '64 full-fidelity atmosphere motes'],
    ['src/components/scene3d/arenaEnvironment.ts', /export const SAND_MOTE_COUNT_LOW_FIDELITY = 32;/, '32 low-fidelity atmosphere motes'],
    ['src/components/scene3d/arenaEnvironment.ts', /const flashCount = lowFidelity\s*\?\s*CROWD_FLASH_COUNT_LOW_FIDELITY\s*:\s*CROWD_FLASH_COUNT;/, 'the flash budget respects lowFidelity'],
    ['src/components/scene3d/arenaEnvironment.ts', /const sandMoteCount = lowFidelity\s*\?\s*SAND_MOTE_COUNT_LOW_FIDELITY\s*:\s*SAND_MOTE_COUNT;/, 'the motes budget respects lowFidelity'],
    ['src/components/scene3d/arenaEnvironment.ts', /export function crowdFlashIntensity\(/, 'the pure flash envelope helper is exported'],
    ['src/components/scene3d/arenaEnvironment.ts', /export function sandMoteMotionScale\(reducedMotion: boolean\): number \{\s*return reducedMotion \? 0\.3 : 1;/, 'reduced motion slows the motes to 0.3x'],
    ['src/components/scene3d/arenaEnvironment.ts', /const flashRate =\s*\(1\.05 \+ crowdFervor \* 1\.55\) \* \(reducedMotion \? 0\.6 : 1\);/, 'crowd fervor raises flash frequency; reduced motion slows it'],
  ],
  'arena-imperial-inset': {
    pins: [
      ['src/components/CombatArena3D.tsx', /insetCamera: THREE\.PerspectiveCamera;/, 'the scene context owns a second inset camera'],
      ['src/components/CombatArena3D.tsx', /new THREE\.PerspectiveCamera\(\s*CAMERA_FRAMINGS\.imperator\.fov,\s*ARENA_CAMERA_ANCHORS\.inset\.width \/ ARENA_CAMERA_ANCHORS\.inset\.height,/, 'the inset camera aspect is the 284/152 anchor'],
      ['src/components/CombatArena3D.tsx', /insetCamera\.name = 'imperial_inset_camera';/, 'the inset camera is named'],
      ['src/components/CombatArena3D.tsx', /insetCamera\.position\.set\(\.\.\.CAMERA_FRAMINGS\.imperator\.position\);/, 'the inset camera shares the Imperator transform'],
      ['src/components/CombatArena3D.tsx', /if \(arenaShowActiveRef\.current && insetEligibleRef\.current(?: && !arenaTheatreCleanRef\.current)?\) \{/, 'the inset renders only while an arenaShow exists and the shared eligibility gate is open'],
      ['src/components/CombatArena3D.tsx', /if \(w >= 600 && h >= 240\) \{/, 'the inset renders only at container width ≥600 and height ≥240'],
      ['src/components/CombatArena3D.tsx', /const insetW = ARENA_CAMERA_ANCHORS\.inset\.width;\s*const insetH = ARENA_CAMERA_ANCHORS\.inset\.height;\s*const margin = ARENA_CAMERA_ANCHORS\.inset\.margin;/, 'the inset rect comes from the shared anchor (284×152, 12 px margin)'],
      ['src/components/CombatArena3D.tsx', /const x = Math\.max\(0, w - insetW - margin\);/, 'the inset hugs the right edge and clamps'],
      ['src/components/CombatArena3D.tsx', /const y = Math\.max\(0, Math\.min\(h - insetH, margin\)\);/, 'the inset sits at the bottom with a clamped margin'],
      ['src/components/CombatArena3D.tsx', /renderer\.setScissorTest\(true\);/, 'the inset enables the scissor test'],
      ['src/components/CombatArena3D.tsx', /renderer\.setViewport\(x, y, insetW, insetH\);/, 'the inset viewport is set'],
      ['src/components/CombatArena3D.tsx', /renderer\.setScissor\(x, y, insetW, insetH\);/, 'the inset scissor is set'],
      ['src/components/CombatArena3D.tsx', /renderer\.clearDepth\(\);/, 'the inset clears depth before rendering'],
      ['src/components/CombatArena3D.tsx', /renderer\.render\(scene, insetCamera\);/, 'the inset camera renders the same scene'],
      ['src/components/CombatArena3D.tsx', /renderer\.setScissorTest\(false\);/, 'the scissor test is restored'],
      ['src/components/CombatArena3D.tsx', /renderer\.getSize\(renderSizeScratch\);\s*renderer\.setViewport\(0, 0, renderSizeScratch\.x, renderSizeScratch\.y\);/, 'the main canvas viewport is restored after the inset'],
      ['src/components/CombatArena3D.tsx', /insetCamera\.removeFromParent\(\);/, 'cleanup removes only the inset camera'],
      ['src/components/CombatArena3D.tsx', /data-testid="imperial-inset"/, 'the inset overlay test id'], ['src/components/CombatArena3D.tsx', /data-inset="imperial-box"/, 'the inset data hook'],
      ['src/components/CombatArena3D.tsx', /className="absolute right-3 bottom-3 w-\[284px\] h-\[152px\] pointer-events-none z-20/, 'the overlay matches the inset rect and stacking'],
      ['src/components/CombatArena3D.tsx', /IMPERIAL BOX · LIVE/, 'the inset top label'],
      ['src/components/CombatArena3D.tsx', /\{spectacleImperatorLine\}/, 'the inset shows the current Imperator line'],
      ['src/components/CombatArena3D.tsx', /\{arenaShow && insetEligible && \(/, 'the overlay mounts only for an arena show at the eligible size'],
      ['src/components/CombatArena3D.tsx', /window\.innerWidth >= 768 &&\s*container\.clientWidth >= 600 &&\s*container\.clientHeight >= 240/, 'the overlay mirrors the ≥768 viewport and ≥600×240 container threshold while clearing the narrow barker box'],
      ['src/components/CombatArena3D.tsx', 'insetEligibleRef.current = false;', 'the eligibility ref resets when the show ends'],
      ['src/components/CombatArena3D.tsx', 'if (!isSoftwareGl) renderer.shadowMap.needsUpdate = true;', 'the shadow map updates once in the main pass'],
      ['src/components/CombatArena3D.tsx', 'controls.maxPolarAngle = Math.PI * 0.49;', 'the Imperator anchor is reachable under the polar clamp'],
    ],
    run: () => {
    const ui = source('src/components/CombatArena3D.tsx');
    const renderFrame = ui.indexOf('const renderFrame = () => {');
    assert.ok(renderFrame >= 0, 'renderFrame exists');
    const mainRender = ui.indexOf('renderer.render(scene, camera);', renderFrame);
    const insetRender = ui.indexOf('renderer.render(scene, insetCamera);', renderFrame);
    assert.ok(mainRender > renderFrame && insetRender > mainRender, 'the inset renders after the main frame');
    },
  },
  'arena-mob-momentum-ui': [
    ['src/components/CombatArena3D.tsx', /data-testid="arena-momentum"/, 'the momentum strip test id'],
    ['src/components/CombatArena3D.tsx', /data-momentum=\{momentumView\.momentum\}/, 'the momentum data attribute'],
    ['src/components/CombatArena3D.tsx', /data-surge=\{momentumView\.surgeActive\}/, 'the surge data attribute'],
    ['src/components/CombatArena3D.tsx', /data-surge-count=\{momentumView\.surgeCount\}/, 'the surge count data attribute'],
    ['src/components/CombatArena3D.tsx', /data-finished=\{Boolean\(arenaShow\.finished\)\}/, 'the finished data attribute'],
    ['src/components/CombatArena3D.tsx', /THE MOB'S MOMENTUM/, 'the strip label'],
    ['src/components/CombatArena3D.tsx', /Enemy falls \+[\s\S]{0,140}?house combos \+[\s\S]{0,140}?house falls cost/, 'the calm copy uses the momentum constants'],
    ['src/components/CombatArena3D.tsx', /CROWD SURGE ACTIVE — \{Math\.ceil\(momentumView\.surgeRemainingMs \/ 1000\)\}s/, 'the active countdown copy'],
    ['src/components/CombatArena3D.tsx', /House \+[\s\S]{0,160}?% damage ·[\s\S]{0,160}?% attack speed ·[\s\S]{0,160}?% move/, 'the active effect readout uses the surge multipliers'],
    ['src/components/CombatArena3D.tsx', /The sand has settled/, 'the finished copy'], ['src/components/CombatArena3D.tsx', /data-testid="arena-crowd-surge"/, 'the stage surge pill test id'],
    ['src/components/CombatArena3D.tsx', /momentumView\?\.surgeActive && !stageHudHidden/, 'the surge pill hides in clean shots'],
    ['src/components/CombatArena3D.tsx', /arenaAudio\.playArenaCrowd\('cheer'\)/, 'a new surge cheers'],
    ['src/components/CombatArena3D.tsx', /arenaAudio\.playArenaCue\('war_horn'\)/, 'a new surge sounds the war horn'],
    ['src/components/CombatArena3D.tsx', /const surgeCountSeenRef = useRef<number>\(surgeCount\);/, 'the last seen surge count ref is initialized from the engine'],
    ['src/components/CombatArena3D.tsx', /const surgeLoadSeenRef = useRef<number>\(loadEpoch\);/, 'an App load epoch rebases the surge baseline'],
    ['src/components/CombatArena3D.tsx', /const loaded = surgeLoadSeenRef\.current !== loadEpoch;/, 'a loaded save is detected before the beat'],
    ['src/components/CombatArena3D.tsx', /const prev = surgeCountSeenRef\.current;\s*surgeCountSeenRef\.current = surgeCount;\s*if \(loaded\) return;\s*if \(surgeCount <= prev \|\| !arenaShowLive\) return;/, 'the surge beat fires only on a greater count while live'],
    ['src/components/CombatArena3D.tsx', /if \(surgeCount <= prev \|\| !arenaShowLive\) return;[\s\S]{0,500}?triggerImperatorReaction\?\.\('awe'\);/, 'a new surge triggers Imperator awe once'],
  ],
  'arena-callings-boon-wiring': {
    pins: [
      ['src/App.tsx', 'if (id === \'breeder\') launched = launchSpectatorBout(\'monstrum_match\', id, offer.spectacle.assetId);'],
      ['src/App.tsx', 'else if (id === \'psychiatrist\') launched = launchSpectatorBout(\'ludi_asyli\', id, offer.spectacle.assetId);'],
      ['src/App.tsx', 'else if (id === \'executioner\') launched = launchSpectatorBout(\'poultry_spectacle\', id, offer.spectacle.assetId);'],
      ['src/App.tsx', 'else if (id === \'eugenicist\') launched = launchSpectatorBout(\'monstrum_match\', id, offer.spectacle.assetId);'],
      ['src/App.tsx', 'else if (id === \'chemist\') launched = launchSpectatorBout(\'captivi_arena\', id, offer.spectacle.assetId);'],
      ['src/App.tsx', 'else if (id === \'libitinarius\') launched = launchSpectatorBout(\'ludi_asyli\', id, offer.spectacle.assetId);'],
      ['src/App.tsx', 'else if (id === \'beastmaster\') launched = launchOwnFighterBout(\'beast_venatio\', undefined, id);'],
      ['src/App.tsx', 'launched = launchOwnFighterBout(\'slave_ludus\', offer.spectacle.assetId, id);'],
      ['src/components/ArenaCallingsPanel.tsx', 'const { definition, progress, trade, spectacle, boon } = offer;'],
      ['src/components/ArenaCallingsPanel.tsx', 'data-testid={`arena-calling-boon-${offer.id}`}', 'ArenaCallingsPanel must render the boon hook data-testid={`arena-calling-boon-${offer.id}`}'],
      ['src/components/ArenaCallingsPanel.tsx', 'data-boon-tier={boon.tier}', 'ArenaCallingsPanel must render the boon hook data-boon-tier={boon.tier}'],
      ['src/components/ArenaCallingsPanel.tsx', '<strong>{boon.label}</strong> — {boon.detail}', 'ArenaCallingsPanel must render the boon hook <strong>{boon.label}</strong> — {boon.detail}'],
      ['src/components/ArenaCallingsPanel.tsx', '${boon.label}: ${boon.detail}', 'ArenaCallingsPanel must render the boon hook ${boon.label}: ${boon.detail}'],
      ['src/components/ArenaCallingsPanel.tsx', { not: '{boon.tier > 0 &&' }, 'the boon line is not gated by tier'],
      ['src/components/ArenaCallingsPanel.tsx', { not: '{spectacleAvailable &&' }, 'the boon line is not gated by availability'],
      ['src/components/ArenaCallingsPanel.tsx', 'Purse ${spectaclePurse} DA. Lethal card.', 'the existing purse/lethal title stays'],
    ],
    run: () => {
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
    const boonAt = panel.indexOf('arena-calling-boon-');
    const titleAt = panel.indexOf('${boon.label}: ${boon.detail}');
    assert.ok(boonAt >= 0 && titleAt > boonAt, 'the button title includes the boon after the line');
    },
  },
  'office-practica-cross-links': [
    ['DOCUMENTATION.md', 'Wave 16', 'DOCUMENTATION.md mentions Wave 16'], ['DOCUMENTATION.md', 'docs/office-practica.md', 'DOCUMENTATION.md links the owner guide'],
    ['docs/arena-callings.md', 'Wave 16', 'docs/arena-callings.md mentions Wave 16'], ['docs/arena-callings.md', 'docs/office-practica.md', 'docs/arena-callings.md links the owner guide'],
    ['docs/arena-breeding-gambling.md', 'Wave 16', 'docs/arena-breeding-gambling.md mentions Wave 16'],
    ['docs/arena-breeding-gambling.md', 'docs/office-practica.md', 'docs/arena-breeding-gambling.md links the owner guide'],
    ['docs/gameplay-complete-guide.md', 'Wave 16', 'docs/gameplay-complete-guide.md mentions Wave 16'],
    ['docs/gameplay-complete-guide.md', 'docs/office-practica.md', 'docs/gameplay-complete-guide.md links the owner guide'],
    ['docs/eugenics-doctrine.md', 'Wave 16', 'docs/eugenics-doctrine.md mentions Wave 16'], ['docs/eugenics-doctrine.md', 'docs/office-practica.md', 'docs/eugenics-doctrine.md links the owner guide'],
    ['docs/family-relationships.md', 'Wave 16', 'docs/family-relationships.md mentions Wave 16'],
    ['docs/family-relationships.md', 'docs/office-practica.md', 'docs/family-relationships.md links the owner guide'],
    ['docs/office-practica.md', 'docs/arena-callings.md', 'the owner guide links docs/arena-callings.md'],
    ['docs/office-practica.md', 'docs/arena-breeding-gambling.md', 'the owner guide links docs/arena-breeding-gambling.md'],
    ['docs/office-practica.md', 'docs/gameplay-complete-guide.md', 'the owner guide links docs/gameplay-complete-guide.md'],
    ['docs/office-practica.md', 'docs/eugenics-doctrine.md', 'the owner guide links docs/eugenics-doctrine.md'],
    ['docs/office-practica.md', 'docs/family-relationships.md', 'the owner guide links docs/family-relationships.md'], ['docs/arena-callings.md', 'officePractices.lastCycle[officeId] === cycle'],
    ['docs/arena-breeding-gambling.md', 'applySubjectPsychologyToEncounter'], ['docs/eugenics-doctrine.md', 'experimentalStrain'], ['docs/family-relationships.md', 'AsylumInmate.psychState'],
  ],
  'world3d-office-dossier-wiring': {
    pins: [
      ['src/components/ImperiumWorld3DView.tsx', 'onOpenOfficePractica?: () => void;'], ['src/components/ImperiumWorld3DView.tsx', 'if (act.kind === \'office_practice\') {'],
      ['src/components/ImperiumWorld3DView.tsx', 'if (onOpenOfficePractica) onOpenOfficePractica();'], ['src/components/ImperiumWorld3DView.tsx', 'else onNavigateTheater(\'polity\');'],
      ['src/App.tsx', /<ImperiumWorld3DView[\s\S]{0,900}onOpenOfficePractica=\{\(\) => \{/], ['src/game/world3dOfficesUi.test.ts', 'entity_office_', 'world3dOfficesUi.test.ts covers entity_office_'],
      ['src/game/world3dOfficesUi.test.ts', 'world3d-office-chip-', 'world3dOfficesUi.test.ts covers world3d-office-chip-'],
      ['src/game/world3dOfficesUi.test.ts', 'onOpenOfficePractica', 'world3dOfficesUi.test.ts covers onOpenOfficePractica'],
    ],
    run: () => {
    const app = source('src/App.tsx');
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
    },
  },
  'wave-17-cross-links': [
    ['DOCUMENTATION.md', 'Wave 17', 'DOCUMENTATION.md mentions Wave 17'], ['DOCUMENTATION.md', 'docs/office-practica.md', 'DOCUMENTATION.md links the owner guide'],
    ['docs/arena-breeding-gambling.md', 'Wave 17', 'docs/arena-breeding-gambling.md mentions Wave 17'],
    ['docs/arena-breeding-gambling.md', 'docs/office-practica.md', 'docs/arena-breeding-gambling.md links the owner guide'],
    ['docs/gameplay-complete-guide.md', 'Wave 17', 'docs/gameplay-complete-guide.md mentions Wave 17'],
    ['docs/gameplay-complete-guide.md', 'docs/office-practica.md', 'docs/gameplay-complete-guide.md links the owner guide'],
    ['docs/arena-callings.md', 'Wave 17', 'docs/arena-callings.md mentions Wave 17'], ['docs/arena-callings.md', 'docs/office-practica.md', 'docs/arena-callings.md links the owner guide'],
    ['docs/office-practica.md', 'docs/arena-callings.md', 'the owner guide links docs/arena-callings.md'],
    ['docs/office-practica.md', 'docs/arena-breeding-gambling.md', 'the owner guide links docs/arena-breeding-gambling.md'],
    ['docs/office-practica.md', 'docs/gameplay-complete-guide.md', 'the owner guide links docs/gameplay-complete-guide.md'],
  ],
  'wave-18-cross-links': [
    ['DOCUMENTATION.md', 'Wave 18', 'DOCUMENTATION.md mentions Wave 18'], ['DOCUMENTATION.md', 'docs/office-practica.md', 'DOCUMENTATION.md links the owner guide'],
    ['docs/arena-breeding-gambling.md', 'Wave 18', 'docs/arena-breeding-gambling.md mentions Wave 18'],
    ['docs/arena-breeding-gambling.md', 'docs/office-practica.md', 'docs/arena-breeding-gambling.md links the owner guide'],
    ['docs/arena-callings.md', 'Wave 18', 'docs/arena-callings.md mentions Wave 18'], ['docs/arena-callings.md', 'docs/office-practica.md', 'docs/arena-callings.md links the owner guide'],
    ['docs/eugenics-doctrine.md', 'Wave 18', 'docs/eugenics-doctrine.md mentions Wave 18'], ['docs/eugenics-doctrine.md', 'docs/office-practica.md', 'docs/eugenics-doctrine.md links the owner guide'],
    ['docs/family-relationships.md', 'Wave 18', 'docs/family-relationships.md mentions Wave 18'],
    ['docs/family-relationships.md', 'docs/office-practica.md', 'docs/family-relationships.md links the owner guide'],
    ['docs/gameplay-complete-guide.md', 'Wave 18', 'docs/gameplay-complete-guide.md mentions Wave 18'],
    ['docs/gameplay-complete-guide.md', 'docs/office-practica.md', 'docs/gameplay-complete-guide.md links the owner guide'],
    ['docs/office-practica.md', 'docs/arena-callings.md', 'the owner guide links docs/arena-callings.md'],
    ['docs/office-practica.md', 'docs/arena-breeding-gambling.md', 'the owner guide links docs/arena-breeding-gambling.md'],
    ['docs/office-practica.md', 'docs/gameplay-complete-guide.md', 'the owner guide links docs/gameplay-complete-guide.md'],
    ['docs/office-practica.md', 'docs/eugenics-doctrine.md', 'the owner guide links docs/eugenics-doctrine.md'],
    ['docs/office-practica.md', 'docs/family-relationships.md', 'the owner guide links docs/family-relationships.md'],
    ['docs/office-practica.md', 'docs/artwork-gallery.md', 'the owner guide links docs/artwork-gallery.md'],
  ],
  'wave-19-cross-links': [
    ['DOCUMENTATION.md', 'Wave 19', 'DOCUMENTATION.md mentions Wave 19'], ['docs/arena-callings.md', 'Wave 19', 'docs/arena-callings.md mentions Wave 19'],
    ['docs/arena-breeding-gambling.md', 'Wave 19', 'docs/arena-breeding-gambling.md mentions Wave 19'],
    ['docs/gameplay-complete-guide.md', 'Wave 19', 'docs/gameplay-complete-guide.md mentions Wave 19'], ['docs/family-relationships.md', 'Wave 19', 'docs/family-relationships.md mentions Wave 19'],
    ['docs/office-practica.md', 'Wave 19', 'docs/office-practica.md mentions Wave 19'], ['DOCUMENTATION.md', 'docs/office-practica.md', 'DOCUMENTATION.md links the office-practica owner guide'],
    ['docs/arena-callings.md', 'docs/office-practica.md', 'docs/arena-callings.md links the office-practica owner guide'],
    ['docs/arena-breeding-gambling.md', 'docs/office-practica.md', 'docs/arena-breeding-gambling.md links the office-practica owner guide'],
    ['docs/gameplay-complete-guide.md', 'docs/office-practica.md', 'docs/gameplay-complete-guide.md links the office-practica owner guide'],
    ['docs/family-relationships.md', 'docs/office-practica.md', 'docs/family-relationships.md links the office-practica owner guide'],
    ['docs/office-practica.md', 'docs/arena-callings.md', 'the office guide links docs/arena-callings.md'],
    ['docs/office-practica.md', 'docs/arena-breeding-gambling.md', 'the office guide links docs/arena-breeding-gambling.md'],
    ['docs/office-practica.md', 'docs/gameplay-complete-guide.md', 'the office guide links docs/gameplay-complete-guide.md'],
    ['docs/office-practica.md', 'docs/family-relationships.md', 'the office guide links docs/family-relationships.md'],
    ['DOCUMENTATION.md', 'arena-quick-nav', 'DOCUMENTATION.md mentions the Arena quick nav'], ['docs/arena-callings.md', 'arena-quick-nav', 'docs/arena-callings.md mentions the Arena quick nav'],
    ['docs/arena-breeding-gambling.md', 'arena-quick-nav', 'docs/arena-breeding-gambling.md mentions the Arena quick nav'],
    ['docs/gameplay-complete-guide.md', 'arena-quick-nav', 'docs/gameplay-complete-guide.md mentions the Arena quick nav'],
  ],
  'wave-20-cross-links': [
    ['DOCUMENTATION.md', 'Wave 20', 'DOCUMENTATION.md mentions Wave 20'], ['docs/gameplay-complete-guide.md', 'Wave 20', 'docs/gameplay-complete-guide.md mentions Wave 20'],
    ['docs/servitude-and-the-slaver.md', 'Wave 20', 'docs/servitude-and-the-slaver.md mentions Wave 20'],
    ['docs/gameplay-complete-guide.md', 'docs/servitude-and-the-slaver.md', 'the gameplay guide links the servitude owner guide'],
    ['docs/servitude-and-the-slaver.md', 'docs/gameplay-complete-guide.md', 'the servitude guide links the gameplay guide'],
    ['DOCUMENTATION.md', 'docs/servitude-and-the-slaver.md', 'the master directory links the servitude guide'], ['@registry', 'slave-grain-yield', 'the registry carries slave-grain-yield'],
    ['@registry', 'slave-grain-market', 'the registry carries slave-grain-market'], ['@registry', 'slave-grain-ui-wiring', 'the registry carries slave-grain-ui-wiring'],
  ],
  'wave-21-cross-links': [
    ['DOCUMENTATION.md', 'Wave 21', 'DOCUMENTATION.md mentions Wave 21'], ['docs/gameplay-complete-guide.md', 'Wave 21', 'docs/gameplay-complete-guide.md mentions Wave 21'],
    ['docs/servitude-and-the-slaver.md', 'Wave 21', 'docs/servitude-and-the-slaver.md mentions Wave 21'],
    ['docs/gameplay-complete-guide.md', 'docs/servitude-and-the-slaver.md', 'the gameplay guide links the servitude owner guide'],
    ['docs/servitude-and-the-slaver.md', 'docs/gameplay-complete-guide.md', 'the servitude guide links the gameplay guide'],
    ['DOCUMENTATION.md', 'docs/servitude-and-the-slaver.md', 'the master directory links the servitude guide'], ['@registry', 'slave-ration-policy', 'the registry carries slave-ration-policy'],
    ['@registry', 'slave-discipline-idempotence', 'the registry carries slave-discipline-idempotence'], ['@registry', 'slave-roster-food-detail', 'the registry carries slave-roster-food-detail'],
  ],
  'arena-race-careers': [
    ['src/game/raceEngine.ts', /export function raceBynameFor/], ['src/game/raceEngine.ts', /minWins: 8, label: 'the Course Tyrant'/],
    ['src/game/raceEngine.ts', /minStreak: 4, label: 'the Unbroken'/], ['src/game/raceEngine.ts', /minWins: 3, label: 'the Laurel Chaser'/],
    ['src/game/raceEngine.ts', /minRaces: 6, label: 'the Course Regular'/], ['src/game/raceEngine.ts', /export function raceCareerBoon/], ['src/game/raceEngine.ts', /stamina \+= 2/],
    ['src/game/raceEngine.ts', /speed \+= 2/], ['src/game/raceEngine.ts', /stamina \+= 3/], ['src/game/raceEngine.ts', /speed \+= 4/], ['src/game/raceEngine.ts', /comedy \+= 2/],
    ['src/game/types.ts', /raceCareers\?: Record<string, RaceCareer>/], ['src/game/saveSystem.ts', /raceCareers: \(value\) =>/], ['src/components/PolityView.tsx', /Hall of the Course/],
    ['src/components/RaceTrack3D.tsx', /race\.winnerByname/], ['doc', /Non-rival entrants build persistent \*\*racing careers\*\* \(`raceCareers`, the \*\*Hall of the Course\*\*\)/],
  ],
  'arena-cursus-championship': [
    ['src/game/cursusChampionship.ts', /export const CURSUS_POINTS: readonly number\[\] = \[10, 6, 4, 2, 1\]/], ['src/game/cursusChampionship.ts', /export const CURSUS_BOND_DA = 120/],
    ['src/game/cursusChampionship.ts', /export const CURSUS_FINAL_AWARDS: readonly number\[\] = \[500, 200, 75\]/],
    ['src/game/cursusChampionship.ts', /export const CURSUS_HILARITY_DIVIDEND_RATE = 0\.3/], ['src/game/cursusChampionship.ts', /export const CURSUS_HILARITY_BANDS/],
    ['src/game/cursusChampionship.ts', /export function cursusSoftnessBoos/], ['src/game/cursusChampionship.ts', /export function cursusThroneLedger/],
    ['src/game/raceEngine.ts', /cursusChampionship/], ['src/game/types.ts', /cursusChampionship\?: CursusChampionship/], ['src/components/RaceTrack3D.tsx', /data-testid="race-cursus-banner"/],
    ['doc', /### 4\. The Cursus Championship Series — three races, one laurel \(Wave 40\)/],
  ],
  'arena-stewards-inquiry': [
    ['src/game/raceEngine.ts', /const bookVoided = \(race\.interventions \?\? \[\]\)\.length > 0;/], ['src/game/raceEngine.ts', /\(bookVoided \? 0 : race\.wager \* 2\)/],
    ['src/game/raceEngine.ts', /const wagerRefund = bookVoided && Number\.isFinite\(race\.wager\) \? Math\.max\(0, race\.wager\) : 0;/], ['src/game/raceEngine.ts', /The stewards void the side book;/],
    ['src/game/raceEngine.ts', /hellhoundHazards/], ['src/game/raceEngine.test.ts', /Stewards|voids the side book|void the side book/],
    ['doc', /\*\*Wave 41 — The Stewards' Inquiry \(Wave 40 follow-ups closed\)\.\*\*/],
  ],
  'arena-autofocus': [
    ['src/components/CombatArena3D.tsx', /autoScrolledShowRef/], ['src/components/CombatArena3D.tsx', /stage\.scrollIntoView\(\{/],
    ['src/components/CombatArena3D.tsx', /behavior: prefersReducedMotion\(\) \? 'auto' : 'smooth',/], ['src/components/CombatArena3D.tsx', /block: 'center',/],
    ['src/components/CombatArena3D.tsx', /data-testid="arena-stage"/], ['doc', /\*\*Opening autofocus\.\*\*/], ['doc', /A non-arena mission \(no `arenaShow`\) never auto-scrolls\./],
  ],
  'arena-crowd-arms': [
    ['src/components/scene3d/arenaEnvironment.ts', /crowdArm\.name = 'arena_crowd_arms'/],
    ['src/components/scene3d/arenaEnvironment.ts', /pulse > 0\.2 \? Math\.min\(1, \(pulse - 0\.2\) \/ 0\.6\) : 0/],
    ['src/components/scene3d/arenaEnvironment.ts', /scratch\.rotation\.set\(0, seat\.yaw, -0\.32 \+ laughShake\)/],
    ['src/components/scene3d/arenaEnvironment.ts', /const armSide = 0\.17 \* seat\.scale/],
    ['src/components/scene3d/arenaEnvironment.ts', /crowdWaveStrength\(waveKind, waveProgress, seat\.waveAngle\)/], ['doc', /\*\*Crowd arms — the roar made visible\.\*\*/],
  ],
  'arena-wave32-demand-brackets': [
    ['src/game/arenaCircuitEngine.ts', /category: 'monstrum_match'/], ['src/game/arenaCircuitEngine.ts', /category: 'pram_spectacle'/], ['src/game/arenaCircuitEngine.ts', /category: 'cruelty_match'/],
    ['src/game/arenaCircuitEngine.ts', /category: 'hybrid_spectacle'/], ['doc', /\*\*The Gilded Pram\*\* \(`pram_spectacle`\)/], ['doc', /the Gilded Pram asks for `pram_spectacle`/],
  ],
  'wave-26-cross-links': [
    ['DOCUMENTATION.md', 'Wave 26', 'DOCUMENTATION.md mentions Wave 26'], ['docs/office-practica.md', 'Wave 26', 'docs/office-practica.md mentions Wave 26'],
    ['docs/arena-breeding-gambling.md', 'Wave 26', 'docs/arena-breeding-gambling.md mentions Wave 26'], ['docs/arena-callings.md', 'Wave 26', 'docs/arena-callings.md mentions Wave 26'],
    ['docs/gameplay-complete-guide.md', 'Wave 26', 'docs/gameplay-complete-guide.md mentions Wave 26'],
    ['docs/office-practica.md', 'docs/arena-breeding-gambling.md', 'the office owner guide links docs/arena-breeding-gambling.md'],
    ['docs/office-practica.md', 'docs/arena-callings.md', 'the office owner guide links docs/arena-callings.md'],
    ['docs/office-practica.md', 'docs/gameplay-complete-guide.md', 'the office owner guide links docs/gameplay-complete-guide.md'],
    ['docs/office-practica.md', 'DOCUMENTATION.md', 'the office owner guide links DOCUMENTATION.md'],
    ['docs/office-practica.md', '## XIV. Wave 26 — Fine Print & Favour', 'the Wave 26 owner section exists'],
    ['docs/office-practica.md', '## XVIII. Archival Provenance & Cross-References', 'the provenance section is renumbered'],
    ['DOCUMENTATION.md', 'arenaFavorPrizeMultiplier', 'DOCUMENTATION.md restates "arenaFavorPrizeMultiplier"'],
    ['DOCUMENTATION.md', 'roosterFarcePurse(intel)', 'DOCUMENTATION.md restates "roosterFarcePurse(intel)"'],
    ['DOCUMENTATION.md', 'office-executioner-preview', 'DOCUMENTATION.md restates "office-executioner-preview"'], ['DOCUMENTATION.md', 'Dose N/2', 'DOCUMENTATION.md restates "Dose N/2"'],
    ['DOCUMENTATION.md', 'psychStateLabel', 'DOCUMENTATION.md restates "psychStateLabel"'], ['DOCUMENTATION.md', 'docs/office-practica.md', 'DOCUMENTATION.md restates "docs/office-practica.md"'],
    ['DOCUMENTATION.md', '**Doctrinal Office Practica (Waves 16–38)**', 'the docs map header is current'],
    ['docs/gameplay-complete-guide.md', 'arenaFavorPrizeMultiplier(favor)', 'the gameplay guide restates "arenaFavorPrizeMultiplier(favor)"'],
    ['docs/gameplay-complete-guide.md', 'roosterFarcePurse(intel)', 'the gameplay guide restates "roosterFarcePurse(intel)"'],
    ['docs/gameplay-complete-guide.md', 'office-executioner-preview', 'the gameplay guide restates "office-executioner-preview"'],
    ['docs/gameplay-complete-guide.md', 'Dose N/2', 'the gameplay guide restates "Dose N/2"'], ['docs/gameplay-complete-guide.md', 'psychStateLabel', 'the gameplay guide restates "psychStateLabel"'],
    ['docs/gameplay-complete-guide.md', 'docs/office-practica.md', 'the gameplay guide restates "docs/office-practica.md"'],
    ['docs/arena-breeding-gambling.md', '**The Imperator\'s favour on the *Ludi Cursus* purse (Wave 26).**'],
    ['docs/arena-breeding-gambling.md', 'office-practica.md) §XIV', 'the arena guide links the Wave 26 owner section'],
    ['docs/arena-callings.md', '**Wave 26 — the Psychiatrist selector prints the arena condition.**'],
    ['docs/arena-callings.md', 'docs/office-practica.md', 'the callings guide links the office owner guide'], ['@registry', 'race-favor-wave26', 'the registry carries race-favor-wave26'],
    ['@registry', 'office-practica-wave26-fineprint', 'the registry carries office-practica-wave26-fineprint'],
    ['@registry', 'arena-callings-wave26-psych-state', 'the registry carries arena-callings-wave26-psych-state'], ['@registry', 'wave-26-cross-links', 'the registry carries wave-26-cross-links'],
  ],
  'wave-29-cross-links': [
    ['DOCUMENTATION.md', 'Wave 29', 'DOCUMENTATION.md mentions Wave 29'], ['docs/office-practica.md', 'Wave 29', 'docs/office-practica.md mentions Wave 29'],
    ['docs/family-relationships.md', 'Wave 29', 'docs/family-relationships.md mentions Wave 29'], ['docs/arena-breeding-gambling.md', 'Wave 29', 'docs/arena-breeding-gambling.md mentions Wave 29'],
    ['docs/arena-callings.md', 'Wave 29', 'docs/arena-callings.md mentions Wave 29'], ['docs/gameplay-complete-guide.md', 'Wave 29', 'docs/gameplay-complete-guide.md mentions Wave 29'],
    ['docs/office-practica.md', '## XV. Wave 29 — Asylum on the Sand', 'the Wave 29 owner section exists'],
    ['docs/office-practica.md', '## XVIII. Archival Provenance & Cross-References', 'provenance follows at XVIII'],
    ['docs/office-practica.md', 'docs/arena-breeding-gambling.md', 'the office owner guide links docs/arena-breeding-gambling.md'],
    ['docs/office-practica.md', 'docs/arena-callings.md', 'the office owner guide links docs/arena-callings.md'],
    ['docs/office-practica.md', 'docs/family-relationships.md', 'the office owner guide links docs/family-relationships.md'],
    ['docs/office-practica.md', 'docs/gameplay-complete-guide.md', 'the office owner guide links docs/gameplay-complete-guide.md'],
    ['docs/office-practica.md', 'DOCUMENTATION.md', 'the office owner guide links DOCUMENTATION.md'],
    ['DOCUMENTATION.md', 'Wave 29 — Asylum on the Sand', 'DOCUMENTATION.md restates "Wave 29 — Asylum on the Sand"'],
    ['DOCUMENTATION.md', 'previewPsychArenaStats(state, base)', 'DOCUMENTATION.md restates "previewPsychArenaStats(state, base)"'],
    ['DOCUMENTATION.md', 'office-psych-arena-preview', 'DOCUMENTATION.md restates "office-psych-arena-preview"'],
    ['DOCUMENTATION.md', 'LUDI_ASYLI_FIGHTER_BASE = { hp: 34, attack: 9, shield: 0 } as const', 'DOCUMENTATION.md restates "LUDI_ASYLI_FIGHTER_BASE = { hp: 34, attack: 9, shield: 0 } as const"'],
    ['DOCUMENTATION.md', 'inmate-psych-state-<id>', 'DOCUMENTATION.md restates "inmate-psych-state-<id>"'],
    ['DOCUMENTATION.md', 'Doctrinal Office Practica (Waves 16–38)', 'DOCUMENTATION.md restates "Doctrinal Office Practica (Waves 16–38)"'],
    ['DOCUMENTATION.md', 'docs/office-practica.md', 'DOCUMENTATION.md restates "docs/office-practica.md"'],
    ['DOCUMENTATION.md', 'docs/family-relationships.md', 'DOCUMENTATION.md restates "docs/family-relationships.md"'],
    ['docs/gameplay-complete-guide.md', 'Wave 29 — Asylum on the Sand', 'the gameplay guide restates "Wave 29 — Asylum on the Sand"'],
    ['docs/gameplay-complete-guide.md', 'previewPsychArenaStats(state, base)', 'the gameplay guide restates "previewPsychArenaStats(state, base)"'],
    ['docs/gameplay-complete-guide.md', 'LUDI_ASYLI_FIGHTER_BASE = { hp: 34, attack: 9, shield: 0 } as const', 'the gameplay guide restates "LUDI_ASYLI_FIGHTER_BASE = { hp: 34, attack: 9, shield: 0 } as const"'],
    ['docs/gameplay-complete-guide.md', 'office-psych-arena-preview', 'the gameplay guide restates "office-psych-arena-preview"'],
    ['docs/gameplay-complete-guide.md', 'inmate-psych-state-<id>', 'the gameplay guide restates "inmate-psych-state-<id>"'],
    ['docs/gameplay-complete-guide.md', 'data-psych-state={psychState}', 'the gameplay guide restates "data-psych-state={psychState}"'],
    ['docs/gameplay-complete-guide.md', 'docs/office-practica.md', 'the gameplay guide restates "docs/office-practica.md"'],
    ['docs/gameplay-complete-guide.md', '§XV', 'the gameplay guide restates "§XV"'],
    ['docs/family-relationships.md', 'Wave 29 — the asylum card names the effective condition.', 'the asylum guide restates "Wave 29 — the asylum card names the effective condition."'],
    ['docs/family-relationships.md', 'psyche {inmate.psyche} · {psychStateLabel(psychState)}', 'the asylum guide restates "psyche {inmate.psyche} · {psychStateLabel(psychState)}"'],
    ['docs/family-relationships.md', 'inmate-psych-state-<id>', 'the asylum guide restates "inmate-psych-state-<id>"'],
    ['docs/family-relationships.md', 'data-psych-state={psychState}', 'the asylum guide restates "data-psych-state={psychState}"'],
    ['docs/family-relationships.md', 'stateOf(campaign, inmate.id)', 'the asylum guide restates "stateOf(campaign, inmate.id)"'],
    ['docs/family-relationships.md', 'slave_asylum_<id>', 'the asylum guide restates "slave_asylum_<id>"'],
    ['docs/family-relationships.md', 'docs/office-practica.md', 'the asylum guide restates "docs/office-practica.md"'], ['docs/family-relationships.md', '§XV', 'the asylum guide restates "§XV"'],
    ['docs/arena-breeding-gambling.md', '**Wave 29 — Asylum on the Sand.**', 'the arena guide restates "**Wave 29 — Asylum on the Sand.**"'],
    ['docs/arena-breeding-gambling.md', 'office-psych-arena-preview', 'the arena guide restates "office-psych-arena-preview"'],
    ['docs/arena-breeding-gambling.md', 'previewPsychArenaStats(state, base)', 'the arena guide restates "previewPsychArenaStats(state, base)"'],
    ['docs/arena-breeding-gambling.md', 'LUDI_ASYLI_FIGHTER_BASE = { hp: 34, attack: 9, shield: 0 }', 'the arena guide restates "LUDI_ASYLI_FIGHTER_BASE = { hp: 34, attack: 9, shield: 0 }"'],
    ['docs/arena-breeding-gambling.md', 'docs/office-practica.md', 'the arena guide restates "docs/office-practica.md"'], ['docs/arena-breeding-gambling.md', '§XV', 'the arena guide restates "§XV"'],
    ['docs/arena-callings.md', 'Wave 29', 'the callings guide restates "Wave 29"'],
    ['docs/arena-callings.md', 'office-psych-arena-preview', 'the callings guide restates "office-psych-arena-preview"'],
    ['docs/arena-callings.md', 'previewPsychArenaStats', 'the callings guide restates "previewPsychArenaStats"'],
    ['docs/arena-callings.md', 'docs/office-practica.md', 'the callings guide restates "docs/office-practica.md"'], ['docs/arena-callings.md', '§XV', 'the callings guide restates "§XV"'],
    ['@registry', 'office-practica-wave29-psych-preview', 'the registry carries office-practica-wave29-psych-preview'],
    ['@registry', 'wave-29-cross-links', 'the registry carries wave-29-cross-links'],
    ['src/game/arenaDocParity.test.ts', 'Wave 29 — Asylum on the Sand', 'arenaDocParity pins the Wave 29 arena paragraph'],
  ],
  'wave-34-cross-links': [
    ['DOCUMENTATION.md', 'Wave 34', 'DOCUMENTATION.md mentions Wave 34'], ['docs/office-practica.md', 'Wave 34', 'docs/office-practica.md mentions Wave 34'],
    ['docs/gameplay-complete-guide.md', 'Wave 34', 'docs/gameplay-complete-guide.md mentions Wave 34'],
    ['docs/office-practica.md', '## XVI. Wave 34 — The Docket & the Ledger', 'the Wave 34 owner section exists'],
    ['docs/office-practica.md', '## XVIII. Archival Provenance & Cross-References', 'provenance follows at XVIII'],
    ['docs/office-practica.md', 'docs/gameplay-complete-guide.md', 'the office owner guide links docs/gameplay-complete-guide.md'],
    ['docs/office-practica.md', 'DOCUMENTATION.md', 'the office owner guide links DOCUMENTATION.md'],
    ['docs/office-practica.md', 'docs/arena-breeding-gambling.md', 'the office owner guide links docs/arena-breeding-gambling.md'],
    ['docs/office-practica.md', 'docs/arena-callings.md', 'the office owner guide links docs/arena-callings.md'],
    ['docs/office-practica.md', 'src/game/wave34DocketLedger.test.ts', 'the office guide cites the Wave 34 unit suite'],
    ['DOCUMENTATION.md', 'Wave 34 — The Docket & the Ledger', 'DOCUMENTATION.md restates "Wave 34 — The Docket & the Ledger"'],
    ['DOCUMENTATION.md', 'nextDocketCycle(cycle)', 'DOCUMENTATION.md restates "nextDocketCycle(cycle)"'],
    ['DOCUMENTATION.md', 'office-next-docket-<office>', 'DOCUMENTATION.md restates "office-next-docket-<office>"'],
    ['DOCUMENTATION.md', 'office-subject-ledger-<office>', 'DOCUMENTATION.md restates "office-subject-ledger-<office>"'],
    ['DOCUMENTATION.md', 'data-next-protocol', 'DOCUMENTATION.md restates "data-next-protocol"'], ['DOCUMENTATION.md', 'markedForPurse', 'DOCUMENTATION.md restates "markedForPurse"'],
    ['DOCUMENTATION.md', 'Doctrinal Office Practica (Waves 16–38)', 'DOCUMENTATION.md restates "Doctrinal Office Practica (Waves 16–38)"'],
    ['DOCUMENTATION.md', 'docs/office-practica.md', 'DOCUMENTATION.md restates "docs/office-practica.md"'], ['DOCUMENTATION.md', '§XVI', 'DOCUMENTATION.md restates "§XVI"'],
    ['docs/gameplay-complete-guide.md', 'The Docket & the Ledger — office previews (Wave 34)', 'the gameplay guide restates "The Docket & the Ledger — office previews (Wave 34)"'],
    ['docs/gameplay-complete-guide.md', 'nextDocketCycle(cycle)', 'the gameplay guide restates "nextDocketCycle(cycle)"'],
    ['docs/gameplay-complete-guide.md', 'office-next-docket-<office>', 'the gameplay guide restates "office-next-docket-<office>"'],
    ['docs/gameplay-complete-guide.md', 'office-subject-ledger-<office>', 'the gameplay guide restates "office-subject-ledger-<office>"'],
    ['docs/gameplay-complete-guide.md', 'data-next-protocol', 'the gameplay guide restates "data-next-protocol"'],
    ['docs/gameplay-complete-guide.md', 'hidden={!open}', 'the gameplay guide restates "hidden={!open}"'],
    ['docs/gameplay-complete-guide.md', 'markedForPurse', 'the gameplay guide restates "markedForPurse"'], ['docs/gameplay-complete-guide.md', 'Dose n/2', 'the gameplay guide restates "Dose n/2"'],
    ['docs/gameplay-complete-guide.md', 'Splice tier n/3', 'the gameplay guide restates "Splice tier n/3"'],
    ['docs/gameplay-complete-guide.md', 'docs/office-practica.md', 'the gameplay guide restates "docs/office-practica.md"'],
    ['docs/gameplay-complete-guide.md', '§XVI', 'the gameplay guide restates "§XVI"'],
    ['@registry', 'office-practica-wave34-docket-ledger', 'the registry carries office-practica-wave34-docket-ledger'],
    ['@registry', 'wave-34-cross-links', 'the registry carries wave-34-cross-links'],
  ],
  'wave-38-cross-links': [
    ['DOCUMENTATION.md', 'Wave 38', 'DOCUMENTATION.md mentions Wave 38'], ['docs/office-practica.md', 'Wave 38', 'docs/office-practica.md mentions Wave 38'],
    ['docs/gameplay-complete-guide.md', 'Wave 38', 'docs/gameplay-complete-guide.md mentions Wave 38'],
    ['docs/arena-breeding-gambling.md', 'Wave 38', 'docs/arena-breeding-gambling.md mentions Wave 38'],
    ['docs/office-practica.md', '## XVII. Wave 38 — Before the Dose', 'the Wave 38 owner section exists'],
    ['docs/office-practica.md', '## XVIII. Archival Provenance & Cross-References', 'provenance follows at XVIII'],
    ['docs/office-practica.md', 'docs/gameplay-complete-guide.md', 'the office owner guide links docs/gameplay-complete-guide.md'],
    ['docs/office-practica.md', 'DOCUMENTATION.md', 'the office owner guide links DOCUMENTATION.md'],
    ['docs/office-practica.md', 'docs/arena-breeding-gambling.md', 'the office owner guide links docs/arena-breeding-gambling.md'],
    ['docs/office-practica.md', 'src/game/wave38OutcomePreview.test.ts', 'the office guide cites the Wave 38 unit suite'],
    ['DOCUMENTATION.md', 'Wave 38 — Before the Dose', 'DOCUMENTATION.md restates "Wave 38 — Before the Dose"'], ['DOCUMENTATION.md', 'CHEMIST_EFFECTS', 'DOCUMENTATION.md restates "CHEMIST_EFFECTS"'],
    ['DOCUMENTATION.md', 'EUGENICIST_EFFECTS', 'DOCUMENTATION.md restates "EUGENICIST_EFFECTS"'], ['DOCUMENTATION.md', 'previewChemistOutcome', 'DOCUMENTATION.md restates "previewChemistOutcome"'],
    ['DOCUMENTATION.md', 'previewEugenicistOutcome', 'DOCUMENTATION.md restates "previewEugenicistOutcome"'],
    ['DOCUMENTATION.md', 'office-chemist-outcome-preview', 'DOCUMENTATION.md restates "office-chemist-outcome-preview"'],
    ['DOCUMENTATION.md', 'office-eugenicist-outcome-preview', 'DOCUMENTATION.md restates "office-eugenicist-outcome-preview"'],
    ['DOCUMENTATION.md', 'stats fixed · only the condition shifts', 'DOCUMENTATION.md restates "stats fixed · only the condition shifts"'],
    ['DOCUMENTATION.md', '**Doctrinal Office Practica (Waves 16–38)**', 'DOCUMENTATION.md restates "**Doctrinal Office Practica (Waves 16–38)**"'],
    ['DOCUMENTATION.md', 'docs/office-practica.md', 'DOCUMENTATION.md restates "docs/office-practica.md"'], ['DOCUMENTATION.md', '§XVII', 'DOCUMENTATION.md restates "§XVII"'],
    ['docs/gameplay-complete-guide.md', 'Before the Dose — Chemist & Eugenicist outcome previews (Wave 38)', 'the gameplay guide restates "Before the Dose — Chemist & Eugenicist outcome previews (Wave 38)"'],
    ['docs/gameplay-complete-guide.md', 'CHEMIST_EFFECTS', 'the gameplay guide restates "CHEMIST_EFFECTS"'],
    ['docs/gameplay-complete-guide.md', 'EUGENICIST_EFFECTS', 'the gameplay guide restates "EUGENICIST_EFFECTS"'],
    ['docs/gameplay-complete-guide.md', 'previewChemistOutcome(subject, protocolId)', 'the gameplay guide restates "previewChemistOutcome(subject, protocolId)"'],
    ['docs/gameplay-complete-guide.md', 'previewEugenicistOutcome(subject, protocolId)', 'the gameplay guide restates "previewEugenicistOutcome(subject, protocolId)"'],
    ['docs/gameplay-complete-guide.md', 'office-chemist-outcome-preview', 'the gameplay guide restates "office-chemist-outcome-preview"'],
    ['docs/gameplay-complete-guide.md', 'office-eugenicist-outcome-preview', 'the gameplay guide restates "office-eugenicist-outcome-preview"'],
    ['docs/gameplay-complete-guide.md', 'Chemist outcome preview · Dose N/2', 'the gameplay guide restates "Chemist outcome preview · Dose N/2"'],
    ['docs/gameplay-complete-guide.md', 'Eugenicist outcome preview', 'the gameplay guide restates "Eugenicist outcome preview"'],
    ['docs/gameplay-complete-guide.md', 'stats fixed · only the condition shifts', 'the gameplay guide restates "stats fixed · only the condition shifts"'],
    ['docs/gameplay-complete-guide.md', 'Fury → Feral · might 5→7 · health 80→74', 'the gameplay guide restates "Fury → Feral · might 5→7 · health 80→74"'],
    ['docs/gameplay-complete-guide.md', 'Legion → might 5→8 · resilience 5→8 · health 80→70 · tier 0/3→1/3 · Steady', 'the gameplay guide restates "Legion → might 5→8 · resilience 5→8 · health 80→70 · tier 0/3→1/3 · Steady"'],
    ['docs/gameplay-complete-guide.md', 'hidden={!open}', 'the gameplay guide restates "hidden={!open}"'],
    ['docs/gameplay-complete-guide.md', 'docs/office-practica.md', 'the gameplay guide restates "docs/office-practica.md"'],
    ['docs/gameplay-complete-guide.md', '§XVII', 'the gameplay guide restates "§XVII"'],
    ['docs/arena-breeding-gambling.md', 'Before the Dose — Chemist & Eugenicist outcome previews (Wave 38)', 'the arena guide restates "Before the Dose — Chemist & Eugenicist outcome previews (Wave 38)"'],
    ['docs/arena-breeding-gambling.md', 'previewChemistOutcome(subject, protocolId)', 'the arena guide restates "previewChemistOutcome(subject, protocolId)"'],
    ['docs/arena-breeding-gambling.md', 'previewEugenicistOutcome(subject, protocolId)', 'the arena guide restates "previewEugenicistOutcome(subject, protocolId)"'],
    ['docs/arena-breeding-gambling.md', 'office-chemist-outcome-preview', 'the arena guide restates "office-chemist-outcome-preview"'],
    ['docs/arena-breeding-gambling.md', 'office-eugenicist-outcome-preview', 'the arena guide restates "office-eugenicist-outcome-preview"'],
    ['docs/arena-breeding-gambling.md', 'stats fixed · only the condition shifts', 'the arena guide restates "stats fixed · only the condition shifts"'],
    ['docs/arena-breeding-gambling.md', 'docs/office-practica.md', 'the arena guide restates "docs/office-practica.md"'],
    ['docs/arena-breeding-gambling.md', '§XVII', 'the arena guide restates "§XVII"'],
    ['@registry', 'office-practica-wave38-outcome-preview', 'the registry carries office-practica-wave38-outcome-preview'],
    ['@registry', 'wave-38-cross-links', 'the registry carries wave-38-cross-links'], ['@registry', 'arena-fallen-wall', 'the registry carries arena-fallen-wall'],
  ],
  'constitutional-core-intercessio': [
    ['src/game/actionGating.ts', /INTERCESSIO_OPPOSITION_THRESHOLD = 55/, 'intercessio Opposition threshold is 55'],
    ['src/game/actionGating.ts', /INTERCESSIO_OVERRIDE_DOMINANCE_COST = 6/, 'override costs 6 Dominance'], ['src/game/actionGating.ts', /INTERCESSIO_OVERRIDE_TYRANNY = 4/, 'override adds 4 Tyranny'],
    ['src/game/actionGating.ts', /export function intercessioVeto\(/, 'intercessioVeto predicate exists'],
    ['src/game/actionGating.ts', /export function resolveIntercessio\(/, 'resolveIntercessio exists'],
    ['src/game/actionGating.ts', /emergency_statute: 'imperator'/, 'emergency_statute is a gated action'],
  ],
  'constitutional-core-quorum': [
    ['src/game/strategyEngine.ts', /CONSTITUTIONAL_STATUTE_IDS: readonly string\[\] = \['law_lex_ultima'\]/], ['src/game/strategyEngine.ts', /export function isConstitutionalStatute\(/],
    ['src/game/strategyEngine.ts', /export function statuteRequiresBftQuorum\(/], ['src/game/strategyEngine.ts', /'emergency_law_ratify'/, 'ratification quorum topic is wired'],
    ['src/game/strategyEngine.ts', /'emergency_law_repeal'/, 'repeal quorum topic is wired'],
    ['src/game/data.ts', /id: 'law_lex_ultima',[\s\S]*?constitutional: true/, 'Lex Ultima is flagged constitutional'],
  ],
  'constitutional-core-provocatio': [
    ['src/game/strategyEngine.ts', /PROVOCATIO_APPEAL_COST = 60/, 'appeal stay costs 60 DA'], ['src/game/strategyEngine.ts', /PROVOCATIO_REVOKE_COST = 120/, 'revocation costs 120 DA'],
    ['src/game/strategyEngine.ts', /export function provocatio\(/], ['src/game/strategyEngine.ts', /export function lodgeProvocatio\(/],
    ['src/game/strategyEngine.ts', /export function resolveProvocatio\(/], ['src/game/types.ts', /'pending' \| 'appealed' \| 'exiled' \| 'executed' \| 'acquitted'/],
  ],
  'arena-wave43-strains-humiliations': [
    ['src/game/arenaGear.ts', /export const HUMILIATION_FAVOR_BY_MOOD/], ['src/game/arenaGear.ts', /export const HUMILIATION_CROWD_ECHO_BY_MOOD/],
    ['src/game/arenaGear.ts', /export function humiliationImperatorFavor/], ['src/game/arenaGear.ts', /export function humiliationCrowdEcho/], ['src/game/arenaGear.ts', /id: 'cap_and_bells'/],
    ['src/game/arenaGear.ts', /id: 'wooden_rudis'/], ['src/game/spectacleGrade.ts', /humiliationLine: HUMILIATION_LINES\[mood\]/], ['src/game/types.ts', /humiliationLine\?: string/],
    ['src/game/strategyEngine.ts', /outcome\.spectacleGrade\?\.humiliationFavor \?\? humiliationImperatorFavor\(outcome\.gear, wickedness\)/],
    ['src/game/strategyEngine.ts', /outcome\.victory && !outcome\.spectacleGrade/], ['src/components/CombatArena3D.tsx', /data-testid="arena-humiliation-reaction"/],
    ['src/game/beastLabEngine.ts', /export const EXPERIMENTAL_STRAINS/], ['src/game/beastLabEngine.ts', /export function runBeastExperiment/],
    ['src/game/beastLabEngine.ts', /export function beastStrainOf/], ['src/game/lifeSimEngine.ts', /export function heirStatVariance/],
    ['src/components/scene3d/rigFactory.ts', /extra\.name = 'extra_eye'/], ['src/components/scene3d/rigFactory.ts', /tip\.name = 'mandible_tip'/],
    ['src/components/BeastBreeding3D.tsx', /lab_summoning_sigil/], ['src/components/BeastZoo3D.tsx', /zoo_strain_aura/],
    ['src/game/wave43StrainsAndHumiliations.test.ts', /Wave 43 experimental strains/], ['doc', /Experimental Strains/],
  ],
  'corridor-ledger': [
    ['src/game/corridorLedger.ts', /export const CORRIDOR_CLOSURE_CYCLES = 3/, 'closures last 3 cycles'],
    ['src/game/corridorLedger.ts', /export const CORRIDOR_CLOSURE_CHANCE = 0\.4/, '40% closure chance'],
    ['src/game/corridorLedger.ts', /export const NAVAL_GARRISON_MIN = 3/, 'naval threshold garrisonPower >= 3'],
    ['src/game/corridorLedger.ts', /export const CORRIDOR_THREAT_PER_CLOSURE = 6/, '+6 threat per closure'],
    ['src/game/corridorLedger.ts', /export const OVERLAND_YIELD_MULTIPLIER = 0\.65/, 'overland -35%'], ['src/game/corridorLedger.ts', 'id: \'gibraltar\'', 'corridor \'gibraltar\' is defined'],
    ['src/game/corridorLedger.ts', 'id: \'bosphorus\'', 'corridor \'bosphorus\' is defined'], ['src/game/corridorLedger.ts', 'id: \'suez\'', 'corridor \'suez\' is defined'],
    ['src/game/corridorLedger.ts', 'id: \'hormuz\'', 'corridor \'hormuz\' is defined'], ['src/game/corridorLedger.ts', 'id: \'malacca\'', 'corridor \'malacca\' is defined'],
    ['src/game/corridorLedger.ts', 'id: \'panama\'', 'corridor \'panama\' is defined'], ['src/game/corridorLedger.ts', /export function stepCorridors\(/, 'stepCorridors exists'],
    ['src/game/corridorLedger.ts', /export function normalizeCorridors\(/, 'normalizeCorridors exists'],
    ['src/game/strategyEngine.ts', /const withCorridors = stepCorridors\(campaign\)/, 'cycle steps the ledger'],
    ['src/game/strategyEngine.ts', /refreshTradeRoutes\(withCorridors\)/, 'routes refresh after the ledger step'],
    ['src/game/strategyEngine.ts', /isRouteClosedByCorridor\(campaign, route\)/, 'blocked lanes consult the ledger'],
    ['src/game/strategyEngine.ts', /corridorYieldMultiplier\(/, 'route yields apply the overland multiplier'],
    ['src/game/imperialMissionEngine.ts', /corridorThreatBonus\(campaign\)/, 'threat assessment reads closures'],
    ['src/game/saveSystem.ts', /corridors: \(value\) => normalizeCorridors\(value\)/, 'save normalizer wired'], ['doc', /`stepCorridors` runs at the top of `advanceGlobalCycle`/],
  ],
  'war-table-pair-standing': [
    ['src/game/courtLedger.ts', /export function courtLedgerFor\(campaign: CampaignState, nationId: string\): CourtLedger/],
    ['src/game/courtLedger.ts', '\'admiring\'', 'Court Ledger mood includes \'admiring\''], ['src/game/courtLedger.ts', '\'warm\'', 'Court Ledger mood includes \'warm\''],
    ['src/game/courtLedger.ts', '\'neutral\'', 'Court Ledger mood includes \'neutral\''], ['src/game/courtLedger.ts', '\'wary\'', 'Court Ledger mood includes \'wary\''],
    ['src/game/courtLedger.ts', '\'scornful\'', 'Court Ledger mood includes \'scornful\''], ['src/components/WarTableView.tsx', /import \{ courtLedgerFor \} from '\.\.\/game\/courtLedger';/],
    ['src/components/WarTableView.tsx', /const courtLedger = courtLedgerFor\(campaign, selectedNation\?\.id \?\? selectedNationId\);/],
    ['src/components/WarTableView.tsx', /data-testid="war-table-pair-standing"/], ['src/components/WarTableView.tsx', /data-standing=\{courtLedger\.standing\}/],
    ['src/components/WarTableView.tsx', /data-mood=\{courtLedger\.mood\}/], ['src/components/WarTableView.tsx', /courtLedger\.moodLabel/],
    ['src/components/WarTableView.tsx', /courtLedger\.casusBelli/], ['src/components/WarTableView.tsx', /courtLedger\.atWarWith/], ['src/components/WarTableView.tsx', /courtLedger\.lastConsequence/],
    ['doc', { not: 'courtLedgerForNation' }, 'arena guide no longer names the superseded selector'],
    ['src/components/WarTableView.tsx', { not: 'courtLedgerForNation' }, 'War Table no longer uses the superseded selector'], ['doc', /\*\*The Court Ledger on the War Table\.\*\*/],
    ['doc', '`courtLedgerFor(campaign, nationId)` in `src/game/courtLedger.ts`'], ['doc', '**Admiring** ≥ `35` · **Warm** ≥ `10` · **Neutral** ≥ `−10` · **Wary** ≥ `−35` · **Scornful** below `−35`'],
  ],
  'living-world-favor-called': [
    ['src/game/livingWorld/characterAgency.ts', /function planFavorCalled\(/, 'planner exists'],
    ['src/game/livingWorld/characterAgency.ts', /planFavorCalled\(campaign, cycle, seq\) \?\?/, 'planner is in the character chain'],
    ['src/game/livingWorld/characterAgency.ts', /favors: -1/, 'honour spends one favour'], ['src/game/livingWorld/characterAgency.ts', /kind: 'release_prisoner'/, 'release command wired'],
    ['src/game/livingWorld/model.ts', /'favor_called',/, 'kind registered'], ['src/game/livingWorld/model.ts', /case 'favor_called':/, 'payload normalizer case'],
    ['src/game/livingWorld/step.ts', /case 'favor_called':[\s\S]{0,200}affinity: -8, loyalty: -4/, 'lapse costs affinity/loyalty'], ['doc', /ten dispatch kinds/],
  ],
};

/** Runs one data-row pin or the small control-flow tail of a pure source check. */
function runPureCheck(doc: string, check: PureCheck): void {
  const pins = Array.isArray(check) ? check : check.pins;
  for (const [key, pin, message] of pins) {
    if (key === '@registry') {
      assert.ok(DOC_PARITY_REGISTRY.some((entry) => entry.id === (pin as string)), message);
    } else if (key === '@contract') {
      assertContractRestates(pin as string);
    } else {
      const text = key === 'doc' ? doc : source(key);
      if (typeof pin === 'string') assert.ok(text.includes(pin), message);
      else if (pin instanceof RegExp) assert.match(text, pin, message);
      else if (typeof pin.not === 'string') assert.ok(!text.includes(pin.not), message);
      else assert.ok(!pin.not.test(text), message);
    }
  }
  if (!Array.isArray(check)) check.run();
}

// The registry is the single source of doc rows; duplicate ids would silently double-run one row.
assert.equal(new Set(DOC_PARITY_REGISTRY.map((entry) => entry.id)).size, DOC_PARITY_REGISTRY.length, 'docParityRegistry ids are unique');

// World/core rows plus every value-free source-pin row, in registry order.
const parityCase = (caseName: string): [caseName: string, run: () => void] => {
  const entryId = caseName.slice('doc parity: '.length);
  const entry = DOC_PARITY_REGISTRY.find((candidate) => candidate.id === entryId);
  if (!entry) throw new Error(`registry entry ${entryId} is not in the world/core guide domain`);
  const pure = PURE_PINS[entryId];
  const check = ENGINE_CHECKS[entryId];
  if (!pure && !check) throw new Error(`registry entry ${entryId} is not owned by the world/core guide domain`);

  return [caseName, () => {
    const doc = source(entry.doc);
    for (const pattern of entry.patterns ?? []) {
      assert.match(doc, pattern, `${entry.id}: ${entry.doc} must match ${pattern}`);
    }
    for (const literal of entry.includes ?? []) {
      assert.ok(doc.includes(literal), `${entry.id}: ${entry.doc} must include ${JSON.stringify(literal)}`);
    }
    if (pure) {
      runPureCheck(doc, pure);
      return;
    }
    assert.ok(check, `registry entry ${entry.id} has an engine check`);
    check!(doc);
  }];
};

// One literal table row per world/core guide row owned by this file, in registry order.
const CASES: Array<[caseName: string, run: () => void]> = [
  parityCase('doc parity: office-dossier-matrix'),
  parityCase('doc parity: office-operations-definition'),
  parityCase('doc parity: combat-cover-flanking'),
  parityCase('doc parity: arena-skill-point-cadence'),
  parityCase('doc parity: slave-appraisal-rounding'),
  parityCase('doc parity: pragmatic-tithe-rate'),
  parityCase('doc parity: divus-cost-ladder'),
  parityCase('doc parity: tribute-and-garrison-upkeep'),
  parityCase('doc parity: chronicle-taxonomy'),
  parityCase('doc parity: beast-interrogation-debt'),
  parityCase('doc parity: swarm-agenda-alias-and-cap'),
  parityCase('doc parity: peststurm-arena-fervor'),
  parityCase('doc parity: cloned-beast-resale-cap'),
  parityCase('doc parity: markus-chancery-due'),
  parityCase('doc parity: census-tributum-and-classes'),
  parityCase('doc parity: census-office-class-gates'),
  parityCase('doc parity: damnatio-cost-and-exposure'),
  parityCase('doc parity: http-admission-limits'),
  parityCase('doc parity: living-world-container-limits'),
  parityCase('doc parity: living-world-stage-gates'),
  parityCase('doc parity: alliance-offer-costs'),
  parityCase('doc parity: ludus-magni-laurels'),
  parityCase('doc parity: ludus-magni-board-hooks'),
  parityCase('doc parity: ludus-magni-save-safety'),
  parityCase('doc parity: arena-real-time-strike-timing'),
  parityCase('doc parity: arena-fight-plan-ui'),
  parityCase('doc parity: arena-director-camera'),
  parityCase('doc parity: arena-blood-pool'),
  parityCase('doc parity: arena-crowd-atmosphere'),
  parityCase('doc parity: arena-imperial-inset'),
  parityCase('doc parity: arena-mob-momentum-ui'),
  parityCase('doc parity: arena-callings-boon-wiring'),
  parityCase('doc parity: slave-identity-allocation-and-dedupe'),
  parityCase('doc parity: office-practica-cross-links'),
  parityCase('doc parity: world3d-office-dossier-wiring'),
  parityCase('doc parity: wave-17-cross-links'),
  parityCase('doc parity: wave-18-cross-links'),
  parityCase('doc parity: undertaker-bleed-cap'),
  parityCase('doc parity: enslavement-psych-state'),
  parityCase('doc parity: wave-19-cross-links'),
  parityCase('doc parity: slave-grain-yield'),
  parityCase('doc parity: slave-grain-market'),
  parityCase('doc parity: slave-grain-ui-wiring'),
  parityCase('doc parity: wave-20-cross-links'),
  parityCase('doc parity: slave-ration-policy'),
  parityCase('doc parity: slave-discipline-idempotence'),
  parityCase('doc parity: slave-roster-food-detail'),
  parityCase('doc parity: wave-21-cross-links'),
  parityCase('doc parity: eugenics-gene-vat-wave22'),
  parityCase('doc parity: torture-aether-coil-wave24'),
  parityCase('doc parity: envoy-letter-tones'),
  parityCase('doc parity: arena-iteration-4-fallen-and-training'),
  parityCase('doc parity: wave-26-cross-links'),
  parityCase('doc parity: wave-29-cross-links'),
  parityCase('doc parity: arena-laurel-shower'),
  parityCase('doc parity: arena-wave32-demand-brackets'),
  parityCase('doc parity: arena-crowd-arms'),
  parityCase('doc parity: wave-34-cross-links'),
  parityCase('doc parity: arena-race-careers'),
  parityCase('doc parity: wave-38-cross-links'),
  parityCase('doc parity: constitutional-core-intercessio'),
  parityCase('doc parity: constitutional-core-quorum'),
  parityCase('doc parity: constitutional-core-provocatio'),
  parityCase('doc parity: corridor-ledger'),
  parityCase('doc parity: arena-cursus-championship'),
  parityCase('doc parity: arena-stewards-inquiry'),
  parityCase('doc parity: arena-wave43-strains-humiliations'),
  parityCase('doc parity: arena-menagerie-keep-it-simple'),
  parityCase('doc parity: war-table-pair-standing'),
  parityCase('doc parity: arena-autofocus'),
  parityCase('doc parity: living-world-favor-called'),
];

test('docParityWorld.test.ts — 71 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'docParityWorld.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
