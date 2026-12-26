// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 119 — the Zersetzung duel wired through jungeStrike: method 'zersetzung'
 * branches to resolveZersetzung before the old method table, so each technique
 * prices and rolls itself, two attempts per target per cycle are allowed, a gang
 * brother adds erosion and shares darkness, and humiliation 100 with psyche 0
 * leaves a walking ghost on the roster. Torture keeps its old seed and price.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  enrollInJungen,
  heirJungenDarkness,
  isGraduatedJunge,
  JUNGEN_DARKNESS_RISE,
  JUNGEN_RITE_ORDER,
  performJungenRite,
  sealedJungenRites,
  stepJungenTraining,
} from './jungenEngine';
import type { JungenRiteProof } from './jungenEngine';
import { heirJungenHeat } from './jungenMissionBoard';
import { hashUnit } from './madchenKeeper';
import { moodForGrievance } from './spouseDynamics';
import { psycheDisorder } from './propagandaEngine';
import {
  isWalkingGhost,
  jungenBeliefErosionScale,
  WALKING_GHOST_ACTIVITY,
  WALKING_GHOST_DISORDER,
  ZERSETZUNG_DARKNESS_REWARD,
  ZERSETZUNG_FAIL_HEAT,
  ZERSETZUNG_GANG_DARKNESS_SHARE,
  ZERSETZUNG_GANG_EROSION_MULTIPLIER,
  ZERSETZUNG_GANG_TURNS,
  ZERSETZUNG_HEAT,
  ZERSETZUNG_ROUND_TABLE,
  ZERSETZUNG_ROUND_TECHNIQUES,
  ZERSETZUNG_SPOUSE_GRIEVANCE,
  ZERSETZUNG_TARGET_CYCLE_CAP,
} from './zersetzungResolver';
import { JUNGE_STRIKE_METHOD_TABLE, jungeStrike, jungeTargetList } from './jungeTargetOps';
import type { BeastCompanion, CampaignState, DynastyHeir, ZersetzungRecord } from './types';
const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const heir = (overrides: Partial<DynastyHeir> = {}): DynastyHeir => ({
  id: 'heir_j',
  name: 'Octavius Vex',
  gender: 'male',
  // intellect + cunning = 16, exactly at the Jungen gate.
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
});

function petCompanion(id: string, name: string, origin: 'Pet' | 'Wild Beast'): BeastCompanion {
  return {
    id,
    name,
    species: 'Hound',
    origin,
    summary: '',
    costDinarii: 10,
    tamed: true,
    loyalty: 60,
    stats: { maxHp: 20, attack: 5, armor: 2, moveRange: 3 },
    abilityId: 'bite',
  };
}

/** Two extra named citizens plus a deterministic roll pool (cloned from a base agent). */
function withExtraCitizens(c: CampaignState): CampaignState {
  const base = Array.isArray(c.autonomousAgents) && c.autonomousAgents.length > 0 ? c.autonomousAgents : [];
  const donor = base[0];
  const extras = ['agent_k'].map((id, i) => ({ ...donor, id, name: `Citizen K${i}` }));
  const pool = Array.from({ length: 24 }, (_, i) => ({ ...donor, id: `agent_x${i}`, name: `Citizen X${i}` }));
  return { ...c, autonomousAgents: [...base, ...extras, ...pool] };
}

function withHouse(c: CampaignState): CampaignState {
  return {
    ...c,
    cycle: 7,
    dinarii: 500,
    pets: [petCompanion('pet_p', 'Brutus', 'Pet'), petCompanion('pet_b', 'Fang', 'Wild Beast')],
    activePetId: 'pet_p',
    dynasty: { ...c.dynasty, spouseName: 'Livia Vex', spouseAgentId: 'agent_livia' },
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
    familyPsychiatrist: { hired: true, quality: 60, cycles: 2, treated: [] },
  };
}

/** Enrolled but not yet graduated Junge. */
function enrolledFixture(): { campaign: CampaignState; heirId: string } {
  const h = heir();
  const base = createInitialCampaign(PROFILE);
  const c = withHouse({ ...base, dynasty: { ...base.dynasty, heirs: [h] } });
  const res = enrollInJungen(c, h.id);
  assert.equal(res.ok, true, 'fixture enrolment succeeds');
  return { campaign: { ...res.state, cycle: 7 }, heirId: h.id };
}

/** Graduated Junge (Junge · Elite) through the real enrolment + training gate. */
function eliteFixture(): { campaign: CampaignState; heirId: string } {
  const e = enrolledFixture();
  let s = e.campaign;
  // Wave 118 — each rite must name a real target; the fixture keeps one prisoner and one slave to spend.
  s = {
    ...s,
    prisoners: [
      ...(s.prisoners ?? []),
      {
        id: 'prisoner_rite',
        name: 'Rite Prisoner',
        originNationId: 'lagoon',
        originNationName: 'Lagoon',
        source: 'raid' as const,
        capturedCycle: 1,
        infoValue: 40,
        broken: false,
      },
    ],
    slaves: [
      ...(s.slaves ?? []),
      {
        id: 'slave_rite',
        name: 'Rite Slave',
        gender: 'male' as const,
        origin: 'Market Auction',
        capturedCycle: 1,
        stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
        working: true,
        health: 80,
        workRate: 40,
        rations: 'full' as const,
      },
    ],
  };
  const citizen = s.autonomousAgents[0];
  assert.ok(citizen, 'the fixture has a citizen to name');
  const proofs: Record<(typeof JUNGEN_RITE_ORDER)[number], JungenRiteProof> = {
    zersetzung: { targetId: citizen.id, targetName: citizen.name },
    torture: { victimId: citizen.id, targetName: citizen.name },
    interrogation: { prisonerId: 'prisoner_rite', infoYield: 10 },
    splicing: { beastId: 'wolf', subjectId: 'slave_rite', subjectKind: 'slave', mutagenId: 'mutagen_mild' },
  };
  // Wave 116 — four drills AND the four sealed mind rites make the Elite.
  for (const kind of JUNGEN_RITE_ORDER) {
    const sealed = performJungenRite(s, e.heirId, kind, proofs[kind]);
    assert.equal(sealed.ok, true, sealed.message);
    s = sealed.state;
  }
  for (let i = 0; i < 4; i += 1) s = stepJungenTraining(s);
  assert.equal(isGraduatedJunge(s.dynasty.heirs.find((h) => h.id === e.heirId)), true, 'fixture graduates');
  return { campaign: withExtraCitizens(s), heirId: e.heirId };
}

const heirOf = (c: CampaignState, id: string): DynastyHeir | undefined => c.dynasty.heirs.find((h) => h.id === id);

/** A citizen whose resolver seed for this technique (first attempt of the cycle) gives the wanted side. */
function citizenFor(campaign: CampaignState, heirId: string, techniqueId: string, wantSuccess: boolean, exclude: string[] = []): { id: string; name: string; unit: number } {
  const row = ZERSETZUNG_ROUND_TABLE[techniqueId];
  for (const t of jungeTargetList(campaign, heirId)) {
    if (t.kind !== 'citizen' || exclude.includes(t.id)) continue;
    const unit = hashUnit(`${campaign.cycle}|${heirId}|${t.id}|zersetzung|${techniqueId}|0`);
    if ((unit < row.chance) === wantSuccess) return { id: t.id, name: t.name, unit };
  }
  throw new Error(`no ${wantSuccess ? 'landed' : 'slipped'} ${techniqueId} citizen in the fixture`);
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the 4-arg jungeStrike is simple_sabotage: its price, its seed, 8 psyche, 6 humiliation and trust -1', () => {
    const e = eliteFixture();
    const c = e.campaign;
    const row = ZERSETZUNG_ROUND_TABLE.simple_sabotage;
    const target = citizenFor(c, e.heirId, 'simple_sabotage', true);
    const before = c.autonomousAgents.find((a) => a.id === target.id);
    assert.ok(before, 'the citizen is on the roster');
    const beforeBelief = c.propagandaBelief ?? { trust: 0, fear: 0, resentment: 0 };
    const beforeDark = heirJungenDarkness(heirOf(c, e.heirId));
    const beforeHeat = heirJungenHeat(heirOf(c, e.heirId));
    const beforeOps = (heirOf(c, e.heirId)?.jungen?.operations ?? []).length;
    const beforeGrief = c.spouseState?.grievance ?? 0;
    const res = jungeStrike(c, e.heirId, target.id, 'zersetzung');
    assert.equal(res.ok, true, res.message);
    const o = res.outcome;
    assert.ok(o, 'an outcome is returned');
    assert.equal(o.method, 'zersetzung');
    assert.equal(o.success, true);
    const rz = o.zersetzung;
    assert.ok(rz, 'the full resolver outcome rides on the strike outcome');
    assert.equal(rz.techniqueId, 'simple_sabotage', 'the 4-arg default technique');
    assert.equal(rz.cost, 45);
    assert.equal(rz.chance, row.chance);
    assert.equal(o.chance, row.chance);
    assert.equal(rz.attemptsBefore, 0);
    assert.equal(rz.roll, hashUnit(`${c.cycle}|${e.heirId}|${target.id}|zersetzung|simple_sabotage|0`), 'the resolver seed, not the old method-table seed');
    assert.equal(rz.psycheBefore, before.psyche ?? 100);
    assert.equal(rz.psycheAfter, (before.psyche ?? 100) - 8, 'the mind takes 8, never the old flat 40');
    assert.equal(rz.humiliationAfter, 6);
    assert.equal(beforeDark, 65, 'four sealed rites leave the striker at 65 darkness');
    assert.equal(rz.beliefScale, jungenBeliefErosionScale(65), 'the belief scale is 1.165 at darkness 65');
    assert.equal(rz.beliefErosion, Math.round(row.beliefErosion * rz.beliefScale), '8 base erosion × 1.165 → 9');
    assert.equal(rz.beliefErosion, 9);
    assert.equal(rz.removed, false);
    assert.equal(rz.ghost, false);
    assert.equal(rz.riteSealed, false, 'all four rites are already sealed in the fixture');
    const after = res.state.autonomousAgents.find((a) => a.id === target.id);
    assert.equal(after?.psyche, rz.psycheAfter);
    assert.equal(after?.loyalty, (before.loyalty ?? 0) - row.influence, 'loyalty falls 6');
    assert.equal(after?.disorder, psycheDisorder(rz.psycheAfter));
    assert.equal(res.state.dinarii, c.dinarii - 45, 'charged exactly once: 45 DA');
    assert.equal(res.state.propagandaBelief?.trust, beforeBelief.trust - 2, 'trust −1 scaled by 1.165 rounds up to −2');
    assert.equal(res.state.propagandaBelief?.fear, beforeBelief.fear, 'simple_sabotage moves no fear');
    assert.equal(res.state.propagandaBelief?.resentment, beforeBelief.resentment);
    assert.equal(heirJungenDarkness(heirOf(res.state, e.heirId)), beforeDark + ZERSETZUNG_DARKNESS_REWARD, 'darkness +10 only, no rite rise');
    assert.equal(heirJungenHeat(heirOf(res.state, e.heirId)), beforeHeat + ZERSETZUNG_HEAT, 'heat +8');
    assert.equal(res.outcome?.darknessDelta, 10);
    assert.equal(res.outcome?.heatDelta, 8);
    assert.ok(res.state.deeds.some((d) => d.kind === 'zersetzung'), 'the zersetzung deed books');
    const ops = heirOf(res.state, e.heirId)?.jungen?.operations ?? [];
    assert.equal(ops.length, beforeOps + 1, 'one strike operation, not two');
    const strike = ops[ops.length - 1];
    assert.equal(strike.kind, 'strike');
    assert.equal(strike.method, 'zersetzung');
    assert.equal(strike.success, true);
    assert.equal(strike.targetId, target.id);
    assert.equal(res.state.zersetzungRecords[0]?.targetId, target.id, 'the zersetzung ledger row is newest first');
    assert.equal(res.state.zersetzungRecords[0]?.techniqueId, 'simple_sabotage');
    assert.equal(res.outcome?.removed, false);
    assert.equal(res.state.spouseState?.grievance, Math.min(100, beforeGrief + ZERSETZUNG_SPOUSE_GRIEVANCE), 'the consort grieves +6');
  }],
  ['each technique prices its own cost, chance, psyche and humiliation; dead_bird moves fear and resentment, not trust', () => {
    const e = eliteFixture();
    const tc = citizenFor(e.campaign, e.heirId, 'time_is_a_circle', true);
    const beforeT = e.campaign.autonomousAgents.find((a) => a.id === tc.id);
    const rt = jungeStrike(e.campaign, e.heirId, tc.id, 'zersetzung', 'time_is_a_circle');
    assert.equal(rt.ok, true, rt.message);
    const tz = rt.outcome?.zersetzung;
    assert.ok(tz);
    assert.equal(tz.techniqueId, 'time_is_a_circle');
    assert.equal(tz.cost, 85);
    assert.equal(tz.chance, 0.52, 'time_is_a_circle chance is its own');
    assert.equal(tz.psycheAfter, (beforeT?.psyche ?? 100) - 30);
    assert.equal(tz.humiliationAfter, 28);
    assert.equal(rt.state.dinarii, e.campaign.dinarii - 85);
    const e2 = eliteFixture();
    const ic = citizenFor(e2.campaign, e2.heirId, 'intimidation', true);
    const ri = jungeStrike(e2.campaign, e2.heirId, ic.id, 'zersetzung', 'intimidation');
    const iz = ri.outcome?.zersetzung;
    assert.ok(iz);
    assert.equal(iz.cost, 50);
    assert.equal(iz.chance, 0.72);
    assert.equal(iz.psycheAfter, 90);
    assert.equal(iz.humiliationAfter, 8);
    assert.equal(ri.state.dinarii, e2.campaign.dinarii - 50);
    const e3 = eliteFixture();
    const dc = citizenFor(e3.campaign, e3.heirId, 'dead_bird', true);
    const beforeBelief = e3.campaign.propagandaBelief ?? { trust: 0, fear: 0, resentment: 0 };
    const dark3 = heirJungenDarkness(heirOf(e3.campaign, e3.heirId));
    const rd = jungeStrike(e3.campaign, e3.heirId, dc.id, 'zersetzung', 'dead_bird');
    assert.equal(rd.outcome?.success, true);
    const dz = rd.outcome?.zersetzung;
    assert.ok(dz);
    const scale3 = jungenBeliefErosionScale(dark3);
    assert.equal(scale3, 1.165, 'the dead_bird striker is also at 65 darkness after the rites');
    assert.equal(rd.state.propagandaBelief?.fear, beforeBelief.fear + 3, 'fear 2 × 1.165 rounds up to 3');
    assert.equal(rd.state.propagandaBelief?.resentment, beforeBelief.resentment + 2, 'resentment 1 × 1.165 rounds up to 2');
    assert.equal(rd.state.propagandaBelief?.trust, beforeBelief.trust);
    assert.equal(dz.beliefErosion, 16, '14 × 1.165 → 16');
    assert.equal(dz.psycheAfter, 84, 'dead_bird takes 16 psyche');
    assert.equal(dz.humiliationAfter, 20);
  }],
  ['a slipped zersetzung spends its price and books fail heat; the mind, the ledger and the deed do not move', () => {
    const e = eliteFixture();
    const c = e.campaign;
    const row = ZERSETZUNG_ROUND_TABLE.hiring_actors;
    const target = citizenFor(c, e.heirId, 'hiring_actors', false);
    const before = c.autonomousAgents.find((a) => a.id === target.id);
    const beforeDark = heirJungenDarkness(heirOf(c, e.heirId));
    const beforeHeat = heirJungenHeat(heirOf(c, e.heirId));
    const beforeRecords = c.zersetzungRecords.length;
    const res = jungeStrike(c, e.heirId, target.id, 'zersetzung', 'hiring_actors');
    assert.equal(res.ok, true, 'a slip is still a legal attempt');
    const o = res.outcome;
    assert.ok(o?.zersetzung);
    assert.equal(o.success, false);
    assert.equal(o.zersetzung.roll < row.chance, false, 'the seed fell on the slipping side');
    assert.equal(o.zersetzung.roll, hashUnit(`${c.cycle}|${e.heirId}|${target.id}|zersetzung|hiring_actors|0`));
    assert.equal(o.zersetzung.psycheAfter, before?.psyche ?? 100, 'psyche does not move');
    assert.equal(o.zersetzung.humiliationAfter, 0);
    assert.equal(o.removed, false);
    assert.equal(res.state.dinarii, c.dinarii - row.cost, 'the 95 DA coin is spent on the attempt');
    assert.equal(heirJungenHeat(heirOf(res.state, e.heirId)), beforeHeat + ZERSETZUNG_FAIL_HEAT, 'fail heat +6');
    assert.equal(heirJungenDarkness(heirOf(res.state, e.heirId)), beforeDark, 'no darkness on a slip');
    assert.equal(res.state.zersetzungRecords.length, beforeRecords, 'no ledger row');
    assert.ok(!res.state.deeds.some((d) => d.kind === 'zersetzung'), 'no deed');
    const ops = heirOf(res.state, e.heirId)?.jungen?.operations ?? [];
    const last = ops[ops.length - 1];
    assert.equal(last?.kind, 'strike');
    assert.equal(last?.success, false);
    assert.equal(last?.method, 'zersetzung');
    assert.equal(res.state.autonomousAgents.find((a) => a.id === target.id)?.psyche, before?.psyche, 'the roster is untouched');
    assert.equal(o.zersetzung.attemptsBefore, 0);
    const again = jungeStrike(res.state, e.heirId, target.id, 'zersetzung', 'hiring_actors');
    assert.equal(again.ok, true);
    assert.equal(again.outcome?.zersetzung?.attemptsBefore, 1, 'the slip counted toward the cycle cap');
  }],
  ['the school may work a target twice per cycle: the third attempt is refused and the next cycle resets', () => {
    assert.equal(ZERSETZUNG_TARGET_CYCLE_CAP, 2);
    const e = eliteFixture();
    const c = e.campaign;
    const row = ZERSETZUNG_ROUND_TABLE.simple_sabotage;
    let picked: { id: string; name: string } | null = null;
    for (const t of jungeTargetList(c, e.heirId)) {
      if (t.kind !== 'citizen') continue;
      const u0 = hashUnit(`${c.cycle}|${e.heirId}|${t.id}|zersetzung|simple_sabotage|0`);
      const u1 = hashUnit(`${c.cycle}|${e.heirId}|${t.id}|zersetzung|simple_sabotage|1`);
      if (u0 < row.chance && u1 < row.chance) {
        picked = { id: t.id, name: t.name };
        break;
      }
    }
    assert.ok(picked, 'the fixture has a citizen whose first two seeds both land');
    const first = jungeStrike(c, e.heirId, picked.id, 'zersetzung');
    assert.equal(first.outcome?.success, true);
    assert.equal(first.outcome?.zersetzung?.attemptsBefore, 0);
    const second = jungeStrike(first.state, e.heirId, picked.id, 'zersetzung');
    assert.equal(second.ok, true, second.message);
    assert.equal(second.outcome?.success, true);
    assert.equal(second.outcome?.zersetzung?.attemptsBefore, 1);
    const beforeThird = second.state;
    const third = jungeStrike(beforeThird, e.heirId, picked.id, 'zersetzung');
    assert.equal(third.ok, false);
    assert.match(third.message, /2 times this cycle/);
    assert.equal(third.state, beforeThird, 'the refused third attempt returns the state by reference');
    assert.equal(third.outcome, undefined);
    assert.equal(beforeThird.dinarii, c.dinarii - 45 - 45, 'two prices, not three');
    const other = citizenFor(beforeThird, e.heirId, 'simple_sabotage', true, [picked.id]);
    const elsewhere = jungeStrike(beforeThird, e.heirId, other.id, 'zersetzung');
    assert.equal(elsewhere.ok, true, 'the cap is per target, not per cycle');
    const nextCycle = { ...beforeThird, cycle: beforeThird.cycle + 1 };
    const fresh = jungeStrike(nextCycle, e.heirId, picked.id, 'zersetzung');
    assert.equal(fresh.ok, true, fresh.message);
    assert.equal(fresh.outcome?.zersetzung?.attemptsBefore, 0, 'the next cycle resets the target');
  }],
  ['a gang brother adds +25% erosion and +2 turns and takes a share of the darkness; an outsider is refused', () => {
    const solo = eliteFixture();
    const soloTarget = citizenFor(solo.campaign, solo.heirId, 'simple_sabotage', true);
    const soloRes = jungeStrike(solo.campaign, solo.heirId, soloTarget.id, 'zersetzung');
    assert.equal(soloRes.outcome?.zersetzung?.beliefErosion, 9, 'solo simple_sabotage at 65 darkness erodes 9 (8 × 1.165)');
    assert.equal(soloRes.outcome?.zersetzung?.gangBrotherId, null);
    const e = eliteFixture();
    const brother = heir({ id: 'heir_g', name: 'Gaius Vex' });
    const outsider = heir({ id: 'heir_h', name: 'Hortensius Vex' });
    let s: CampaignState = {
      ...e.campaign,
      dynasty: { ...e.campaign.dynasty, heirs: [...e.campaign.dynasty.heirs, brother, outsider] },
    };
    s = enrollInJungen(s, 'heir_g').state;
    s = enrollInJungen(s, 'heir_h').state;
    s = {
      ...s,
      dynasty: {
        ...s.dynasty,
        heirs: s.dynasty.heirs.map((h) =>
          h.id === e.heirId ? { ...h, jungen: { ...h.jungen!, gang: ['heir_g'] } } : h,
        ),
      },
    };
    const row = ZERSETZUNG_ROUND_TABLE.simple_sabotage;
    const target = citizenFor(s, e.heirId, 'simple_sabotage', true);
    const beforeMain = heirJungenDarkness(heirOf(s, e.heirId));
    const beforeBrother = heirJungenDarkness(heirOf(s, 'heir_g'));
    const res = jungeStrike(s, e.heirId, target.id, 'zersetzung', 'simple_sabotage', 'heir_g');
    assert.equal(res.ok, true, res.message);
    const z = res.outcome?.zersetzung;
    assert.ok(z);
    assert.equal(z.success, true);
    assert.equal(z.gangBrotherId, 'heir_g');
    assert.equal(z.gangTurns, ZERSETZUNG_GANG_TURNS);
    assert.equal(z.gangTurns, 2);
    assert.equal(z.beliefErosion, Math.round(row.beliefErosion * jungenBeliefErosionScale(beforeMain) * ZERSETZUNG_GANG_EROSION_MULTIPLIER), '8 × 1.165 × 1.25 → 12');
    assert.equal(z.beliefErosion, 12);
    assert.equal(z.gangDarkness, Math.max(1, Math.round(ZERSETZUNG_DARKNESS_REWARD * ZERSETZUNG_GANG_DARKNESS_SHARE)), 'the brother takes a quarter of the strike reward (10 → 3)');
    assert.equal(z.gangDarkness, 3);
    assert.equal(heirJungenDarkness(heirOf(res.state, e.heirId)), beforeMain + z.darknessDelta, 'the striker still takes the full reward');
    assert.equal(heirJungenDarkness(heirOf(res.state, 'heir_g')), beforeBrother + z.gangDarkness, 'the brother takes his share');
    assert.equal(res.state.dinarii, s.dinarii - row.cost, 'still one price');
    assert.match(res.message, /stood with him/);
    const outsiderTarget = citizenFor(res.state, e.heirId, 'simple_sabotage', true, [target.id]);
    const refused = jungeStrike(res.state, e.heirId, outsiderTarget.id, 'zersetzung', 'simple_sabotage', 'heir_h');
    assert.equal(refused.ok, false, 'an enrolled heir outside the gang cannot be called in');
    assert.match(refused.message, /cannot be called/);
    assert.equal(refused.state, res.state, 'the refusal returns the state by reference');
    assert.equal(refused.state.dinarii, res.state.dinarii, 'no coin is taken on the refusal');
  }],
  ['humiliation 100 with psyche 0 leaves a walking ghost on the roster, inert and refused', () => {
    const e = eliteFixture();
    const base = e.campaign;
    const tc = citizenFor(base, e.heirId, 'time_is_a_circle', true);
    const before = base.autonomousAgents.find((a) => a.id === tc.id);
    assert.ok(before);
    const hum = (id: string): ZersetzungRecord => ({
      id,
      techniqueId: 'character_assassination',
      techniqueName: 'Character assassination',
      targetId: tc.id,
      targetKind: 'agent',
      targetName: tc.name,
      // Wave 211 — the cap now counts the shared ledger, so the fixture's prior
      // humiliation must live in an earlier cycle or it trips the twice-a-cycle
      // cap before the walking-ghost branch is reached.
      cycle: base.cycle - 1,
      summary: 'prior humiliation',
    });
    const withHistory: CampaignState = {
      ...base,
      autonomousAgents: base.autonomousAgents.map((a) => (a.id === tc.id ? { ...a, psyche: 30 } : a)),
      zersetzungRecords: [hum('z1'), hum('z2'), hum('z3')],
    };
    const res = jungeStrike(withHistory, e.heirId, tc.id, 'zersetzung', 'time_is_a_circle');
    assert.equal(res.ok, true, res.message);
    const z = res.outcome?.zersetzung;
    assert.ok(z);
    assert.equal(z.success, true);
    assert.equal(z.humiliationBefore, 90);
    assert.equal(z.humiliationAfter, 100, 'the gauge caps at 100');
    assert.equal(z.psycheAfter, 0);
    assert.equal(z.ghost, true, 'humiliation 100 with psyche 0 is a walking ghost');
    assert.equal(z.removed, false, 'the ghost is not removed');
    assert.equal(z.committed, false, 'the ghost is not committed');
    const ghost = res.state.autonomousAgents.find((a) => a.id === tc.id);
    assert.ok(ghost, 'the ghost stays on the citizen roster');
    assert.equal(ghost?.psyche, 0);
    assert.equal(ghost?.disorder, WALKING_GHOST_DISORDER);
    assert.equal(ghost?.currentActivity, WALKING_GHOST_ACTIVITY);
    assert.equal(isWalkingGhost(res.state, tc.id), true);
    assert.ok(!(res.state.asylumInmates ?? []).some((i) => i.originId === tc.id), 'no Asylum entry for the ghost');
    assert.ok((res.state.zersetzungRecords[0]?.summary ?? '').includes('walking ghost'));
    assert.equal(res.state.zersetzungRecords[0]?.techniqueId, 'time_is_a_circle');
    assert.equal(res.state.zersetzungRecords[0]?.targetKind, 'agent');
    assert.equal(res.outcome?.removed, false);
    const refused = jungeStrike(res.state, e.heirId, tc.id, 'zersetzung');
    assert.equal(refused.ok, false);
    assert.match(refused.message, /walking ghost/);
    assert.equal(refused.state, res.state, 'a refusal returns the state by reference');
    const nextCycle = jungeStrike({ ...res.state, cycle: res.state.cycle + 1 }, e.heirId, tc.id, 'zersetzung');
    assert.equal(nextCycle.ok, false);
    assert.match(nextCycle.message, /walking ghost/, 'the ghost stays refused in the next cycle');
  }],
  ['psyche 0 below humiliation 100 is removed to the Asylum and leaves a body on the remains ledger', () => {
    const e = eliteFixture();
    const base = e.campaign;
    const row = ZERSETZUNG_ROUND_TABLE.intimidation;
    const tc = citizenFor(base, e.heirId, 'intimidation', true);
    const before = base.autonomousAgents.find((a) => a.id === tc.id);
    assert.ok(before);
    const low: CampaignState = {
      ...base,
      zersetzungRecords: base.zersetzungRecords.filter((r) => r.targetId !== tc.id),
      autonomousAgents: base.autonomousAgents.map((a) => (a.id === tc.id ? { ...a, psyche: 10 } : a)),
    };
    const res = jungeStrike(low, e.heirId, tc.id, 'zersetzung', 'intimidation');
    assert.equal(res.ok, true, res.message);
    const z = res.outcome?.zersetzung;
    assert.ok(z);
    assert.equal(z.success, true);
    assert.equal(z.psycheAfter, 0);
    assert.equal(z.humiliationAfter, row.humiliation);
    assert.equal(z.ghost, false, 'humiliation below 100 is no walking ghost');
    assert.equal(z.removed, true);
    assert.equal(z.committed, true);
    assert.equal(res.outcome?.removed, true);
    assert.equal(res.state.autonomousAgents.some((a) => a.id === tc.id), false, 'gone from the citizen roster');
    const inmate = (res.state.asylumInmates ?? []).find((i) => i.originId === tc.id);
    assert.ok(inmate, 'an Asylum inmate is booked');
    assert.equal(inmate?.originKind, 'citizen');
    assert.equal(inmate?.disorder, 'Zersetzung trauma');
    assert.ok((res.state.remains ?? []).some((r) => r.name === tc.name), 'the remains ledger has a body');
    assert.equal(res.state.zersetzungRecords[0]?.targetId, tc.id);
    assert.ok((res.state.zersetzungRecords[0]?.summary ?? '').includes('Asylum'));
  }],
  ['the Elite gate and the enrolment guard still refuse before the resolver is consulted', () => {
    const enrolled = enrolledFixture();
    const agent = jungeTargetList(enrolled.campaign, enrolled.heirId).find((t) => t.kind === 'citizen');
    assert.ok(agent);
    const before = enrolled.campaign;
    const ungrad = jungeStrike(before, enrolled.heirId, agent.id, 'zersetzung');
    assert.equal(ungrad.ok, false);
    assert.match(ungrad.message, /Elite/);
    assert.equal(ungrad.state, before, 'no mutation before graduation');
    assert.equal(ungrad.outcome, undefined);
    const nobody = jungeStrike(before, 'nobody', agent.id, 'zersetzung');
    assert.equal(nobody.ok, false);
    assert.match(nobody.message, /No such heir/);
    assert.equal(nobody.state, before);
    const base = createInitialCampaign(PROFILE);
    const plain: CampaignState = { ...base, cycle: 7, dynasty: { ...base.dynasty, heirs: [heir()] } };
    const plainTarget = plain.autonomousAgents[0];
    assert.ok(plainTarget);
    const unenrolled = jungeStrike(plain, 'heir_j', plainTarget.id, 'zersetzung');
    assert.equal(unenrolled.ok, false);
    assert.match(unenrolled.message, /not of the Atlantis Jungen/);
    assert.equal(unenrolled.state, plain);
  }],
  ['Zersetzung is mind-only: pet, beast, spouse, psychiatrist, prisoner and slave are refused by reference', () => {
    const e = eliteFixture();
    const c = e.campaign;
    const list = jungeTargetList(c, e.heirId);
    const spouseId = list.find((t) => t.kind === 'spouse')?.id ?? '';
    const ids: Array<[string, string]> = [
      ['pet_p', 'pet'],
      ['pet_b', 'beast'],
      [spouseId, 'spouse'],
      ['family_psychiatrist', 'psychiatrist'],
      ['prisoner_rite', 'prisoner'],
    ];
    for (const [id, kind] of ids) {
      assert.ok(list.some((t) => t.id === id && t.kind === kind), kind + ' is on the fair-game list');
      const res = jungeStrike(c, e.heirId, id, 'zersetzung');
      assert.equal(res.ok, false, kind + ' is refused');
      assert.match(res.message, /works on the mind/);
      assert.equal(res.state, c, kind + ' refusal returns the campaign by reference');
      assert.equal(res.outcome, undefined);
    }
    const withSlave: CampaignState = {
      ...c,
      slaves: [
        ...(c.slaves ?? []),
        { id: 'slave_spare', name: 'Spare Slave', gender: 'male' as const, origin: 'Market Auction', capturedCycle: 1, stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 }, working: true, health: 80, workRate: 40, rations: 'full' as const },
      ],
    };
    assert.ok(jungeTargetList(withSlave, e.heirId).some((t) => t.id === 'slave_spare' && t.kind === 'slave'), 'a live slave is on the fair-game list');
    const slaveRes = jungeStrike(withSlave, e.heirId, 'slave_spare', 'zersetzung');
    assert.equal(slaveRes.ok, false, 'a slave is refused');
    assert.match(slaveRes.message, /works on the mind/);
    assert.equal(slaveRes.state, withSlave, 'the slave refusal returns the campaign by reference');
    assert.equal(slaveRes.outcome, undefined);
    assert.equal(c.dinarii, e.campaign.dinarii, 'no coin is spent');
    const sibling = heir({ id: 'heir_sib', name: 'Marcellus Vex', affinity: 40, psyche: 100 });
    const withSibling: CampaignState = { ...c, dynasty: { ...c.dynasty, heirs: [...c.dynasty.heirs, sibling] } };
    const unit = hashUnit(`${c.cycle}|${e.heirId}|heir_sib|zersetzung|rumor_seeding|0`);
    assert.equal(unit < ZERSETZUNG_ROUND_TABLE.rumor_seeding.chance, true, 'rumor_seeding lands on the sibling seed');
    const r = jungeStrike(withSibling, e.heirId, 'heir_sib', 'zersetzung', 'rumor_seeding');
    assert.equal(r.ok, true, r.message);
    assert.equal(r.outcome?.targetKind, 'heir');
    assert.equal(r.outcome?.zersetzung?.techniqueId, 'rumor_seeding');
    assert.equal(r.outcome?.removed, false);
  }],
  ['an unknown technique or a thin purse is refused without moving the state', () => {
    const e = eliteFixture();
    const c = e.campaign;
    const t = citizenFor(c, e.heirId, 'simple_sabotage', true);
    const unknown = jungeStrike(c, e.heirId, t.id, 'zersetzung', 'arson');
    assert.equal(unknown.ok, false);
    assert.match(unknown.message, /Unknown Zersetzung technique/);
    assert.equal(unknown.state, c);
    assert.equal(unknown.outcome, undefined);
    const poor: CampaignState = { ...c, dinarii: 10 };
    const broke = jungeStrike(poor, e.heirId, t.id, 'zersetzung');
    assert.equal(broke.ok, false);
    assert.match(broke.message, /needs 45 DA; you have 10/);
    assert.equal(broke.state, poor);
    assert.equal(broke.outcome, undefined);
    assert.equal(poor.dinarii, 10, 'the input campaign is not mutated');
    const expensive = jungeStrike({ ...c, dinarii: 60 }, e.heirId, t.id, 'zersetzung', 'hiring_actors');
    assert.equal(expensive.ok, false);
    assert.match(expensive.message, /needs 95 DA; you have 60/);
  }],
  ['ZERSETZUNG_ROUND_TECHNIQUES exposes all eleven rows with their own price, chance, psyche and humiliation', () => {
    assert.equal(ZERSETZUNG_ROUND_TECHNIQUES.length, 11);
    assert.equal(new Set(ZERSETZUNG_ROUND_TECHNIQUES.map((r) => r.id)).size, 11);
    for (const row of ZERSETZUNG_ROUND_TECHNIQUES) {
      assert.ok(row.cost > 0);
      assert.ok(row.chance > 0 && row.chance < 1);
      assert.ok(row.psycheHit > 0);
      assert.ok(row.humiliation > 0);
      assert.ok(row.beliefErosion > 0);
      assert.ok(row.description.length > 0);
    }
    const byId = Object.fromEntries(ZERSETZUNG_ROUND_TECHNIQUES.map((r) => [r.id, r]));
    assert.equal(byId.simple_sabotage.cost, 45);
    assert.equal(byId.simple_sabotage.psycheHit, 8);
    assert.equal(byId.time_is_a_circle.cost, 85);
    assert.equal(byId.time_is_a_circle.psycheHit, 30);
    assert.equal(byId.hiring_actors.cost, 95);
    assert.equal(byId.hiring_actors.psycheHit, 26);
    assert.equal(byId.intimidation.cost, 50);
    assert.equal(byId.intimidation.chance, 0.72);
    assert.deepEqual(
      ZERSETZUNG_ROUND_TECHNIQUES.map((r) => r.id).sort(),
      ['character_assassination', 'dead_bird', 'discrediting', 'hiring_actors', 'intimidation', 'pebble_counters', 'relationship_sabotage', 'rumor_seeding', 'simple_sabotage', 'social_isolation', 'time_is_a_circle'],
    );
  }],
  ['torture is untouched: old seed, old price, no resolver outcome, and the victim is removed', () => {
    const e = eliteFixture();
    const c = e.campaign;
    const chance = JUNGE_STRIKE_METHOD_TABLE.torture.chance;
    const target = jungeTargetList(c, e.heirId).find((t) => t.kind === 'citizen' && hashUnit(`${c.cycle}|${e.heirId}|${t.id}|torture|junge_strike`) < chance);
    assert.ok(target, 'a citizen whose old torture seed lands');
    const res = jungeStrike(c, e.heirId, target.id, 'torture');
    assert.equal(res.ok, true, res.message);
    assert.equal(res.outcome?.method, 'torture');
    assert.equal(res.outcome?.success, true);
    assert.equal(res.outcome?.zersetzung, undefined, 'no resolver outcome on the torture path');
    assert.equal(res.outcome?.roll, hashUnit(`${c.cycle}|${e.heirId}|${target.id}|torture|junge_strike`), 'the old torture seed');
    assert.equal(res.outcome?.chance, chance);
    assert.equal(res.outcome?.removed, true);
    assert.equal(res.state.dinarii, c.dinarii - JUNGE_STRIKE_METHOD_TABLE.torture.cost, 'torture price 90 DA');
    assert.equal(res.state.autonomousAgents.some((a) => a.id === target.id), false);
  }],
];

test('jungenZersetzung119.test.ts — ' + CASES.length + ' cases', async () => {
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
    failures.length + ' of ' + CASES.length + ' case(s) failed in jungenZersetzung119.test.ts:' + String.fromCharCode(10) + lines.join(String.fromCharCode(10)),
    { cause: failures.map(({ error }) => error) }
  );
});
