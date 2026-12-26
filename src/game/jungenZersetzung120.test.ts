// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 120 — the red team's two edges on the Wave 119 Zersetzung duel.
 *
 * F9: resolveZersetzung gates the Junge · Elite rank itself, next to the
 * enrolment guard — an enrolled non-graduate is refused by reference, with no
 * outcome, and no coin is spent.
 *
 * F8: a gang brother's darkness share is a quarter of what the strike itself
 * awarded, read before the auto-rite adds its own rise. A sealed Elite still
 * splits 10 into 3; a legacy graduate's 28-darkness strike also pays 3, not 7.
 *
 * It also pins the per-target cap as school-wide across heirs, and that every
 * refusal leaves the purse and the state untouched.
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
  stepJungenTraining,
} from './jungenEngine';
import type { JungenRiteProof } from './jungenEngine';
import { hashUnit } from './madchenKeeper';
import { moodForGrievance } from './spouseDynamics';
import {
  resolveZersetzung,
  ZERSETZUNG_DARKNESS_REWARD,
  ZERSETZUNG_GANG_DARKNESS_SHARE,
  ZERSETZUNG_GANG_EROSION_MULTIPLIER,
  ZERSETZUNG_GANG_TURNS,
  ZERSETZUNG_ROUND_TABLE,
  ZERSETZUNG_TARGET_CYCLE_CAP,
  zersetzungAttemptsThisCycle,
} from './zersetzungResolver';
import { jungeStrike, jungeTargetList } from './jungeTargetOps';
import type { BeastCompanion, CampaignState, DynastyHeir } from './types';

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

/** A Wave 116 graduate: four drills and the graduated flag, no mind rite sealed yet. */
function legacyGraduate(): { campaign: CampaignState; heirId: string } {
  const e = enrolledFixture();
  const campaign: CampaignState = {
    ...e.campaign,
    dynasty: {
      ...e.campaign.dynasty,
      heirs: e.campaign.dynasty.heirs.map((h) =>
        h.id === e.heirId ? { ...h, jungen: { ...h.jungen!, trainingCycles: 4, graduated: true } } : h,
      ),
    },
  };
  return { campaign, heirId: e.heirId };
}

/** Add another enrolled graduate (Wave 116 flag) to the house. */
function withGraduate(c: CampaignState, id: string, name: string): CampaignState {
  const extra = heir({ id, name });
  let s: CampaignState = { ...c, dynasty: { ...c.dynasty, heirs: [...c.dynasty.heirs, extra] } };
  const enrolled = enrollInJungen(s, id);
  assert.equal(enrolled.ok, true, 'second graduate enrolment ' + id + ': ' + enrolled.message);
  s = enrolled.state;
  return {
    ...s,
    dynasty: {
      ...s.dynasty,
      heirs: s.dynasty.heirs.map((h) =>
        h.id === id ? { ...h, jungen: { ...h.jungen!, trainingCycles: 4, graduated: true } } : h,
      ),
    },
  };
}

/** Make a graduated Junge the main heir's gang brother (heir.jungen.gang). */
function withGangBrother(c: CampaignState, mainId: string, brotherId = 'heir_g', brotherName = 'Titus Vex'): CampaignState {
  const g = withGraduate(c, brotherId, brotherName);
  return {
    ...g,
    dynasty: {
      ...g.dynasty,
      heirs: g.dynasty.heirs.map((h) =>
        h.id === mainId ? { ...h, jungen: { ...h.jungen!, gang: [brotherId] } } : h,
      ),
    },
  };
}

/** Wave 121 — set the striker's own darkness, to probe the 100 cap and the near cap. */
function withStrikerDarkness(c: CampaignState, mainId: string, value: number): CampaignState {
  return {
    ...c,
    dynasty: {
      ...c.dynasty,
      heirs: c.dynasty.heirs.map((h) => (h.id === mainId ? { ...h, jungen: { ...h.jungen!, darkness: value } } : h)),
    },
  };
}

const heirOf = (c: CampaignState, id: string): DynastyHeir | undefined => c.dynasty.heirs.find((h) => h.id === id);

/** A citizen whose resolver seed for this technique (first attempt of the cycle) gives the wanted side. */
function citizenFor(campaign: CampaignState, heirId: string, techniqueId: string, wantSuccess: boolean, exclude: string[] = []): { id: string; name: string } {
  const row = ZERSETZUNG_ROUND_TABLE[techniqueId];
  for (const t of jungeTargetList(campaign, heirId)) {
    if (t.kind !== 'citizen' || exclude.includes(t.id)) continue;
    const unit = hashUnit(`${campaign.cycle}|${heirId}|${t.id}|zersetzung|${techniqueId}|0`);
    if ((unit < row.chance) === wantSuccess) return { id: t.id, name: t.name };
  }
  throw new Error(`no ${wantSuccess ? 'landed' : 'slipped'} ${techniqueId} citizen in the fixture`);
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['F9 — resolveZersetzung refuses an enrolled non-graduate by reference with the Junge · Elite wording, before technique or coin', () => {
    const e = enrolledFixture();
    const c = e.campaign;
    const h = heirOf(c, e.heirId);
    assert.ok(h);
    assert.equal(h.jungen?.enrolled, true, 'the fixture is enrolled in the Jungen');
    assert.ok(!h.jungen?.graduated, 'but has not graduated');
    assert.equal(isGraduatedJunge(h), false);
    const target = c.autonomousAgents.find((a) => a.psyche !== 0);
    assert.ok(target, 'a citizen target exists');
    const before = {
      dinarii: c.dinarii,
      darkness: heirJungenDarkness(h),
      operations: (h.jungen?.operations ?? []).length,
      trust: c.propagandaBelief?.trust ?? 0,
    };
    const r = resolveZersetzung(c, e.heirId, target.id, 'simple_sabotage', { unit: 0.01 });
    assert.equal(r.ok, false, 'a non-graduate cannot land the direct strike');
    assert.equal(r.outcome, undefined, 'no outcome rides a refusal');
    assert.equal(r.state, c, 'refused by reference: the state is untouched');
    assert.match(r.message, /has not yet earned the Junge · Elite rank/);
    assert.match(r.message, /graduate/);
    assert.equal(r.state.dinarii, before.dinarii, 'the refusal costs no coin');
    assert.equal(heirJungenDarkness(heirOf(r.state, e.heirId)), before.darkness, 'no darkness is booked');
    assert.equal((heirOf(r.state, e.heirId)?.jungen?.operations ?? []).length, before.operations, 'no operation recorded');
    assert.equal(r.state.autonomousAgents.find((a) => a.id === target.id)?.psyche, target.psyche, 'the target mind is untouched');
    assert.equal(r.state.propagandaBelief?.trust ?? 0, before.trust, 'the city belief is untouched');
    // rank is checked before the technique lookup: a non-graduate asking for an unknown technique still hears about rank
    const rankFirst = resolveZersetzung(c, e.heirId, target.id, 'no_such_technique', { unit: 0.01 });
    assert.equal(rankFirst.ok, false);
    assert.match(rankFirst.message, /Junge · Elite rank/);
    assert.equal(rankFirst.state, c);
    // the production doorway says the same thing and also refuses by reference
    const viaStrike = jungeStrike(c, e.heirId, target.id, 'zersetzung');
    assert.equal(viaStrike.ok, false);
    assert.match(viaStrike.message, /Junge · Elite rank/);
    assert.equal(viaStrike.state, c);
    assert.equal(viaStrike.outcome, undefined);
  }],
  ['F8 — legacy graduate with a gang brother: the strike books 28 darkness (10 + auto-sealed rite 18), the brother takes 3 not 7, the striker keeps 28', () => {
    const g = legacyGraduate();
    assert.equal(isGraduatedJunge(heirOf(g.campaign, g.heirId)), true, 'a legacy graduate carries the Elite mark');
    const s = withGangBrother(g.campaign, g.heirId);
    const row = ZERSETZUNG_ROUND_TABLE.simple_sabotage;
    const target = citizenFor(s, g.heirId, 'simple_sabotage', true);
    const mainBefore = heirJungenDarkness(heirOf(s, g.heirId));
    const brotherBefore = heirJungenDarkness(heirOf(s, 'heir_g'));
    assert.equal(heirOf(s, g.heirId)?.jungen?.mindRites?.zersetzung?.sealed ?? false, false, 'no mind rite is sealed yet');
    const res = jungeStrike(s, g.heirId, target.id, 'zersetzung', 'simple_sabotage', 'heir_g');
    assert.equal(res.ok, true, res.message);
    const z = res.outcome?.zersetzung;
    assert.ok(z);
    assert.equal(z.success, true);
    assert.equal(z.riteSealed, true, 'the first landed Zersetzung seals the zersetzung rite');
    assert.equal(JUNGEN_DARKNESS_RISE.zersetzung, 18);
    assert.equal(z.darknessDelta, ZERSETZUNG_DARKNESS_REWARD + JUNGEN_DARKNESS_RISE.zersetzung, '10 from the strike + 18 from the auto-sealed rite');
    assert.equal(z.darknessDelta, 28);
    assert.equal(heirJungenDarkness(heirOf(res.state, g.heirId)), mainBefore + 28, 'the striker keeps the whole 28');
    assert.equal(z.gangDarkness, 3, 'a quarter of the strike own 10 reward, not a quarter of 28');
    assert.equal(z.gangDarkness, Math.round(ZERSETZUNG_DARKNESS_REWARD * ZERSETZUNG_GANG_DARKNESS_SHARE), 'the share is the rounded quarter of the reward actually given, no floor (Wave 121 F4)');
    assert.notEqual(z.gangDarkness, Math.round(28 * ZERSETZUNG_GANG_DARKNESS_SHARE), 'the old reading would have paid 7');
    assert.equal(heirJungenDarkness(heirOf(res.state, 'heir_g')), brotherBefore + 3, 'the brother takes 3');
    assert.equal(z.beliefErosion, Math.round(row.beliefErosion * ZERSETZUNG_GANG_EROSION_MULTIPLIER), '+25% erosion on top');
    assert.equal(z.beliefErosion, 10);
    assert.equal(z.gangTurns, ZERSETZUNG_GANG_TURNS);
    assert.equal(res.state.dinarii, s.dinarii - row.cost, 'one price, 45 DA');
    assert.match(res.message, /stood with him/);
  }],
  ['F8 — a sealed Elite with a gang brother still splits 10 into 3, unchanged', () => {
    const e = eliteFixture();
    const s = withGangBrother(e.campaign, e.heirId);
    const target = citizenFor(s, e.heirId, 'simple_sabotage', true);
    const mainBefore = heirJungenDarkness(heirOf(s, e.heirId));
    const brotherBefore = heirJungenDarkness(heirOf(s, 'heir_g'));
    const res = jungeStrike(s, e.heirId, target.id, 'zersetzung', 'simple_sabotage', 'heir_g');
    assert.equal(res.ok, true, res.message);
    const z = res.outcome?.zersetzung;
    assert.ok(z);
    assert.equal(z.success, true);
    assert.equal(z.riteSealed, false, 'all four mind rites are already sealed');
    assert.equal(z.darknessDelta, ZERSETZUNG_DARKNESS_REWARD);
    assert.equal(z.darknessDelta, 10);
    assert.equal(z.gangDarkness, 3, 'round(10 x 0.25) = 3, as Wave 119 pinned it');
    assert.equal(heirJungenDarkness(heirOf(res.state, e.heirId)), mainBefore + 10);
    assert.equal(heirJungenDarkness(heirOf(res.state, 'heir_g')), brotherBefore + 3);
    // without a gang brother the same Elite strike pays the gang nothing
    const solo = jungeStrike(s, e.heirId, target.id, 'zersetzung');
    assert.equal(solo.ok, true, solo.message);
    assert.equal(solo.outcome?.zersetzung?.gangDarkness, 0);
    assert.equal(solo.outcome?.zersetzung?.gangBrotherId, null);
  }],
  ['the per-target cap is school-wide: heir A spends both attempts, graduated heir B is refused 2 times this cycle by reference, a fresh target still lands', () => {
    const e = eliteFixture();
    const s = withGraduate(e.campaign, 'heir_b', 'Bertram Vex');
    const row = ZERSETZUNG_ROUND_TABLE.simple_sabotage;
    let picked: { id: string; name: string } | undefined;
    for (const t of jungeTargetList(s, e.heirId)) {
      if (t.kind !== 'citizen') continue;
      const u0 = hashUnit(`${s.cycle}|${e.heirId}|${t.id}|zersetzung|simple_sabotage|0`);
      const u1 = hashUnit(`${s.cycle}|${e.heirId}|${t.id}|zersetzung|simple_sabotage|1`);
      if (u0 < row.chance && u1 < row.chance) {
        picked = { id: t.id, name: t.name };
        break;
      }
    }
    assert.ok(picked, 'the fixture has a citizen whose first two seeds both land');
    const first = jungeStrike(s, e.heirId, picked.id, 'zersetzung');
    assert.equal(first.outcome?.success, true, first.message);
    assert.equal(first.outcome?.zersetzung?.attemptsBefore, 0);
    const second = jungeStrike(first.state, e.heirId, picked.id, 'zersetzung');
    assert.equal(second.ok, true, second.message);
    assert.equal(second.outcome?.success, true);
    assert.equal(second.outcome?.zersetzung?.attemptsBefore, 1);
    const capped = second.state;
    assert.equal(zersetzungAttemptsThisCycle(capped, picked.id), ZERSETZUNG_TARGET_CYCLE_CAP, 'the school-wide count is 2');
    assert.equal(capped.dinarii, s.dinarii - row.cost * 2, 'two prices, not three');
    // heir B, a graduated Junge, walks up to the same target: the cap is the school's, not the striker's
    const bRefused = jungeStrike(capped, 'heir_b', picked.id, 'zersetzung');
    assert.equal(bRefused.ok, false);
    assert.match(bRefused.message, /2 times this cycle/);
    assert.equal(bRefused.state, capped, 'refused by reference');
    assert.equal(bRefused.outcome, undefined);
    assert.equal(capped.dinarii, s.dinarii - row.cost * 2, 'heir B pays nothing for the refusal');
    // the same refusal through the resolver directly, with any technique
    const bDirect = resolveZersetzung(capped, 'heir_b', picked.id, 'intimidation', { unit: 0.01 });
    assert.equal(bDirect.ok, false);
    assert.match(bDirect.message, /2 times this cycle/);
    assert.equal(bDirect.state, capped);
    // a fresh target is still fair game for heir B
    const fresh = citizenFor(capped, 'heir_b', 'simple_sabotage', true, [picked.id]);
    const bLands = jungeStrike(capped, 'heir_b', fresh.id, 'zersetzung');
    assert.equal(bLands.ok, true, bLands.message);
    assert.equal(bLands.outcome?.success, true);
    assert.equal(bLands.outcome?.zersetzung?.techniqueId, 'simple_sabotage');
    assert.equal(bLands.outcome?.targetName, fresh.name);
    assert.equal(bLands.state.dinarii, s.dinarii - row.cost * 3, 'only the landed attempt is charged');
    // the next cycle resets the school-wide count
    const nextCycle: CampaignState = { ...bLands.state, cycle: bLands.state.cycle + 1 };
    assert.equal(zersetzungAttemptsThisCycle(nextCycle, picked.id), 0);
  }],
  ['refusals cost no coin and return the state by reference: pet, unknown technique, thin purse and a brother outside the gang', () => {
    const e = eliteFixture();
    const c = e.campaign;
    const start = c.dinarii;
    const pet = resolveZersetzung(c, e.heirId, 'pet_p', 'simple_sabotage', { unit: 0.01 });
    assert.equal(pet.ok, false);
    assert.match(pet.message, /works on the mind/);
    assert.equal(pet.state, c);
    assert.equal(pet.outcome, undefined);
    const unknown = resolveZersetzung(c, e.heirId, 'agent_x0', 'arson', { unit: 0.01 });
    assert.equal(unknown.ok, false);
    assert.match(unknown.message, /Unknown Zersetzung technique/);
    assert.equal(unknown.state, c);
    const poor: CampaignState = { ...c, dinarii: 10 };
    const broke = resolveZersetzung(poor, e.heirId, 'agent_x0', 'simple_sabotage', { unit: 0.01 });
    assert.equal(broke.ok, false);
    assert.match(broke.message, /needs 45 DA; you have 10/);
    assert.equal(broke.state, poor);
    assert.equal(poor.dinarii, 10, 'the input campaign is not mutated');
    const s = withGraduate(withGangBrother(c, e.heirId), 'heir_h', 'Hortensius Vex');
    const outsider = resolveZersetzung(s, e.heirId, 'agent_x0', 'simple_sabotage', { unit: 0.01, gangBrotherId: 'heir_h' });
    assert.equal(outsider.ok, false);
    assert.match(outsider.message, /cannot be called/);
    assert.equal(outsider.state, s);
    assert.equal(outsider.outcome, undefined);
    assert.equal(s.dinarii, start, 'the gang refusal takes no coin either');
    assert.equal(c.dinarii, start, 'no refusal above touched the original campaign');
  }],
  ['Wave 121 F4 — striker at 100 darkness is awarded 0: the called brother takes 0 and his darkness does not move (no phantom +1)', () => {
    const e = eliteFixture();
    const s = withGangBrother(e.campaign, e.heirId);
    const capped = withStrikerDarkness(s, e.heirId, 100);
    assert.equal(heirJungenDarkness(heirOf(capped, e.heirId)), 100, 'the striker begins at the cap');
    const target = citizenFor(capped, e.heirId, 'simple_sabotage', true);
    const beforeMain = heirJungenDarkness(heirOf(capped, e.heirId));
    const beforeBrother = heirJungenDarkness(heirOf(capped, 'heir_g'));
    const res = jungeStrike(capped, e.heirId, target.id, 'zersetzung', 'simple_sabotage', 'heir_g');
    assert.equal(res.ok, true, res.message);
    const z = res.outcome?.zersetzung;
    assert.ok(z);
    assert.equal(z.success, true);
    assert.equal(z.gangBrotherId, 'heir_g', 'the brother still stood with him');
    assert.equal(z.gangTurns, 2, 'turns are not a darkness share and are unchanged');
    assert.equal(z.darknessDelta, 0, 'the strike is awarded nothing at the 100 cap');
    assert.equal(heirJungenDarkness(heirOf(res.state, e.heirId)), beforeMain, 'the striker stays at 100');
    assert.equal(z.gangDarkness, 0, 'the brother gets 0, not the old phantom 1');
    assert.equal(heirJungenDarkness(heirOf(res.state, 'heir_g')), beforeBrother, 'the brother darkness is unchanged');
    assert.equal(res.state.dinarii, capped.dinarii - 45, 'the strike still costs its 45 DA');
    assert.equal(z.beliefErosion, 13, 'belief erosion is not part of the darkness share: 8 × 1.27 (darkness 100) × 1.25 (gang) → 13');
  }],
  ['Wave 121 F4 — near the cap the brother takes the rounded quarter of the award actually given: 95 awards 5 -> 1, 99 awards 1 -> 0', () => {
    for (const [start, award, share] of [[95, 5, 1], [99, 1, 0]] as const) {
      const e = eliteFixture();
      const s = withGangBrother(e.campaign, e.heirId);
      const near = withStrikerDarkness(s, e.heirId, start);
      const target = citizenFor(near, e.heirId, 'simple_sabotage', true);
      const beforeBrother = heirJungenDarkness(heirOf(near, 'heir_g'));
      const res = jungeStrike(near, e.heirId, target.id, 'zersetzung', 'simple_sabotage', 'heir_g');
      assert.equal(res.ok, true, res.message);
      const z = res.outcome?.zersetzung;
      assert.ok(z);
      assert.equal(z.success, true);
      assert.equal(z.darknessDelta, award, 'only the award actually given (' + start + ' -> ' + award + ')');
      assert.equal(heirJungenDarkness(heirOf(res.state, e.heirId)), start + award, 'the striker is capped at 100');
      assert.equal(z.gangDarkness, Math.round(award * ZERSETZUNG_GANG_DARKNESS_SHARE), 'rounded quarter of the actual award');
      assert.equal(z.gangDarkness, share, start + ' -> award ' + award + ' -> brother ' + share);
      assert.equal(heirJungenDarkness(heirOf(res.state, 'heir_g')), beforeBrother + share, 'the brother books exactly the share');
    }
  }],
  ['Wave 121 F4 — a full reward still pays 3: an uncapped striker is awarded 10 and the brother takes round(10 x 0.25) = 3', () => {
    const e = eliteFixture();
    const s = withGangBrother(e.campaign, e.heirId);
    const beforeMain = heirJungenDarkness(heirOf(s, e.heirId));
    assert.ok(beforeMain <= 90, 'this fixture has room for the full reward');
    const target = citizenFor(s, e.heirId, 'simple_sabotage', true);
    const beforeBrother = heirJungenDarkness(heirOf(s, 'heir_g'));
    const res = jungeStrike(s, e.heirId, target.id, 'zersetzung', 'simple_sabotage', 'heir_g');
    assert.equal(res.ok, true, res.message);
    const z = res.outcome?.zersetzung;
    assert.ok(z);
    assert.equal(z.success, true);
    assert.equal(z.darknessDelta, 10, 'the full reward is still 10');
    assert.equal(heirJungenDarkness(heirOf(res.state, e.heirId)), beforeMain + 10, 'the striker keeps the full 10');
    assert.equal(z.gangDarkness, 3, 'round(10 x 0.25) = 3, unchanged');
    assert.equal(heirJungenDarkness(heirOf(res.state, 'heir_g')), beforeBrother + 3, 'the brother still takes 3');
  }],
];

test('jungenZersetzung120.test.ts — ' + CASES.length + ' cases', async () => {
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
    failures.length + ' of ' + CASES.length + ' case(s) failed in jungenZersetzung120.test.ts:' + String.fromCharCode(10) + lines.join(String.fromCharCode(10)),
    { cause: failures.map(({ error }) => error) }
  );
});
