// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 211 — the Zersetzung twice-a-cycle cap is symmetric. The office path
 * (`applyZersetzung`) and the school path (`resolveZersetzung`) read the one
 * shared `zersetzungRecords` ledger, so a target worked twice this cycle — by
 * either path, or one from each — is left alone by both until the next cycle.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { enrollInJungen } from './jungenEngine';
import { applyZersetzung } from './propagandaEngine';
import {
  resolveZersetzung,
  ZERSETZUNG_TARGET_CYCLE_CAP,
  zersetzungAttemptsThisCycle,
} from './zersetzungResolver';
import type { CampaignState, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

function heir(id: string, name: string): DynastyHeir {
  return {
    id,
    name,
    gender: 'male',
    stats: { might: 8, agility: 6, intellect: 10, charisma: 5, cunning: 6, resilience: 4 },
    generation: 2,
    bornCycle: 1,
    ageCycles: 4,
    parentSpouseName: 'Livia Vex',
    inheritedTraitIds: [],
    potentialStats: {},
    doctrineFocus: 'Intrigue',
    isDesignatedHeir: false,
    tutoringLevel: 0,
    affinity: 40,
    politicalStance: 'Shadow Intrigue',
    autonomyMood: 'Harmonious',
    willingToJoinMission: true,
    psyche: 100,
  };
}

/**
 * Cycle 7, Speculator office, one graduated Junge (heir_j) and one citizen
 * (agent_a) so both the office and the school can strike the same mind.
 */
function fixture(): CampaignState {
  const base = createInitialCampaign(PROFILE);
  const donor = (Array.isArray(base.autonomousAgents) ? base.autonomousAgents : [])[0];
  const agent = (id: string, name: string, psyche: number, loyalty: number) => ({ ...donor, id, name, psyche, loyalty });
  let c: CampaignState = {
    ...base,
    cycle: 7,
    dinarii: 1000,
    currentOfficeId: 'speculator',
    autonomousAgents: [agent('agent_a', 'Aulus Testa', 100, 60)],
    dynasty: { ...base.dynasty, spouseAgentId: null, heirs: [heir('heir_j', 'Octavius Vex')] },
    propagandaBelief: { trust: 0, fear: 0, resentment: 0 },
    zersetzungRecords: [],
  };
  const enrolled = enrollInJungen(c, 'heir_j');
  assert.equal(enrolled.ok, true, 'fixture enrolment');
  c = enrolled.state;
  c = {
    ...c,
    dynasty: {
      ...c.dynasty,
      heirs: c.dynasty.heirs.map((h) =>
        h.id === 'heir_j' ? { ...h, jungen: { ...h.jungen!, graduated: true, trainingCycles: 4 } } : h,
      ),
    },
  };
  return c;
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the cap is the one shared constant for both paths', () => {
    assert.equal(ZERSETZUNG_TARGET_CYCLE_CAP, 2);
  }],
  ['two office strikes close the target to the school: a third strike from the school is refused', () => {
    const c = fixture();
    const r1 = applyZersetzung(c, 'agent_a', 'agent', 'simple_sabotage');
    assert.equal(r1.ok, true, r1.message);
    const r2 = applyZersetzung(r1.state, 'agent_a', 'agent', 'simple_sabotage');
    assert.equal(r2.ok, true, r2.message);
    assert.equal(zersetzungAttemptsThisCycle(r2.state, 'agent_a', 7), 2, 'the shared ledger reads two');
    const j = resolveZersetzung(r2.state, 'heir_j', 'agent_a', 'simple_sabotage', { unit: 0.01 });
    assert.equal(j.ok, false, 'the school refuses once the office worked the target twice');
    assert.match(j.message, /2 times this cycle/);
    assert.equal(j.state, r2.state, 'the refusal returns the state by reference');
  }],
  ['two landed school strikes close the target to the office: a third strike from the office is refused', () => {
    const c = fixture();
    const j1 = resolveZersetzung(c, 'heir_j', 'agent_a', 'simple_sabotage', { unit: 0.01 });
    assert.equal(j1.ok, true, j1.message);
    assert.equal(j1.outcome?.success, true);
    const j2 = resolveZersetzung(j1.state, 'heir_j', 'agent_a', 'simple_sabotage', { unit: 0.01 });
    assert.equal(j2.ok, true, j2.message);
    assert.equal(j2.outcome?.success, true);
    assert.equal(zersetzungAttemptsThisCycle(j2.state, 'agent_a', 7), 2, 'two landed school strikes on the shared ledger');
    const r = applyZersetzung(j2.state, 'agent_a', 'agent', 'simple_sabotage');
    assert.equal(r.ok, false, 'the office refuses once the school worked the target twice');
    assert.match(r.message, /2 times this cycle/);
    assert.equal(r.state, j2.state, 'the refusal returns the state by reference');
  }],
  ['one office strike and one landed school strike together reach the shared cap', () => {
    const c = fixture();
    const r1 = applyZersetzung(c, 'agent_a', 'agent', 'simple_sabotage');
    assert.equal(r1.ok, true, r1.message);
    const j1 = resolveZersetzung(r1.state, 'heir_j', 'agent_a', 'simple_sabotage', { unit: 0.01 });
    assert.equal(j1.ok, true, j1.message);
    assert.equal(j1.outcome?.attemptsBefore, 1, 'the school saw the one office strike before landing');
    assert.equal(zersetzungAttemptsThisCycle(j1.state, 'agent_a', 7), 2, 'office + school = 2');
    assert.equal(applyZersetzung(j1.state, 'agent_a', 'agent', 'simple_sabotage').ok, false, 'a third from the office is refused');
    assert.equal(resolveZersetzung(j1.state, 'heir_j', 'agent_a', 'simple_sabotage', { unit: 0.01 }).ok, false, 'a third from the school is refused');
  }],
  ['the cap is per target and per cycle: the next cycle reopens the target to both paths', () => {
    const c = fixture();
    const r1 = applyZersetzung(c, 'agent_a', 'agent', 'simple_sabotage');
    const r2 = applyZersetzung(r1.state, 'agent_a', 'agent', 'simple_sabotage');
    assert.equal(resolveZersetzung(r2.state, 'heir_j', 'agent_a', 'simple_sabotage', { unit: 0.01 }).ok, false, 'cycle 7 is spent');
    const next = { ...r2.state, cycle: 8 };
    const fresh = resolveZersetzung(next, 'heir_j', 'agent_a', 'simple_sabotage', { unit: 0.01 });
    assert.equal(fresh.ok, true, fresh.message);
    assert.equal(fresh.outcome?.attemptsBefore, 0, 'cycle 8 resets the target for the school');
    assert.equal(applyZersetzung(next, 'agent_a', 'agent', 'simple_sabotage').ok, true, 'cycle 8 reopens the target for the office too');
  }],
  ['a slipped school attempt still spends one of the two attempts without reaching the ledger', () => {
    const c = fixture();
    const j1 = resolveZersetzung(c, 'heir_j', 'agent_a', 'simple_sabotage', { unit: 0.99 });
    assert.equal(j1.ok, true, j1.message);
    assert.equal(j1.outcome?.success, false, 'the forced roll slips');
    assert.equal(zersetzungAttemptsThisCycle(j1.state, 'agent_a', 7), 1, 'the slip spends an attempt');
    assert.equal(j1.state.zersetzungRecords.length, 0, 'a slip never reaches the shared ledger');
    const r = applyZersetzung(j1.state, 'agent_a', 'agent', 'simple_sabotage');
    assert.equal(r.ok, true, r.message);
    const r2 = applyZersetzung(r.state, 'agent_a', 'agent', 'simple_sabotage');
    assert.equal(r2.ok, true, r2.message);
    assert.equal(resolveZersetzung(r2.state, 'heir_j', 'agent_a', 'simple_sabotage', { unit: 0.01 }).ok, false, 'one slip + two office strikes reach the cap');
  }],
];

test('zersetzungSymmetricCap211.test.ts — ' + CASES.length + ' cases', async () => {
  const failures: Array<{ caseName: string; error: unknown }> = [];
  for (const [caseName, run] of CASES) {
    try {
      await run();
    } catch (error) {
      failures.push({ caseName, error });
    }
  }
  if (failures.length === 0) return;
  const text = failures.map(({ caseName, error }) => {
    const message = error instanceof Error ? error.message : String(error);
    return '  - ' + caseName + ': ' + message;
  });
  throw new Error(
    failures.length + ' of ' + CASES.length + ' case(s) failed in zersetzungSymmetricCap211.test.ts:' + String.fromCharCode(10) + text.join(String.fromCharCode(10)),
    { cause: failures.map(({ error }) => error) },
  );
});

