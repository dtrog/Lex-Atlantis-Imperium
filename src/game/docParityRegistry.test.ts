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
import { BOUT_PURSES, BOUT_TITLES } from './combatEngine';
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
import type { Slave } from './types';

const source = (rel: string): string => readFileSync(join(process.cwd(), rel), 'utf8');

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
