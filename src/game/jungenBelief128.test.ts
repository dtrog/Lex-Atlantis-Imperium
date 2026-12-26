// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 128 — the darkness scale on a Junge's belief.
 *
 * Doctrine (atlantis-jungen.md:31): each point of darkness above ten adds
 * three parts in a thousand to the belief-erosion of his Zersetzung dialogue.
 * The same scale reaches the city-belief move the technique books, and the
 * receipt line says what actually moved.
 */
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
import type { JungenRiteProof } from './jungenEngine';
import { hashUnit } from './madchenKeeper';
import { moodForGrievance } from './spouseDynamics';
import {
  jungenBeliefErosionScale,
  scaleJungenBeliefMove,
  zersetzungBeliefNote,
  ZERSETZUNG_DARKNESS_BELIEF_FLOOR,
  ZERSETZUNG_DARKNESS_BELIEF_STEP,
  ZERSETZUNG_GANG_EROSION_MULTIPLIER,
  ZERSETZUNG_ROUND_TABLE,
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
  const extras = ['agent_k'].map((id, i) => ({ ...donor, id, name: 'Citizen K' + i }));
  const pool = Array.from({ length: 24 }, (_, i) => ({ ...donor, id: 'agent_x' + i, name: 'Citizen X' + i }));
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
  return { campaign: withExtraCitizens(campaign), heirId: e.heirId };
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
function withGangBrother(c: CampaignState, mainId: string, brotherId = 'heir_g'): CampaignState {
  const g = withGraduate(c, brotherId, 'Titus Vex');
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

/** Set the striker's own darkness to a known value. */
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
function citizenFor(campaign: CampaignState, heirId: string, techniqueId: string, wantSuccess: boolean): { id: string; name: string } {
  const row = ZERSETZUNG_ROUND_TABLE[techniqueId];
  for (const t of jungeTargetList(campaign, heirId)) {
    if (t.kind !== 'citizen') continue;
    const unit = hashUnit(campaign.cycle + '|' + heirId + '|' + t.id + '|zersetzung|' + techniqueId + '|0');
    if ((unit < row.chance) === wantSuccess) return { id: t.id, name: t.name };
  }
  throw new Error('no ' + (wantSuccess ? 'landed' : 'slipped') + ' ' + techniqueId + ' citizen in the fixture');
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the doctrine scale: 1 + max(0, darkness - 10) x 0.003, clamped and safe', () => {
    assert.equal(ZERSETZUNG_DARKNESS_BELIEF_STEP, 0.003);
    assert.equal(ZERSETZUNG_DARKNESS_BELIEF_FLOOR, 10);
    assert.equal(jungenBeliefErosionScale(0), 1);
    assert.equal(jungenBeliefErosionScale(10), 1, 'at ten there is no bonus yet');
    assert.equal(jungenBeliefErosionScale(11), 1.003);
    assert.equal(jungenBeliefErosionScale(50), 1.12);
    assert.equal(jungenBeliefErosionScale(65), 1.165);
    assert.equal(jungenBeliefErosionScale(80), 1.21);
    assert.equal(jungenBeliefErosionScale(100), 1.27);
    assert.equal(jungenBeliefErosionScale(250), 1.27, 'clamped to the darkness cap');
    assert.equal(jungenBeliefErosionScale(-50), 1);
    assert.equal(jungenBeliefErosionScale(Number.NaN), 1);
    assert.equal(jungenBeliefErosionScale(Number.POSITIVE_INFINITY), 1, 'non-finite darkness is safe');
    assert.ok(jungenBeliefErosionScale(80) > jungenBeliefErosionScale(50), 'the scale climbs with darkness');
  }],
  ['scaleJungenBeliefMove: exact at scale 1, rounds up above ten, sign kept, untouched axes stay absent', () => {
    assert.deepEqual(scaleJungenBeliefMove({ trust: -1 }, 1), { trust: -1 });
    assert.deepEqual(scaleJungenBeliefMove({ trust: -1 }, 1.165), { trust: -2 });
    assert.deepEqual(scaleJungenBeliefMove({ fear: 2, resentment: 1 }, 1.165), { fear: 3, resentment: 2 });
    assert.deepEqual(scaleJungenBeliefMove({ trust: -2, resentment: 2 }, 1.21), { trust: -3, resentment: 3 });
    assert.deepEqual(scaleJungenBeliefMove({ trust: -1 }, 1.27), { trust: -2 });
    assert.deepEqual(scaleJungenBeliefMove({ fear: 1, resentment: 1 }, 1.165), { fear: 2, resentment: 2 });
    assert.deepEqual(scaleJungenBeliefMove({}, 1.27), {});
    assert.deepEqual(scaleJungenBeliefMove(null, 1.27), {});
    assert.deepEqual(scaleJungenBeliefMove({ trust: 0 }, 1.27), {});
    assert.deepEqual(scaleJungenBeliefMove({ trust: -1 }, Number.NaN), { trust: -1 }, 'a broken scale is the base move');
    assert.deepEqual(scaleJungenBeliefMove({ trust: -1 }, 0.5), { trust: -1 }, 'a scale below 1 never shrinks the move');
  }],
  ['zersetzungBeliefNote: the moved axes first, then the erosion, and unchanged when nothing moved', () => {
    assert.equal(
      zersetzungBeliefNote({ trust: 50, fear: 20, resentment: 30 }, { trust: 48, fear: 20, resentment: 32 }, 29),
      'belief: trust -2, resentment +2; erosion 29',
    );
    assert.equal(
      zersetzungBeliefNote({ trust: 50, fear: 20, resentment: 30 }, { trust: 50, fear: 23, resentment: 32 }, 16),
      'belief: fear +3, resentment +2; erosion 16',
    );
    assert.equal(
      zersetzungBeliefNote({ trust: 50, fear: 20, resentment: 30 }, { trust: 50, fear: 20, resentment: 30 }, 0),
      'belief: unchanged; erosion 0',
    );
    assert.equal(zersetzungBeliefNote(null, null, -3), 'belief: unchanged; erosion 0', 'negative erosion reads as 0');
  }],
  ['darkness 0 and 10 keep the authored technique exactly: scale 1, erosion 8, trust -1', () => {
    for (const darkness of [0, 10]) {
      const e = legacyGraduate();
      const s = withStrikerDarkness(e.campaign, e.heirId, darkness);
      const beforeBelief = s.propagandaBelief ?? { trust: 0, fear: 0, resentment: 0 };
      const target = citizenFor(s, e.heirId, 'simple_sabotage', true);
      const r = jungeStrike(s, e.heirId, target.id, 'zersetzung', 'simple_sabotage');
      assert.equal(r.ok, true, r.message);
      const z = r.outcome?.zersetzung;
      assert.ok(z);
      assert.equal(z.success, true);
      assert.equal(z.beliefScale, 1, 'darkness ' + darkness + ' is at or below the floor');
      assert.equal(z.beliefErosion, 8, 'the authored simple_sabotage erosion');
      assert.equal(r.state.propagandaBelief?.trust, beforeBelief.trust - 1, 'trust lands at -1');
      assert.equal(z.beliefNote, 'belief: trust -1; erosion 8');
    }
  }],
  ['darkness 80 scales the same strike: 8 -> 10 erosion, trust -1 -> -2, the receipt says so, the rite proof stores 10', () => {
    const e = legacyGraduate();
    const s = withStrikerDarkness(e.campaign, e.heirId, 80);
    const beforeBelief = s.propagandaBelief ?? { trust: 0, fear: 0, resentment: 0 };
    const target = citizenFor(s, e.heirId, 'simple_sabotage', true);
    const r = jungeStrike(s, e.heirId, target.id, 'zersetzung', 'simple_sabotage');
    assert.equal(r.ok, true, r.message);
    const z = r.outcome?.zersetzung;
    assert.ok(z);
    assert.equal(z.success, true);
    assert.equal(z.beliefScale, 1.21, '1 + (80 - 10) x 0.003');
    assert.equal(z.beliefErosion, 10, '8 x 1.21 = 9.68 -> 10');
    assert.equal(r.state.propagandaBelief?.trust, beforeBelief.trust - 2, 'trust -1 x 1.21 rounds up to -2');
    assert.equal(z.beliefNote, 'belief: trust -2; erosion 10');
    assert.match(r.message, /belief: trust -2; erosion 10\.$/);
    const after = heirOf(r.state, e.heirId);
    assert.equal(after?.jungen?.mindRites?.zersetzung?.beliefErosion, 10, 'the auto-sealed rite keeps the scaled number');
  }],
  ['darkness 80 character_assassination: erosion 24 -> 29, trust -3 and resentment +3', () => {
    const e = legacyGraduate();
    const s = withStrikerDarkness(e.campaign, e.heirId, 80);
    const beforeBelief = s.propagandaBelief ?? { trust: 0, fear: 0, resentment: 0 };
    const target = citizenFor(s, e.heirId, 'character_assassination', true);
    const r = jungeStrike(s, e.heirId, target.id, 'zersetzung', 'character_assassination');
    assert.equal(r.ok, true, r.message);
    const z = r.outcome?.zersetzung;
    assert.ok(z);
    assert.equal(z.success, true);
    assert.equal(z.beliefScale, 1.21);
    assert.equal(z.beliefErosion, 29, '24 x 1.21 = 29.04 -> 29');
    assert.equal(r.state.propagandaBelief?.trust, beforeBelief.trust - 3, 'trust -2 x 1.21 = 2.42 -> -3');
    assert.equal(r.state.propagandaBelief?.resentment, beforeBelief.resentment + 3, 'resentment 2 x 1.21 = 2.42 -> +3');
    assert.equal(z.beliefNote, 'belief: trust -3, resentment +3; erosion 29');
    assert.match(r.message, /belief: trust -3, resentment \+3; erosion 29/);
  }],
  ['a slipped strike carries no belief line, no beliefNote and no belief move', () => {
    const e = legacyGraduate();
    const s = withStrikerDarkness(e.campaign, e.heirId, 80);
    const beforeBeliefJson = JSON.stringify(s.propagandaBelief ?? null);
    const target = citizenFor(s, e.heirId, 'hiring_actors', false);
    const r = jungeStrike(s, e.heirId, target.id, 'zersetzung', 'hiring_actors');
    assert.equal(r.ok, true, r.message);
    const z = r.outcome?.zersetzung;
    assert.ok(z);
    assert.equal(z.success, false);
    assert.equal(z.beliefErosion, 0);
    assert.equal(z.beliefNote, undefined, 'no receipt on a slip');
    assert.equal(z.beliefScale, 1, 'no scale is computed for a slip');
    assert.equal(/belief/i.test(r.message), false, 'the slip message never claims a belief move');
    assert.equal(JSON.stringify(r.state.propagandaBelief ?? null), beforeBeliefJson, 'the city belief is untouched');
  }],
  ['the gang +25% multiplies on top of the darkness scale and leaves beliefScale as the solo scale', () => {
    const e = legacyGraduate();
    const s = withStrikerDarkness(withGangBrother(e.campaign, e.heirId), e.heirId, 80);
    const target = citizenFor(s, e.heirId, 'simple_sabotage', true);
    const r = jungeStrike(s, e.heirId, target.id, 'zersetzung', 'simple_sabotage', 'heir_g');
    assert.equal(r.ok, true, r.message);
    const z = r.outcome?.zersetzung;
    assert.ok(z);
    assert.equal(z.success, true);
    assert.equal(z.beliefScale, 1.21, 'the scale is the striker darkness only');
    assert.equal(
      z.beliefErosion,
      Math.round(ZERSETZUNG_ROUND_TABLE.simple_sabotage.beliefErosion * 1.21 * ZERSETZUNG_GANG_EROSION_MULTIPLIER),
      '8 x 1.21 x 1.25 = 12.1 -> 12',
    );
    assert.equal(z.beliefErosion, 12);
    assert.match(r.message, /stood with him/);
  }],
  ['the elite who sealed the four rites strikes at darkness 65 and scale 1.165', () => {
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
    assert.ok(citizen);
    const proofs: Record<(typeof JUNGEN_RITE_ORDER)[number], JungenRiteProof> = {
      zersetzung: { targetId: citizen.id, targetName: citizen.name },
      torture: { victimId: citizen.id, targetName: citizen.name },
      interrogation: { prisonerId: 'prisoner_rite', infoYield: 10 },
      splicing: { beastId: 'wolf', subjectId: 'slave_rite', subjectKind: 'slave', mutagenId: 'mutagen_mild' },
    };
    for (const kind of JUNGEN_RITE_ORDER) {
      const sealed = performJungenRite(s, e.heirId, kind, proofs[kind]);
      assert.equal(sealed.ok, true, sealed.message);
      s = sealed.state;
    }
    for (let i = 0; i < 4; i += 1) s = stepJungenTraining(s);
    assert.equal(isGraduatedJunge(heirOf(s, e.heirId)), true, 'fixture graduates');
    const dark = heirJungenDarkness(heirOf(s, e.heirId));
    assert.equal(dark, 65, '18 + 12 + 15 + 20 from the four sealed rites');
    assert.equal(jungenBeliefErosionScale(dark), 1.165);
    const full = withExtraCitizens(s);
    const target = citizenFor(full, e.heirId, 'simple_sabotage', true);
    const r = jungeStrike(full, e.heirId, target.id, 'zersetzung', 'simple_sabotage');
    assert.equal(r.ok, true, r.message);
    const z = r.outcome?.zersetzung;
    assert.ok(z);
    assert.equal(z.beliefScale, 1.165);
    assert.equal(z.beliefErosion, 9, '8 x 1.165 = 9.32 -> 9');
  }],
];

test('jungenBelief128.test.ts — ' + CASES.length + ' cases', async () => {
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
    failures.length + ' of ' + CASES.length + ' case(s) failed in jungenBelief128.test.ts:' + String.fromCharCode(10) + lines.join(String.fromCharCode(10)),
    { cause: failures.map(({ error }) => error) }
  );
});
