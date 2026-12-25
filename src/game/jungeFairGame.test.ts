// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  enrollInJungen,
  heirJungenDarkness,
  isGraduatedJunge,
  JUNGEN_RITE_ORDER,
  performJungenRite,
  stepJungenTraining,
} from './jungenEngine';
import { heirJungenHeat } from './jungenMissionBoard';
import { hashUnit } from './madchenKeeper';
import { moodForGrievance } from './spouseDynamics';
import { normalizeCampaign } from './saveSystem';
import {
  JUNGE_STRIKE_METHOD_TABLE,
  jungeStrike,
  jungeTargetList,
  rollJungeDarkness,
  type JungeStrikeMethod,
  type JungeStrikeTarget,
} from './jungeTargetOps';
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
  // Wave 116 — four drills AND the four sealed mind rites make the Elite.
  for (const kind of JUNGEN_RITE_ORDER) s = performJungenRite(s, e.heirId, kind).state;
  for (let i = 0; i < 4; i += 1) s = stepJungenTraining(s);
  assert.equal(isGraduatedJunge(s.dynasty.heirs.find((h) => h.id === e.heirId)), true, 'fixture graduates');
  return { campaign: withExtraCitizens(s), heirId: e.heirId };
}

/**
 * Find a deterministic citizen target whose seeded strike roll lands on the
 * wanted side (success or failure) for the given method — no Math.random.
 */
function targetWhere(
  campaign: CampaignState,
  heirId: string,
  method: JungeStrikeMethod,
  wantSuccess: boolean,
): JungeStrikeTarget {
  const spec = JUNGE_STRIKE_METHOD_TABLE[method];
  const cycle = campaign.cycle;
  for (let i = 0; i < 24; i += 1) {
    const id = `agent_x${i}`;
    const unit = hashUnit(`${cycle}|${heirId}|${id}|${method}|junge_strike`);
    if ((unit < spec.chance) === wantSuccess) {
      const t = jungeTargetList(campaign, heirId).find((x) => x.id === id);
      if (t) return t;
    }
  }
  throw new Error(`no deterministic ${wantSuccess ? 'success' : 'failure'} target for ${method}`);
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['rollJungeDarkness: seeded 6–12, deterministic, applied through addJungenDarkness', () => {
    const e = enrolledFixture();
    const expected = hashUnit(`${e.campaign.cycle}|${e.heirId}|junge-darkness-roll`);
    const res = rollJungeDarkness(e.campaign, e.heirId);
    const again = rollJungeDarkness(e.campaign, e.heirId);
    assert.equal(res.ok, true);
    assert.equal(again.roll, res.roll, 'the die is seeded, not random');
    assert.equal(res.roll, 6 + Math.floor(expected * 7), 'the roll is the hashUnit mirror');
    assert.ok(res.roll >= 6 && res.roll <= 12, `roll ${res.roll} sits in 6..12`);
    assert.equal(heirJungenDarkness(res.state.dynasty.heirs[0]), res.roll, 'darkness books the roll');
    assert.match(res.message, /darkness die/);
  }],
  ['rollJungeDarkness refuses an unenrolled or unknown heir without touching state', () => {
    const e = enrolledFixture();
    const outsider = rollJungeDarkness(e.campaign, 'heir_ghost');
    assert.equal(outsider.ok, false);
    assert.equal(outsider.state, e.campaign, 'state untouched for an unknown heir');
    const unenrolled = { ...e.campaign, dynasty: { ...e.campaign.dynasty, heirs: [heir({ id: 'heir_u', name: 'Ungo Vex' })] } };
    const refused = rollJungeDarkness(unenrolled, 'heir_u');
    assert.equal(refused.ok, false);
    assert.match(refused.message, /Atlantis Jungen/);
    assert.equal(refused.state, unenrolled, 'state untouched for a non-enrolled heir');
  }],
  ['rollJungeDarkness clamps at the darkness ceiling', () => {
    const e = enrolledFixture();
    const before = e.campaign.dynasty.heirs[0];
    const nearMax = {
      ...e.campaign,
      dynasty: {
        ...e.campaign.dynasty,
        heirs: [{
          ...before,
          jungen: {
            ...(before.jungen ?? {}),
            enrolled: before.jungen?.enrolled ?? true,
            trainingCycles: before.jungen?.trainingCycles ?? 0,
            graduated: before.jungen?.graduated ?? false,
            darkness: 97,
          },
        }],
      },
    };
    const res = rollJungeDarkness(nearMax, e.heirId);
    assert.equal(res.ok, true);
    assert.equal(heirJungenDarkness(res.state.dynasty.heirs[0]), 100, 'darkness clamps at 100');
  }],
  ['jungeTargetList: citizens, beasts, pets, family, the consort and the hired psychiatrist — never the executor', () => {
    const sibling = heir({ id: 'heir_sib', name: 'Marcellus Vex' });
    const e = enrolledFixture();
    const campaign = {
      ...e.campaign,
      dynasty: { ...e.campaign.dynasty, heirs: [e.campaign.dynasty.heirs[0], sibling] },
    };
    const list = jungeTargetList(campaign, e.heirId);
    const ids = list.map((t) => t.id);
    assert.ok(!ids.includes(e.heirId), 'the executor is never fair game');
    assert.ok(ids.includes('heir_sib'), 'other heirs are fair game');
    assert.ok(ids.includes('pet_p') && ids.includes('pet_b'), 'pets and beasts are fair game');
    assert.ok(ids.includes('agent_livia'), 'the consort is fair game');
    assert.ok(ids.includes('family_psychiatrist'), 'the hired psychiatrist is fair game');
    const kind = (k: string) => list.find((t) => t.kind === k);
    assert.equal(kind('pet')?.id, 'pet_p');
    assert.equal(kind('beast')?.id, 'pet_b');
    assert.equal(kind('heir')?.id, 'heir_sib');
    assert.equal(kind('spouse')?.id, 'agent_livia');
    assert.equal(kind('psychiatrist')?.id, 'family_psychiatrist');
    assert.ok(list.some((t) => t.kind === 'citizen'), 'named citizens are fair game');
    const dismissed = { ...campaign, familyPsychiatrist: null };
    assert.ok(!jungeTargetList(dismissed, e.heirId).some((t) => t.kind === 'psychiatrist'), 'no shrink without a hire');
  }],
  ['jungeStrike refuses a Junge who has not earned Junge · Elite', () => {
    const e = enrolledFixture();
    const res = jungeStrike(e.campaign, e.heirId, 'agent_k', 'torture');
    assert.equal(res.ok, false);
    assert.match(res.message, /Elite/);
    assert.equal(res.state, e.campaign, 'state untouched');
  }],
  ['jungeStrike refuses unknown methods, unknown targets and a bare purse', () => {
    const e = eliteFixture();
    const badMethod = jungeStrike(e.campaign, e.heirId, 'agent_k', 'arson');
    assert.equal(badMethod.ok, false);
    assert.match(badMethod.message, /Unknown strike method/);
    const badTarget = jungeStrike(e.campaign, e.heirId, 'nobody', 'torture');
    assert.equal(badTarget.ok, false);
    assert.match(badTarget.message, /fair-game target/);
    const broke = { ...e.campaign, dinarii: 10 };
    const poor = jungeStrike(broke, e.heirId, 'agent_k', 'torture');
    assert.equal(poor.ok, false);
    assert.match(poor.message, /90 DA/);
    assert.equal(poor.state, broke, 'state untouched for a bare purse');
  }],
  ['jungeStrike: torture lands on a citizen — the victim is booked into the remains ledger', () => {
    const e = eliteFixture();
    const spec = JUNGE_STRIKE_METHOD_TABLE.torture;
    const target = targetWhere(e.campaign, e.heirId, 'torture', true);
    const beforeNotoriety = e.campaign.notoriety ?? 0;
    const beforeDark = heirJungenDarkness(e.campaign.dynasty.heirs.find((h) => h.id === e.heirId));
    const beforeHeat = heirJungenHeat(e.campaign.dynasty.heirs.find((h) => h.id === e.heirId));
    const res = jungeStrike(e.campaign, e.heirId, target.id, 'torture');
    assert.equal(res.ok, true);
    assert.equal(res.outcome?.success, true);
    assert.equal(res.outcome?.roll, hashUnit(`${e.campaign.cycle}|${e.heirId}|${target.id}|torture|junge_strike`));
    assert.equal(res.outcome?.removed, true, 'torture kills');
    const afterAgent = res.state.autonomousAgents.find((a) => a.id === target.id);
    assert.equal(afterAgent, undefined, 'the citizen leaves the Polity roll');
    assert.ok((res.state.remains ?? []).some((r) => r.name === target.name), 'the body is in the remains ledger');
    assert.equal(res.state.dinarii, e.campaign.dinarii - spec.cost, 'the coin is spent');
    const junge = res.state.dynasty.heirs.find((h) => h.id === e.heirId);
    assert.equal(heirJungenDarkness(junge), beforeDark + spec.darkness);
    assert.equal(heirJungenHeat(junge), beforeHeat + spec.heat);
    assert.ok(res.state.deeds.some((d) => d.kind === 'torture'), 'the torture deed books');
    assert.ok(res.state.notoriety > beforeNotoriety, 'notoriety climbs with the deed');
    assert.ok(junge?.jungen?.operations?.some((op) => op.kind === 'strike'), 'the operation books');
    assert.match(res.message, /torture/);
  }],
  ['jungeStrike: a slipped torture spends the coin and books fail heat only', () => {
    const e = eliteFixture();
    const spec = JUNGE_STRIKE_METHOD_TABLE.torture;
    const target = targetWhere(e.campaign, e.heirId, 'torture', false);
    const res = jungeStrike(e.campaign, e.heirId, target.id, 'torture');
    const beforeDark = heirJungenDarkness(e.campaign.dynasty.heirs.find((h) => h.id === e.heirId));
    const beforeHeat = heirJungenHeat(e.campaign.dynasty.heirs.find((h) => h.id === e.heirId));
    assert.equal(res.ok, true);
    assert.equal(res.outcome?.success, false);
    assert.equal(res.outcome?.removed, false);
    assert.ok(res.state.autonomousAgents.some((a) => a.id === target.id), 'the citizen survives');
    assert.equal(res.state.dinarii, e.campaign.dinarii - spec.cost, 'the coin is spent');
    const junge = res.state.dynasty.heirs.find((h) => h.id === e.heirId);
    assert.equal(heirJungenDarkness(junge), beforeDark, 'no darkness on a failure');
    assert.equal(heirJungenHeat(junge), beforeHeat + spec.failHeat, 'fail heat books');
    assert.ok(!res.state.deeds.some((d) => d.kind === 'torture'), 'no deed on a failure');
    assert.ok(junge?.jungen?.operations?.some((op) => op.kind === 'strike' && op.success === false));
  }],
  ['jungeStrike: zersetzung lands on a sibling — the bond falls, nothing is removed', () => {
    const e = eliteFixture();
    const sibling = heir({ id: 'heir_sib', name: 'Marcellus Vex' });
    const campaign = {
      ...e.campaign,
      dynasty: { ...e.campaign.dynasty, heirs: [...e.campaign.dynasty.heirs, sibling] },
    };
    const unit = hashUnit(`${campaign.cycle}|${e.heirId}|heir_sib|zersetzung|junge_strike`);
    const res = jungeStrike(campaign, e.heirId, 'heir_sib', 'zersetzung');
    assert.equal(res.ok, true);
    const landed = unit < JUNGE_STRIKE_METHOD_TABLE.zersetzung.chance;
    assert.equal(res.outcome?.success, landed, 'the seeded roll decides the outcome');
    assert.ok(res.state.dynasty.heirs.some((h) => h.id === 'heir_sib'), 'the sibling is never removed');
    if (landed) {
      const after = res.state.dynasty.heirs.find((h) => h.id === 'heir_sib');
      assert.equal(after?.affinity, sibling.affinity - 6, 'affinity falls 6');
      assert.ok(res.state.deeds.some((d) => d.kind === 'zersetzung'), 'the zersetzung deed books');
    }
  }],
  ['jungeStrike: zersetzung lands — propagandaBelief moves and the citizen\'s affinity falls', () => {
    const e = eliteFixture();
    const spec = JUNGE_STRIKE_METHOD_TABLE.zersetzung;
    const target = targetWhere(e.campaign, e.heirId, 'zersetzung', true);
    const beforeAgent = e.campaign.autonomousAgents.find((a) => a.id === target.id);
    assert.ok(beforeAgent, 'the fixture target is on the roster');
    const beforeBelief = e.campaign.propagandaBelief ?? { trust: 0, fear: 0, resentment: 0 };
    const beforeDark = heirJungenDarkness(e.campaign.dynasty.heirs.find((h) => h.id === e.heirId));
    const beforeHeat = heirJungenHeat(e.campaign.dynasty.heirs.find((h) => h.id === e.heirId));
    const beforePsyche = beforeAgent?.psyche ?? 100;
    const res = jungeStrike(e.campaign, e.heirId, target.id, 'zersetzung');
    assert.equal(res.ok, true);
    assert.equal(res.outcome?.success, true);
    assert.equal(res.outcome?.removed, false, 'zersetzung never removes');
    const afterAgent = res.state.autonomousAgents.find((a) => a.id === target.id);
    assert.equal(afterAgent?.relationship.affinity, beforeAgent?.relationship.affinity - 6, 'affinity falls 6');
    assert.equal(afterAgent?.psyche, beforePsyche - 40, 'the mind takes 40 trauma');
    assert.equal(res.state.propagandaBelief?.trust, beforeBelief.trust - 1, 'trust falls 1');
    assert.equal(res.state.propagandaBelief?.resentment, beforeBelief.resentment + 1, 'resentment climbs 1');
    assert.ok(res.state.deeds.some((d) => d.kind === 'zersetzung'), 'the zersetzung deed books');
    const junge = res.state.dynasty.heirs.find((h) => h.id === e.heirId);
    assert.equal(heirJungenDarkness(junge), beforeDark + spec.darkness);
    assert.equal(heirJungenHeat(junge), beforeHeat + spec.heat);
  }],
  ['jungeStrike: torture lands on the consort — grievance climbs and the mood re-reads', () => {
    const e = eliteFixture();
    const spec = JUNGE_STRIKE_METHOD_TABLE.torture;
    const consort = jungeTargetList(e.campaign, e.heirId).find((t) => t.kind === 'spouse');
    assert.ok(consort, 'the consort is on the list');
    const beforeGrievance = e.campaign.spouseState?.grievance ?? 0;
    const unit = hashUnit(`${e.campaign.cycle}|${e.heirId}|${consort?.id}|torture|junge_strike`);
    const res = jungeStrike(e.campaign, e.heirId, consort?.id ?? '', 'torture');
    assert.equal(res.ok, true);
    const landed = unit < spec.chance;
    assert.equal(res.outcome?.success, landed, 'the seeded roll decides the outcome');
    if (landed) {
      assert.equal(res.state.spouseState?.grievance, beforeGrievance + 15, 'grievance climbs 15');
      assert.equal(res.state.spouseState?.mood, moodForGrievance(beforeGrievance + 15), 'the mood re-reads');
      assert.ok(res.state.deeds.some((d) => d.kind === 'torture'), 'the torture deed books');
    } else {
      assert.equal(res.state.spouseState?.grievance, beforeGrievance, 'a slip leaves the grievance untouched');
    }
  }],
  ['jungeStrike: zersetzung lands on a pet — loyalty falls, the pet survives', () => {
    const e = eliteFixture();
    const spec = JUNGE_STRIKE_METHOD_TABLE.zersetzung;
    const unit = hashUnit(`${e.campaign.cycle}|${e.heirId}|pet_p|zersetzung|junge_strike`);
    const res = jungeStrike(e.campaign, e.heirId, 'pet_p', 'zersetzung');
    assert.equal(res.ok, true);
    const landed = unit < spec.chance;
    assert.equal(res.outcome?.success, landed, 'the seeded roll decides the outcome');
    if (landed) {
      const pet = res.state.pets.find((p) => p.id === 'pet_p');
      assert.equal(pet?.loyalty, 54, 'loyalty falls 6 (60 → 54)');
      assert.ok(res.state.deeds.some((d) => d.kind === 'zersetzung'), 'the zersetzung deed books');
    } else {
      assert.equal(res.state.pets.find((p) => p.id === 'pet_p')?.loyalty, 60, 'a slip leaves the pet loyal');
    }
  }],
  ['the family psychiatrist is fair game only while hired; torture breaks her will, not her life', () => {
    const e = eliteFixture();
    assert.ok(jungeTargetList(e.campaign, e.heirId).some((t) => t.kind === 'psychiatrist'));
    const unit = hashUnit(`${e.campaign.cycle}|${e.heirId}|family_psychiatrist|torture|junge_strike`);
    const res = jungeStrike(e.campaign, e.heirId, 'family_psychiatrist', 'torture');
    assert.equal(res.ok, true);
    const landed = unit < JUNGE_STRIKE_METHOD_TABLE.torture.chance;
    assert.equal(res.outcome?.success, landed, 'the seeded roll decides the outcome');
    assert.equal(res.outcome?.removed, false, 'the hire is never removed by the cell');
    assert.equal(res.state.familyPsychiatrist?.hired, true, 'the post survives either way');
    const junge = res.state.dynasty.heirs.find((h) => h.id === e.heirId);
    assert.ok(heirJungenHeat(junge) > 0, 'heat books for the attempt');
    const dismissed = { ...e.campaign, familyPsychiatrist: null };
    assert.ok(!jungeTargetList(dismissed, e.heirId).some((t) => t.kind === 'psychiatrist'));
  }],
  ['jungeStrike operations survive save normalization', () => {
    const e = eliteFixture();
    const res = jungeStrike(e.campaign, e.heirId, 'pet_p', 'torture');
    assert.equal(res.ok, true);
    const norm = normalizeCampaign(res.state);
    const junge = norm.dynasty.heirs.find((h) => h.id === e.heirId);
    assert.ok(junge?.jungen?.operations?.some((op) => op.kind === 'strike'), 'the strike record normalizes');
    assert.equal(heirJungenHeat(junge), heirJungenHeat(res.state.dynasty.heirs.find((h) => h.id === e.heirId)), 'heat normalizes intact');
  }],
];

test(`jungeFairGame.test.ts — ${CASES.length} cases`, async () => {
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
    failures.length + ' of ' + CASES.length + ' case(s) failed in ' + 'jungeFairGame.test.ts' + ':\n' + lines.join('\n'),
    { cause: failures.map(({ error }) => error) }
  );
});
