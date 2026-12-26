// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { enrollInJungen, heirJungenDarkness } from './jungenEngine';
import { heirJungenHeat } from './jungenMissionBoard';
import { hashUnit } from './madchenKeeper';
import { moodForGrievance } from './spouseDynamics';
import { ZERSETZUNG_TECHNIQUES, zersetzungPsycheHit } from './propagandaEngine';
import {
  WALKING_GHOST_ACTIVITY,
  WALKING_GHOST_DISORDER,
  ZERSETZUNG_GANG_EROSION_MULTIPLIER,
  ZERSETZUNG_ROUND_TABLE,
  ZERSETZUNG_ROUND_TECHNIQUES,
  ZERSETZUNG_TARGET_CYCLE_CAP,
  isWalkingGhost,
  resolveZersetzung,
  zersetzungAttemptsThisCycle,
  zersetzungHumiliationOf,
  type ZersetzungRoundResult,
} from './zersetzungResolver';
import type { BeastCompanion, CampaignState, DynastyHeir, ZersetzungRecord } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

function heir(id: string, name: string, overrides: Partial<DynastyHeir> = {}): DynastyHeir {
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
    ...overrides,
  };
}

function pet(id: string, name: string): BeastCompanion {
  return {
    id,
    name,
    species: 'Hound',
    origin: 'Pet',
    summary: '',
    costDinarii: 10,
    tamed: true,
    loyalty: 60,
    stats: { maxHp: 20, attack: 5, armor: 2, moveRange: 3 },
    abilityId: 'bite',
  };
}

/**
 * House Vex at cycle 7: three enrolled Jungen (heir_j and his gang brother
 * heir_g; heir_h is enrolled but NOT in the gang), one unenrolled sibling
 * (heir_sib), four citizens incl. a low-psyche target and the consort's agent.
 */
function fixture(): CampaignState {
  const base = createInitialCampaign(PROFILE);
  const donor = (Array.isArray(base.autonomousAgents) ? base.autonomousAgents : [])[0];
  const agent = (id: string, name: string, psyche: number, loyalty: number) => ({
    ...donor,
    id,
    name,
    psyche,
    loyalty,
  });
  const make = (): CampaignState => ({
    ...base,
    cycle: 7,
    dinarii: 500,
    autonomousAgents: [
      agent('agent_a', 'Aulus Testa', 100, 60),
      agent('agent_b', 'Bora Testa', 100, 60),
      agent('agent_low', 'Caius Fragilis', 10, 60),
      agent('agent_livia', 'Livia Vex', 100, 60),
    ],
    pets: [pet('pet_p', 'Brutus')],
    dynasty: {
      ...base.dynasty,
      spouseName: 'Livia Vex',
      spouseAgentId: 'agent_livia',
      heirs: [
        heir('heir_j', 'Octavius Vex'),
        heir('heir_g', 'Titus Vex'),
        heir('heir_h', 'Gaius Vex'),
        heir('heir_sib', 'Marcellus Vex', { psyche: 20 }),
      ],
    },
    spouseState: {
      mood: moodForGrievance(20),
      grievance: 20,
      demand: null,
      abuseHousehold: false,
      substanceAbuse: false,
      committedToAsylum: false,
      runaway: false,
      lastStepCycle: 7,
    },
    propagandaBelief: { trust: 0, fear: 0, resentment: 0 },
    zersetzungRecords: [],
  });
  let c = make();
  for (const id of ['heir_j', 'heir_g', 'heir_h']) {
    const res = enrollInJungen(c, id);
    assert.equal(res.ok, true, 'fixture enrolment ' + id);
    c = res.state;
  }
  // Wave 120 — the resolver now gates rank itself (F9): the three enrolled heirs
  // are graduated Elites. The non-graduate refusal has its own case in the 120 suite.
  const graduatedHeirs = c.dynasty.heirs.map((h) =>
    h.jungen?.enrolled ? { ...h, jungen: { ...h.jungen, graduated: true, trainingCycles: 4 } } : h,
  );
  // heir_j's gang is heir_g only — heir_h is enrolled but never called in.
  return {
    ...c,
    dinarii: 500,
    dynasty: {
      ...c.dynasty,
      heirs: graduatedHeirs.map((h) =>
        h.id === 'heir_j' ? { ...h, jungen: { ...h.jungen!, gang: ['heir_g'] } } : h,
      ),
    },
  };
}

function jungenHeir(c: CampaignState, id = 'heir_j'): DynastyHeir {
  const h = c.dynasty.heirs.find((x) => x.id === id);
  assert.ok(h, 'heir ' + id + ' exists');
  return h;
}

function seedRecord(targetId: string, techniqueId: string, index: number): ZersetzungRecord {
  return {
    id: `seed_${targetId}_${techniqueId}_${index}`,
    techniqueId,
    techniqueName: ZERSETZUNG_ROUND_TABLE[techniqueId]?.name ?? techniqueId,
    targetId,
    targetKind: 'agent',
    targetName: 'Seed Target',
    cycle: 6,
    summary: 'seeded by the test',
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['table: all eleven techniques carry their own chance, humiliation, influence, beliefErosion — and the office\'s cost and psyche hit', () => {
    assert.equal(ZERSETZUNG_ROUND_TECHNIQUES.length, 11);
    assert.equal(ZERSETZUNG_ROUND_TECHNIQUES.length, ZERSETZUNG_TECHNIQUES.length);
    for (const def of ZERSETZUNG_TECHNIQUES) {
      const row = ZERSETZUNG_ROUND_TABLE[def.id];
      assert.ok(row, 'row for ' + def.id);
      assert.equal(row.cost, def.costDinarii, 'cost joins the office table: ' + def.id);
      assert.equal(row.psycheHit, zersetzungPsycheHit(def.id), 'psyche hit joins the office table: ' + def.id);
      assert.equal(row.name, def.name);
      assert.ok(row.chance > 0 && row.chance < 1, 'chance in (0,1) for ' + def.id);
      assert.ok(row.humiliation > 0, 'humiliation for ' + def.id);
      assert.ok(row.influence > 0, 'influence for ' + def.id);
      assert.ok(row.beliefErosion > 0, 'belief erosion for ' + def.id);
      assert.ok(Object.keys(row.belief).length > 0, 'city belief move for ' + def.id);
      assert.notEqual(row.psycheHit, 40, 'the flat −40 is gone for ' + def.id);
    }
    assert.ok(new Set(ZERSETZUNG_ROUND_TECHNIQUES.map((r) => r.psycheHit)).size > 5, 'psyche hits differ');
    assert.ok(new Set(ZERSETZUNG_ROUND_TECHNIQUES.map((r) => r.humiliation)).size > 5, 'humiliation differs');
    assert.ok(new Set(ZERSETZUNG_ROUND_TECHNIQUES.map((r) => r.chance)).size > 5, 'chance differs');
  }],
  ['a landed simple_sabotage takes 8 psyche, not 40: cost, humiliation, loyalty, belief, rite and ledger all follow the one table', () => {
    const c = fixture();
    const r = resolveZersetzung(c, 'heir_j', 'agent_a', 'simple_sabotage', { unit: 0.01 });
    assert.equal(r.ok, true);
    const o = r.outcome!;
    assert.equal(o.success, true);
    assert.equal(o.cost, 45);
    assert.equal(r.state.dinarii, 455, 'the technique\'s own cost is charged');
    assert.equal(o.psycheBefore, 100);
    assert.equal(o.psycheAfter, 92, '100 − simple_sabotage hit 8, not −40');
    assert.equal(o.humiliationAfter, 6);
    assert.equal(o.influenceBefore, 60);
    assert.equal(o.influenceAfter, 54, 'loyalty falls by the technique\'s influence');
    const a = r.state.autonomousAgents.find((x) => x.id === 'agent_a')!;
    assert.equal(a.psyche, 92);
    assert.equal(a.loyalty, 54);
    assert.equal(a.disorder, null, '92 psyche reads no disorder');
    assert.deepEqual(r.state.propagandaBelief, { trust: -1, fear: 0, resentment: 0 }, 'simple sabotage moves trust only');
    assert.deepEqual(o.cityBeliefBefore, { trust: 0, fear: 0, resentment: 0 });
    const j = jungenHeir(r.state);
    assert.equal(heirJungenDarkness(j), 28, '10 strike + 18 auto-sealed rite');
    assert.equal(o.darknessDelta, 28);
    assert.equal(heirJungenHeat(j), 8);
    assert.equal(o.heatDelta, 8);
    assert.equal(o.riteSealed, true);
    assert.equal(j.jungen!.mindRites?.zersetzung?.sealed, true);
    assert.equal(j.jungen!.mindRites?.zersetzung?.targetId, 'agent_a');
    assert.equal(j.jungen!.mindRites?.zersetzung?.beliefErosion, 8);
    assert.equal(j.jungen!.firstDemolitionCycle, 7);
    assert.equal(j.jungen!.lastStrikeCycle?.agent_a, 7);
    const rec = r.state.zersetzungRecords[0];
    assert.equal(rec.techniqueId, 'simple_sabotage');
    assert.equal(rec.techniqueName, 'Simple Sabotage');
    assert.equal(rec.targetId, 'agent_a');
    assert.equal(rec.targetKind, 'agent');
    assert.equal(rec.targetName, 'Aulus Testa');
    assert.equal(rec.cycle, 7);
    assert.ok(r.state.deeds.some((d) => d.kind === 'zersetzung'), 'the zersetzung deed books');
    const strike = j.jungen!.operations!.find((op) => op.kind === 'strike' && op.method === 'zersetzung');
    assert.ok(strike, 'a strike operation record is written');
    assert.equal(strike!.targetId, 'agent_a');
    assert.equal(strike!.success, true);
    assert.equal(strike!.heatDelta, 8);
    assert.ok(strike!.detail?.includes('Simple Sabotage'), 'the technique is named in the operation record');
  }],
  ['time_is_a_circle takes 30 psyche and 28 humiliation; intimidation takes 10 and 8 — no flat cut', () => {
    const c = fixture();
    const r = resolveZersetzung(c, 'heir_j', 'agent_b', 'time_is_a_circle', { unit: 0.01 });
    assert.equal(r.ok, true);
    const o = r.outcome!;
    assert.equal(o.success, true);
    assert.equal(o.chance, 0.52);
    assert.equal(o.psycheAfter, 70);
    assert.equal(o.humiliationAfter, 28);
    assert.equal(o.influenceAfter, 48);
    assert.deepEqual(r.state.propagandaBelief, { trust: 0, fear: 1, resentment: 2 });
    assert.equal(r.state.autonomousAgents.find((x) => x.id === 'agent_b')!.disorder, null);
    const c2 = fixture();
    const r2 = resolveZersetzung(c2, 'heir_j', 'agent_b', 'intimidation', { unit: 0.01 });
    assert.equal(r2.ok, true);
    assert.equal(r2.outcome!.psycheAfter, 90);
    assert.equal(r2.outcome!.humiliationAfter, 8);
    assert.equal(r2.outcome!.influenceAfter, 52);
    assert.deepEqual(r2.state.propagandaBelief, { trust: 0, fear: 2, resentment: 0 });
  }],
  ['a slip: the coin is spent, heat +6, nothing else moves — no psyche, no record, no rite, no deed', () => {
    const c = fixture();
    const r = resolveZersetzung(c, 'heir_j', 'agent_a', 'time_is_a_circle', { unit: 0.99 });
    assert.equal(r.ok, true);
    const o = r.outcome!;
    assert.equal(o.success, false);
    assert.equal(o.psycheAfter, 100);
    assert.equal(o.psycheBefore, 100);
    assert.equal(o.humiliationAfter, 0);
    assert.equal(o.riteSealed, false);
    assert.equal(o.beliefErosion, 0);
    assert.equal(r.state.dinarii, 500 - 85, 'the cost is spent on the attempt');
    assert.equal(r.state.zersetzungRecords.length, 0);
    assert.equal(r.state.deeds.filter((d) => d.kind === 'zersetzung').length, 0);
    assert.equal(r.state.autonomousAgents.find((x) => x.id === 'agent_a')!.psyche, 100);
    const j = jungenHeir(r.state);
    assert.equal(heirJungenHeat(j), 6);
    assert.equal(o.heatDelta, 6);
    assert.equal(heirJungenDarkness(j), 0);
    assert.equal(j.jungen!.mindRites?.zersetzung, undefined, 'no rite seals on a slip');
    assert.equal(zersetzungAttemptsThisCycle(r.state, 'agent_a'), 1, 'a slip still spends an attempt');
    const strike = j.jungen!.operations!.find((op) => op.kind === 'strike');
    assert.ok(strike && strike.success === false && strike.targetId === 'agent_a');
    assert.deepEqual(r.state.propagandaBelief, { trust: 0, fear: 0, resentment: 0 }, 'a slip leaves belief untouched');
    assert.equal(r.state.spouseState?.grievance, 20, 'a slip leaves the consort\'s grievance untouched');
  }],
  ['humiliation is read off the shared zersetzungRecords ledger and capped at 100', () => {
    const c = fixture();
    assert.equal(zersetzungHumiliationOf(c, 'agent_a'), 0);
    const seeded: CampaignState = {
      ...c,
      zersetzungRecords: [
        seedRecord('agent_a', 'character_assassination', 0),
        seedRecord('agent_a', 'character_assassination', 1),
        seedRecord('agent_a', 'time_is_a_circle', 2),
        seedRecord('agent_a', 'dead_bird', 3),
        seedRecord('agent_b', 'intimidation', 4),
      ],
    };
    assert.equal(zersetzungHumiliationOf(seeded, 'agent_a'), 100, '30+30+28+20 caps at 100');
    assert.equal(zersetzungHumiliationOf(seeded, 'agent_b'), 8, 'other targets are untouched');
    const twoOnly = { ...c, zersetzungRecords: [seedRecord('agent_a', 'time_is_a_circle', 0), seedRecord('agent_a', 'time_is_a_circle', 1)] };
    assert.equal(zersetzungHumiliationOf(twoOnly, 'agent_a'), 56);
  }],
  ['humiliation 100 + psyche 0 leaves a walking ghost in the street — not in the Asylum', () => {
    const c = fixture();
    const seeded: CampaignState = {
      ...c,
      zersetzungRecords: [
        seedRecord('agent_low', 'character_assassination', 0),
        seedRecord('agent_low', 'time_is_a_circle', 1),
        seedRecord('agent_low', 'social_isolation', 2),
      ],
    };
    assert.equal(zersetzungHumiliationOf(seeded, 'agent_low'), 74);
    assert.equal(isWalkingGhost(seeded, 'agent_low'), false, 'still acting at psyche 10');
    const r = resolveZersetzung(seeded, 'heir_j', 'agent_low', 'time_is_a_circle', { unit: 0.01 });
    assert.equal(r.ok, true);
    const o = r.outcome!;
    assert.equal(o.success, true);
    assert.equal(o.psycheAfter, 0);
    assert.equal(o.humiliationAfter, 100, '74 + 28, capped');
    assert.equal(o.ghost, true);
    assert.equal(o.removed, false);
    assert.equal(o.committed, false);
    const ghost = r.state.autonomousAgents.find((x) => x.id === 'agent_low');
    assert.ok(ghost, 'the walking ghost stays on the roster');
    assert.equal(ghost!.psyche, 0);
    assert.equal(ghost!.disorder, WALKING_GHOST_DISORDER);
    assert.equal(ghost!.currentActivity, WALKING_GHOST_ACTIVITY);
    assert.equal(ghost!.loyalty, 48, 'loyalty fell by the technique influence (60 − 12)');
    assert.equal(isWalkingGhost(r.state, 'agent_low'), true);
    assert.ok(!r.state.asylumInmates.some((i) => i.originId === 'agent_low'), 'not committed to the Asylum');
    assert.ok(!(r.state.remains ?? []).some((m) => m.name === 'Caius Fragilis'), 'no remains: he lives');
    const again = resolveZersetzung(r.state, 'heir_j', 'agent_low', 'simple_sabotage', { unit: 0.01 });
    assert.equal(again.ok, false);
    assert.match(again.message, /walking ghost/);
    assert.equal(again.state, r.state, 'a ghost is refused with the state untouched');
  }],
  ['psyche 0 with humiliation below 100 commits the broken mind to the Asylum', () => {
    const c = fixture();
    const r = resolveZersetzung(c, 'heir_j', 'agent_low', 'intimidation', { unit: 0.01 });
    assert.equal(r.ok, true);
    const o = r.outcome!;
    assert.equal(o.success, true);
    assert.equal(o.psycheAfter, 0, '10 − 10');
    assert.equal(o.humiliationAfter, 8);
    assert.equal(o.ghost, false);
    assert.equal(o.removed, true);
    assert.equal(o.committed, true);
    assert.ok(!r.state.autonomousAgents.some((x) => x.id === 'agent_low'), 'removed from the roster');
    assert.ok((r.state.remains ?? []).some((m) => m.name === 'Caius Fragilis' && m.kind === 'citizen'), 'remains recorded');
    const inmate = r.state.asylumInmates.find((i) => i.originId === 'agent_low');
    assert.ok(inmate, 'asylum inmate recorded');
    assert.equal(inmate!.originKind, 'citizen');
    assert.equal(inmate!.psyche, 0);
    assert.equal(inmate!.disorder, 'Zersetzung trauma');
    assert.equal(inmate!.committedCycle, 7);
    assert.equal(isWalkingGhost(r.state, 'agent_low'), false, 'the Asylum is not a ghost in the street');
    assert.equal(r.state.zersetzungRecords[0].summary.includes('Asylum'), true);
  }],
  ['an heir target: the technique\'s own psyche hit and influence move the sibling; at 0 he is committed with his snapshot', () => {
    const c = fixture();
    const r = resolveZersetzung(c, 'heir_j', 'heir_sib', 'time_is_a_circle', { unit: 0.01 });
    assert.equal(r.ok, true);
    const o = r.outcome!;
    assert.equal(o.targetKind, 'heir');
    assert.equal(o.psycheBefore, 20);
    assert.equal(o.psycheAfter, 0, '20 − 30');
    assert.equal(o.removed, true);
    assert.equal(o.committed, true);
    assert.ok(!r.state.dynasty.heirs.some((h) => h.id === 'heir_sib'), 'the broken heir leaves the dynasty');
    const inmate = r.state.asylumInmates.find((i) => i.originId === 'heir_sib');
    assert.ok(inmate, 'asylum inmate recorded for the heir');
    assert.equal(inmate!.originKind, 'heir');
    assert.ok(inmate!.heirSnapshot, 'the heir snapshot rides the asylum record');
    assert.equal(r.state.zersetzungRecords[0].targetKind, 'heir');
    const c2 = fixture();
    const r2 = resolveZersetzung(c2, 'heir_j', 'heir_sib', 'intimidation', { unit: 0.01 });
    assert.equal(r2.ok, true);
    assert.equal(r2.outcome!.psycheAfter, 10);
    const sib = r2.state.dynasty.heirs.find((h) => h.id === 'heir_sib')!;
    assert.equal(sib.psyche, 10);
    assert.equal(sib.affinity, 40 - 8, 'affinity falls by the technique influence');
    assert.equal(sib.disorder, 'Mental breakdown');
    assert.equal(isWalkingGhost(r2.state, 'heir_sib'), false);
  }],
  ['per-target cycle cap: two attempts across the whole school per cycle, then the mark is left in peace', () => {
    assert.equal(ZERSETZUNG_TARGET_CYCLE_CAP, 2);
    const c = fixture();
    const first = resolveZersetzung(c, 'heir_j', 'agent_a', 'simple_sabotage', { unit: 0.01 });
    assert.equal(first.ok, true);
    assert.equal(first.outcome!.attemptsBefore, 0);
    assert.equal(zersetzungAttemptsThisCycle(first.state, 'agent_a'), 1);
    // a brother of the school spends the second attempt — the cap is the school's, not one heir's
    const second = resolveZersetzung(first.state, 'heir_g', 'agent_a', 'simple_sabotage', { unit: 0.99 });
    assert.equal(second.ok, true);
    assert.equal(second.outcome!.attemptsBefore, 1);
    assert.equal(second.outcome!.success, false);
    assert.equal(zersetzungAttemptsThisCycle(second.state, 'agent_a'), 2);
    const third = resolveZersetzung(second.state, 'heir_j', 'agent_a', 'simple_sabotage', { unit: 0.01 });
    assert.equal(third.ok, false);
    assert.match(third.message, /2 times this cycle/);
    assert.equal(third.outcome, undefined);
    assert.equal(third.state, second.state, 'a capped target is refused with the state untouched');
    // another target is still fair game this cycle
    const other = resolveZersetzung(second.state, 'heir_j', 'agent_b', 'simple_sabotage', { unit: 0.01 });
    assert.equal(other.ok, true);
    assert.equal(other.outcome!.attemptsBefore, 0);
    // the next cycle resets the count
    const nextCycle: CampaignState = { ...third.state, cycle: 8 };
    assert.equal(zersetzungAttemptsThisCycle(nextCycle, 'agent_a'), 0);
    const fourth = resolveZersetzung(nextCycle, 'heir_j', 'agent_a', 'simple_sabotage', { unit: 0.01 });
    assert.equal(fourth.ok, true);
    assert.equal(fourth.outcome!.attemptsBefore, 0);
  }],
  ['the gang: a brother in heir.jungen.gang adds +2 turns, +25% belief erosion and takes a share of the darkness', () => {
    assert.equal(ZERSETZUNG_GANG_EROSION_MULTIPLIER, 1.25);
    const solo = resolveZersetzung(fixture(), 'heir_j', 'agent_a', 'intimidation', { unit: 0.01 });
    assert.equal(solo.outcome!.beliefErosion, 10);
    assert.equal(solo.outcome!.gangTurns, 0);
    assert.equal(solo.outcome!.gangDarkness, 0);
    assert.equal(solo.outcome!.gangBrotherId, null);
    const c = fixture();
    const r = resolveZersetzung(c, 'heir_j', 'agent_a', 'intimidation', { unit: 0.01, gangBrotherId: 'heir_g' });
    assert.equal(r.ok, true);
    const o = r.outcome!;
    assert.equal(o.success, true);
    assert.equal(o.gangBrotherId, 'heir_g');
    assert.equal(o.gangTurns, 2);
    assert.equal(o.beliefErosion, 13, 'round(10 × 1.25)');
    assert.equal(jungenHeir(r.state, 'heir_j').jungen!.mindRites?.zersetzung?.beliefErosion, 13);
    assert.equal(heirJungenDarkness(jungenHeir(r.state, 'heir_j')), 28);
    assert.equal(o.darknessDelta, 28, 'the striker keeps the full strike reward plus the auto-sealed rite');
    assert.equal(o.gangDarkness, 3, 'Wave 120 F8: a quarter of the strike own 10 reward, read before the auto-rite, rounded');
    assert.equal(heirJungenDarkness(jungenHeir(r.state, 'heir_g')), 3, 'the brother takes his share of what the strike itself awarded');
    assert.equal(heirJungenDarkness(jungenHeir(r.state, 'heir_h')), 0, 'an uncalled brother gets nothing');
    assert.match(r.message, /stood with him/);
    // a brother not in the gang is refused before any coin is spent
    const refused = resolveZersetzung(fixture(), 'heir_j', 'agent_a', 'intimidation', { unit: 0.01, gangBrotherId: 'heir_h' });
    assert.equal(refused.ok, false);
    assert.match(refused.message, /cannot be called/);
    assert.equal(refused.state.dinarii, 500);
    // an unenrolled sibling cannot be called in either
    const outsider = resolveZersetzung(fixture(), 'heir_j', 'agent_a', 'intimidation', { unit: 0.01, gangBrotherId: 'heir_sib' });
    assert.equal(outsider.ok, false);
    // a slip pays the gang nothing
    const slip = resolveZersetzung(c, 'heir_j', 'agent_b', 'intimidation', { unit: 0.99, gangBrotherId: 'heir_g' });
    assert.equal(slip.ok, true);
    assert.equal(slip.outcome!.success, false);
    assert.equal(slip.outcome!.gangDarkness, 0);
    assert.equal(heirJungenDarkness(jungenHeir(slip.state, 'heir_g')), 0);
  }],
  ['belief: the city ledger moves by the technique row, before/after reported on the outcome', () => {
    const c = fixture();
    const r = resolveZersetzung(c, 'heir_j', 'agent_a', 'dead_bird', { unit: 0.01 });
    assert.equal(r.ok, true);
    assert.deepEqual(r.outcome!.cityBeliefBefore, { trust: 0, fear: 0, resentment: 0 });
    assert.deepEqual(r.outcome!.cityBeliefAfter, { trust: 0, fear: 2, resentment: 1 });
    assert.deepEqual(r.state.propagandaBelief, { trust: 0, fear: 2, resentment: 1 });
    assert.equal(r.outcome!.beliefErosion, 14, 'the rite books the technique belief erosion');
    assert.equal(jungenHeir(r.state).jungen!.mindRites?.zersetzung?.beliefErosion, 14);
  }],
  ['refusals: a consort\'s agent, a pet, the Junge himself, an unknown id or technique, an unenrolled heir', () => {
    const c = fixture();
    const cases: Array<[string, ZersetzungRoundResult]> = [
      ['consort', resolveZersetzung(c, 'heir_j', 'agent_livia', 'simple_sabotage', { unit: 0.01 })],
      ['pet', resolveZersetzung(c, 'heir_j', 'pet_p', 'simple_sabotage', { unit: 0.01 })],
      ['self', resolveZersetzung(c, 'heir_j', 'heir_j', 'simple_sabotage', { unit: 0.01 })],
      ['unknown target', resolveZersetzung(c, 'heir_j', 'nobody', 'simple_sabotage', { unit: 0.01 })],
      ['unknown technique', resolveZersetzung(c, 'heir_j', 'agent_a', 'not_a_technique', { unit: 0.01 })],
      ['unenrolled heir', resolveZersetzung(c, 'heir_sib', 'agent_a', 'simple_sabotage', { unit: 0.01 })],
      ['unknown heir', resolveZersetzung(c, 'heir_nope', 'agent_a', 'simple_sabotage', { unit: 0.01 })],
    ];
    for (const [label, res] of cases) {
      assert.equal(res.ok, false, label + ' is refused');
      assert.equal(res.state, c, label + ' leaves the state untouched');
      assert.equal(res.outcome, undefined, label + ' has no outcome');
    }
    assert.match(cases[4][1].message, /Unknown Zersetzung technique/);
    assert.match(cases[5][1].message, /not of the Atlantis Jungen/);
  }],
  ['purse: the technique\'s cost is charged on the attempt; a short purse refuses the attempt', () => {
    const poor: CampaignState = { ...fixture(), dinarii: 40 };
    const refused = resolveZersetzung(poor, 'heir_j', 'agent_a', 'simple_sabotage', { unit: 0.01 });
    assert.equal(refused.ok, false);
    assert.match(refused.message, /needs 45 DA; you have 40/);
    assert.equal(refused.state, poor);
    const exact: CampaignState = { ...fixture(), dinarii: 45 };
    const r = resolveZersetzung(exact, 'heir_j', 'agent_a', 'simple_sabotage', { unit: 0.99 });
    assert.equal(r.ok, true);
    assert.equal(r.outcome!.success, false);
    assert.equal(r.state.dinarii, 0, 'the whole cost is spent on a slipped attempt');
  }],
  ['seeded roll: deterministic hashUnit of cycle|heir|target|zersetzung|technique|attempt index; replay yields the same die', () => {
    const a = resolveZersetzung(fixture(), 'heir_j', 'agent_a', 'simple_sabotage');
    const expected = hashUnit('7|heir_j|agent_a|zersetzung|simple_sabotage|0');
    assert.equal(a.ok, true);
    assert.equal(a.outcome!.roll, expected);
    assert.equal(a.outcome!.success, expected < 0.74);
    const b = resolveZersetzung(fixture(), 'heir_j', 'agent_a', 'simple_sabotage');
    assert.equal(b.outcome!.roll, a.outcome!.roll, 'same state, same die');
    assert.equal(b.outcome!.success, a.outcome!.success);
    const after = resolveZersetzung(a.state, 'heir_j', 'agent_a', 'simple_sabotage');
    assert.equal(after.ok, true, 'the second attempt is allowed (cap 2)');
    assert.equal(after.outcome!.attemptsBefore, 1);
    assert.equal(
      after.outcome!.roll,
      hashUnit('7|heir_j|agent_a|zersetzung|simple_sabotage|1'),
      'the attempt index moves the seed on — no repeat die',
    );
    assert.equal(after.outcome!.roll === a.outcome!.roll && after.outcome!.success === a.outcome!.success, false);
  }],
  ['the logs: a landed strike prepends one ZersetzungRecord and the record log stays at 40 newest', () => {
    const c = fixture();
    const seeded: CampaignState = {
      ...c,
      zersetzungRecords: Array.from({ length: 40 }, (_, i) => seedRecord('agent_b', 'intimidation', i)),
    };
    const r = resolveZersetzung(seeded, 'heir_j', 'agent_a', 'discrediting', { unit: 0.01 });
    assert.equal(r.ok, true);
    assert.equal(r.state.zersetzungRecords.length, 40, 'the log is capped at 40');
    assert.equal(r.state.zersetzungRecords[0].targetId, 'agent_a', 'the newest record is first');
    assert.equal(r.state.zersetzungRecords[0].techniqueId, 'discrediting');
    assert.equal(r.state.zersetzungRecords[0].techniqueName, 'Discrediting');
    assert.ok(!r.state.zersetzungRecords.slice(1).some((x) => x.targetId === 'agent_a'));
    assert.equal(zersetzungAttemptsThisCycle(r.state, 'agent_a'), 1);
  }],
  ['the consort grieves at a landed Zersetzung (+6) and her mood re-reads; a slip leaves her at rest', () => {
    const landed: CampaignState = { ...fixture(), spouseState: { ...fixture().spouseState!, grievance: 20, mood: moodForGrievance(20) } };
    const r = resolveZersetzung(landed, 'heir_j', 'agent_a', 'simple_sabotage', { unit: 0.01 });
    assert.equal(r.ok, true);
    assert.equal(r.state.spouseState?.grievance, 26);
    assert.equal(r.state.spouseState?.mood, moodForGrievance(26));
    const slip = resolveZersetzung(fixture(), 'heir_j', 'agent_a', 'simple_sabotage', { unit: 0.99 });
    assert.equal(slip.state.spouseState?.grievance, 20, 'a slip leaves her grievance untouched');
  }],
  ['isWalkingGhost needs both humiliation 100 and psyche 0', () => {
    const c = fixture();
    assert.equal(isWalkingGhost(c, 'agent_a'), false);
    const humiliatedOnly: CampaignState = {
      ...c,
      zersetzungRecords: [
        seedRecord('agent_a', 'character_assassination', 0),
        seedRecord('agent_a', 'character_assassination', 1),
        seedRecord('agent_a', 'time_is_a_circle', 2),
        seedRecord('agent_a', 'dead_bird', 3),
      ],
    };
    assert.equal(zersetzungHumiliationOf(humiliatedOnly, 'agent_a'), 100);
    assert.equal(isWalkingGhost(humiliatedOnly, 'agent_a'), false, 'psyche still 100 — not a ghost');
    const psycheZero: CampaignState = {
      ...c,
      autonomousAgents: c.autonomousAgents.map((a) => (a.id === 'agent_a' ? { ...a, psyche: 0 } : a)),
    };
    assert.equal(isWalkingGhost(psycheZero, 'agent_a'), false, 'psyche 0 alone is not a ghost either');
    assert.equal(isWalkingGhost(c, 'nobody'), false);
  }],
];

test(`zersetzungResolver.test.ts — ${CASES.length} cases`, async () => {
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
    return '  - ' + caseName + ': ' + message;
  });
  throw new Error(
    failures.length + ' of ' + CASES.length + ' case(s) failed in ' + 'zersetzungResolver.test.ts' + ':\n' + lines.join('\n'),
    { cause: failures.map(({ error }) => error) },
  );
});
