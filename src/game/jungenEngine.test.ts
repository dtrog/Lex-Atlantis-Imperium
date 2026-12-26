// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  addJungenDarkness,
  checkJungenShadowSeizure,
  enrollInJungen,
  graduateJungenIfReady,
  hasJungenPotential,
  heirJungenDarkness,
  isGraduatedJunge,
  JUNGEN_DARKNESS_MAX,
  JUNGEN_DARKNESS_RISE,
  JUNGEN_GRADUATE_GLORY,
  JUNGEN_GRADUATE_REWARD_DA,
  JUNGEN_POTENTIAL,
  JUNGEN_PSYCHIATRIST_MAX_SESSIONS,
  JUNGEN_RITE_ORDER,
  JUNGEN_SHADOW_SEIZURE_DROP_MAX,
  JUNGEN_SHADOW_SEIZURE_DROP_MIN,
  JUNGEN_SHADOW_SEIZURE_THRESHOLD,
  JUNGEN_TRAINING_CYCLES,
  jungePsychiatristRoll,
  pickJungenSeizureVictim,
  performJungenRite,
  stepJungenTraining,
  treatJungeDarkness,
} from './jungenEngine';
import { normalizeCampaign, normalizeJungenRecord } from './saveSystem';
import type { CampaignState, DynastyHeir } from './types';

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

const withHeir = (h: DynastyHeir): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  return { ...base, dynasty: { ...base.dynasty, heirs: [h] } };
};

const withHeirs = (hs: DynastyHeir[]): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  return { ...base, dynasty: { ...base.dynasty, heirs: hs } };
};

const enrolled = (overrides: Partial<DynastyHeir> = {}, darkness = 0): CampaignState => {
  const res = enrollInJungen(withHeir(heir(overrides)), overrides.id ?? 'heir_j');
  assert.equal(res.ok, true, 'fixture enrolment succeeds');
  return darkness === 0 ? res.state : addJungenDarkness(res.state, overrides.id ?? 'heir_j', darkness);
};

/** Wave 118 — the sample proof the four rites now demand: a citizen, a prisoner, a slave, a mutagen. */
const withRiteProofs = (state: CampaignState): CampaignState => ({
  ...state,
  dinarii: Math.max(state.dinarii ?? 0, 200),
  prisoners: [
    ...(state.prisoners ?? []),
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
    ...(state.slaves ?? []),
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
});

/** Wave 116 — seal the four mind rites in order; Wave 118 makes each proof name a real target. */
const withRites = (state: CampaignState, heirId = 'heir_j'): CampaignState => {
  const purse = state.dinarii;
  let s = withRiteProofs(state);
  const citizen = s.autonomousAgents[0];
  assert.ok(citizen, 'the fixture has a citizen to name');
  for (const kind of JUNGEN_RITE_ORDER) {
    const proof =
      kind === 'zersetzung'
        ? { targetId: citizen.id, targetName: citizen.name }
        : kind === 'torture'
          ? { victimId: citizen.id, targetName: citizen.name }
          : kind === 'interrogation'
            ? { prisonerId: 'prisoner_rite', infoYield: 10 }
            : { beastId: 'wolf', subjectId: 'slave_rite', subjectKind: 'slave' as const, mutagenId: 'mutagen_mild' };
    const res = performJungenRite(s, heirId, kind, proof);
    assert.equal(res.ok, true, res.message);
    s = res.state;
  }
  // The drill is a fixture: the splice's purse cost is not what this test reads.
  return { ...s, dinarii: purse };
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the Jungen gate takes a son of intellect and cunning at exactly 16', () => {
    assert.equal(JUNGEN_POTENTIAL, 16, 'the gate is intellect + cunning >= 16');
    const atGate = hasJungenPotential(heir());
    assert.equal(atGate.potential, true, 'sum 16 clears the gate');
    assert.match(atGate.reason, /Mind 16/);
    const short = heir({
      id: 'heir_short',
      stats: { might: 8, agility: 6, intellect: 9, charisma: 5, cunning: 6, resilience: 4 },
    });
    const refused = hasJungenPotential(short);
    assert.equal(refused.potential, false, 'sum 15 falls short');
    assert.match(refused.reason, /\(15\)/);
    assert.match(refused.reason, /16/);
  }],
  ['a daughter is refused the Jungen however sharp her mind', () => {
    const daughter = heir({
      id: 'heir_f',
      name: 'Julia Vex',
      gender: 'female',
      stats: { might: 5, agility: 5, intellect: 10, charisma: 5, cunning: 8, resilience: 4 },
    });
    const check = hasJungenPotential(daughter);
    assert.equal(check.potential, false, 'intellect 10 + cunning 8 = 18, but the Jungen take sons only');
    assert.match(check.reason, /sons only/);
    const state = withHeir(daughter);
    const res = enrollInJungen(state, 'heir_f');
    assert.equal(res.ok, false);
    assert.equal(res.state, state, 'a refused enrolment returns the campaign by reference');
    assert.equal(res.state.dynasty.heirs[0].jungen, undefined, 'no jungen record is written on refusal');
    assert.match(res.message, /sons only/);
  }],
  ['a boy already of the Jungen cannot be enrolled twice', () => {
    const first = enrollInJungen(withHeir(heir()), 'heir_j');
    assert.equal(first.ok, true);
    assert.equal(first.state.dynasty.heirs[0].jungen?.enrolled, true);
    assert.equal(first.state.dynasty.heirs[0].jungen?.trainingCycles, 0);
    const drilled = stepJungenTraining(first.state);
    const again = enrollInJungen(drilled, 'heir_j');
    assert.equal(again.ok, false);
    assert.equal(again.state, drilled, 'the second enrolment changes nothing');
    assert.match(again.message, /already of the Jungen/);
    assert.equal(again.state.dynasty.heirs[0].jungen?.trainingCycles, 1, 'a refused enrolment never resets his drills');
    assert.equal(enrollInJungen(withHeir(heir()), 'nobody').ok, false, 'unknown heir is refused');
  }],
  ['a second son of mind enrols independently of the first', () => {
    const second = heir({
      id: 'heir_j2',
      name: 'Quintus Vex',
      stats: { might: 6, agility: 5, intellect: 9, charisma: 5, cunning: 8, resilience: 4 }, // 17
    });
    let state = withHeirs([heir(), second]);
    state = enrollInJungen(state, 'heir_j').state;
    state = enrollInJungen(state, 'heir_j2').state;
    assert.deepEqual(
      state.dynasty.heirs.map((h) => h.jungen?.enrolled),
      [true, true],
      'both sons are enrolled'
    );
    state = stepJungenTraining(state);
    assert.deepEqual(
      state.dynasty.heirs.map((h) => h.jungen?.trainingCycles),
      [1, 1],
      'the camp drills every enrolled Junge'
    );
    assert.equal(enrollInJungen(state, 'heir_j2').ok, false, 'the second is just as protected against a double enrolment');
  }],
  ['each cycle of drills advances a Junge one training cycle', () => {
    let state = enrolled();
    assert.equal(state.dynasty.heirs[0].jungen?.trainingCycles, 0);
    state = stepJungenTraining(state);
    assert.equal(state.dynasty.heirs[0].jungen?.trainingCycles, 1);
    assert.equal(state.dynasty.heirs[0].jungen?.graduated, false);
    state = stepJungenTraining(state);
    assert.equal(state.dynasty.heirs[0].jungen?.trainingCycles, 2);
    state = stepJungenTraining(state);
    assert.equal(state.dynasty.heirs[0].jungen?.trainingCycles, 3);
    assert.equal(state.dynasty.heirs[0].jungen?.graduated, false, 'three drills are not four');
  }],
  ['four training cycles graduate a Junge with the +30 DA purse and +5 glory, exactly once', () => {
    assert.equal(JUNGEN_TRAINING_CYCLES, 4);
    assert.equal(JUNGEN_GRADUATE_REWARD_DA, 30);
    assert.equal(JUNGEN_GRADUATE_GLORY, 5);
    let state = enrolled();
    state = { ...state, arenaRecord: { tournamentsHeld: 2, tournamentsWon: 1, spectacleHigh: 40, crowdFervor: 30 } };
    const purse = state.dinarii;
    for (let i = 0; i < JUNGEN_TRAINING_CYCLES - 1; i += 1) state = stepJungenTraining(state);
    assert.equal(state.dinarii, purse, 'no purse before the fourth drill');
    assert.equal(graduateJungenIfReady(state, 'heir_j'), state, 'not ready at three drills');
    state = stepJungenTraining(state);
    assert.equal(state.dynasty.heirs[0].jungen?.trainingCycles, JUNGEN_TRAINING_CYCLES);
    assert.equal(state.dynasty.heirs[0].jungen?.graduated, false, 'four drills alone do not graduate');
    assert.equal(state.dinarii, purse, 'no purse without the four sealed rites');
    const sealed = withRites(state);
    assert.equal(isGraduatedJunge(sealed.dynasty.heirs[0]), false, 'sealing the rites is not yet the graduation');
    state = graduateJungenIfReady(sealed, 'heir_j');
    const h = state.dynasty.heirs[0];
    assert.equal(h.jungen?.graduated, true);
    assert.equal(isGraduatedJunge(h), true);
    assert.equal(state.dinarii, purse + JUNGEN_GRADUATE_REWARD_DA, '+30 DA once the fourth drill and four rites are done');
    assert.equal(state.arenaRecord?.crowdFervor, 30 + JUNGEN_GRADUATE_GLORY, '+5 glory');
    assert.equal(state.arenaRecord?.tournamentsHeld, 2, 'existing arena record counters are preserved');
    assert.match(state.markusBriefing, /Junge · Elite/);
    const after = state.dinarii;
    state = stepJungenTraining(state);
    state = graduateJungenIfReady(state, 'heir_j');
    assert.equal(state.dinarii, after, 'the graduated latch prevents a second payout');
    assert.equal(state.dynasty.heirs[0].jungen?.trainingCycles, JUNGEN_TRAINING_CYCLES, 'a graduate is never drilled again');
  }],
  ['darkness rises by each rite table amount and the meter clamps to 0–100', () => {
    assert.deepEqual(JUNGEN_DARKNESS_RISE, { zersetzung: 18, torture: 12, interrogation: 15, splicing: 20 });
    assert.equal(JUNGEN_DARKNESS_MAX, 100);
    let state = enrolled();
    state = addJungenDarkness(state, 'heir_j', JUNGEN_DARKNESS_RISE.zersetzung);
    assert.equal(heirJungenDarkness(state.dynasty.heirs[0]), 18);
    state = addJungenDarkness(state, 'heir_j', JUNGEN_DARKNESS_RISE.interrogation);
    assert.equal(heirJungenDarkness(state.dynasty.heirs[0]), 33, 'rites accumulate');
    const clampedHigh = addJungenDarkness(state, 'heir_j', 500);
    assert.equal(heirJungenDarkness(clampedHigh.dynasty.heirs[0]), 100, 'never above 100');
    const clampedLow = addJungenDarkness(state, 'heir_j', -500);
    assert.equal(heirJungenDarkness(clampedLow.dynasty.heirs[0]), 0, 'never below 0');
    const plain = withHeir(heir());
    assert.equal(addJungenDarkness(plain, 'heir_j', 10), plain, 'a boy not of the Jungen is untouched');
    assert.equal(addJungenDarkness(state, 'nobody', 10), state, 'an unknown heir is untouched');
    assert.equal(heirJungenDarkness(enrolled().dynasty.heirs[0]), 0, 'the input campaign was never mutated');
  }],
  ['the Psychiatrist eases d6+3 of darkness but only four sessions', () => {
    assert.equal(JUNGEN_PSYCHIATRIST_MAX_SESSIONS, 4);
    let state: CampaignState = {
      ...enrolled({}, 60),
      familyPsychiatrist: { hired: true, quality: 2, cycles: 0, treated: [] },
    };
    const die = jungePsychiatristRoll(state, 'heir_j', 0);
    assert.ok(die >= 1 && die <= 6, 'the die is a d6');
    const first = treatJungeDarkness(state, 'heir_j');
    assert.equal(first.ok, true);
    assert.equal(first.reduced, die + 3, 'the session sheds d6+3');
    assert.equal(heirJungenDarkness(first.state.dynasty.heirs[0]), 60 - (die + 3));
    assert.equal(first.state.dynasty.heirs[0].jungen?.psychiatristSessions, 1);
    const replay = treatJungeDarkness(first.state, 'heir_j');
    assert.equal(replay.ok, false, 'one session per cycle');
    assert.match(replay.message, /already sat with/);
    assert.equal(replay.reduced, 0);
    const noDoctor = treatJungeDarkness(
      { ...first.state, cycle: first.state.cycle + 1, familyPsychiatrist: null },
      'heir_j'
    );
    assert.equal(noDoctor.ok, false, 'no hired psychiatrist, no session');
    assert.match(noDoctor.message, /No family psychiatrist is hired/);
    state = first.state;
    let expected = 60 - (die + 3);
    for (let s = 1; s < JUNGEN_PSYCHIATRIST_MAX_SESSIONS; s += 1) {
      state = { ...state, cycle: state.cycle + 1 };
      const roll = jungePsychiatristRoll(state, 'heir_j', s);
      const res = treatJungeDarkness(state, 'heir_j');
      assert.equal(res.ok, true, `session ${s + 1} is allowed`);
      assert.equal(res.reduced, Math.min(expected, roll + 3));
      expected = Math.max(0, expected - (roll + 3));
      assert.equal(heirJungenDarkness(res.state.dynasty.heirs[0]), expected);
      state = res.state;
    }
    assert.equal(state.dynasty.heirs[0].jungen?.psychiatristSessions, JUNGEN_PSYCHIATRIST_MAX_SESSIONS);
    state = { ...state, cycle: state.cycle + 1 };
    const fifth = treatJungeDarkness(state, 'heir_j');
    assert.equal(fifth.ok, false, 'the fifth session is refused');
    assert.equal(fifth.state, state, 'a refused session changes nothing');
    assert.equal(fifth.reduced, 0);
    assert.match(fifth.message, /root cannot be reached/);
    assert.equal(fifth.state.dynasty.heirs[0].jungen?.psychiatristSessions, JUNGEN_PSYCHIATRIST_MAX_SESSIONS);
    const empty = treatJungeDarkness(enrolled(), 'heir_j');
    assert.equal(empty.ok, false, 'no darkness, no session spent');
    assert.equal(empty.state.dynasty.heirs[0].jungen?.psychiatristSessions, 0);
    const outsider = treatJungeDarkness(withHeir(heir()), 'heir_j');
    assert.equal(outsider.ok, false, 'only a Junge may be treated');
  }],
  ['at 85 darkness the shadow takes him: a victim, the ledger, the fallen meter', () => {
    assert.equal(JUNGEN_SHADOW_SEIZURE_THRESHOLD, 85);
    const calm = enrolled({}, 84);
    assert.equal(checkJungenShadowSeizure(calm), calm, '84 is still below the ledge');
    let state = withHeirs([heir()]);
    state = enrollInJungen(state, 'heir_j').state;
    // Wave 118 — seal the first three rites with real proof; the next unsealed rite (splicing) is not a
    // thing a seizure may seal, so this case still reads the bare 25–50 drop.
    const speaker = state.autonomousAgents[0];
    assert.ok(speaker, 'the fixture has a citizen to name');
    state = {
      ...state,
      prisoners: [
        ...(state.prisoners ?? []),
        {
          id: 'prisoner_seize',
          name: 'Seize Prisoner',
          originNationId: 'lagoon',
          originNationName: 'Lagoon',
          source: 'raid' as const,
          capturedCycle: 1,
          infoValue: 40,
          broken: false,
        },
      ],
    };
    for (const [kind, proof] of [
      ['zersetzung', { targetId: speaker.id, targetName: speaker.name }],
      ['torture', { victimId: speaker.id, targetName: speaker.name }],
      ['interrogation', { prisonerId: 'prisoner_seize', infoYield: 10 }],
    ] as const) {
      const sealed = performJungenRite(state, 'heir_j', kind, proof);
      assert.equal(sealed.ok, true, sealed.message);
      state = sealed.state;
    }
    state = addJungenDarkness(state, 'heir_j', 85 - 18 - 12 - 15);
    state = { ...state, autonomousAgents: [] };
    const after = checkJungenShadowSeizure(state);
    const junge = after.dynasty.heirs[0];
    const darkness = heirJungenDarkness(junge);
    assert.ok(darkness >= 85 - JUNGEN_SHADOW_SEIZURE_DROP_MAX, 'darkness drops by at most 50');
    assert.ok(darkness <= 85 - JUNGEN_SHADOW_SEIZURE_DROP_MIN, 'darkness drops by at least 25');
    assert.ok(darkness < JUNGEN_SHADOW_SEIZURE_THRESHOLD, 'the seizure sates the shadow below the ledge');
    const last = junge.jungen?.operations?.[junge.jungen.operations.length - 1];
    assert.equal(last?.kind, 'seizure');
    assert.equal(last?.success, true);
    assert.equal(last?.cycle, after.cycle);
    assert.equal(last?.darknessDelta, darkness - 85);
    assert.ok((last?.targetName ?? '').length > 0, 'a victim was named');
    assert.equal(junge.jungen?.operations?.length, 4, 'three sealed rites and one seizure are four operations');
    assert.match(after.markusBriefing, /The shadow took him/);
    assert.ok((after.polityChronicle[0]?.headline ?? '').includes('The shadow took him'));
    assert.match(after.polityChronicle[0]?.body ?? '', /without your leave/);
    assert.equal(checkJungenShadowSeizure(after), after, 'a sated Junge cannot seize twice in one cycle');
    assert.equal(heirJungenDarkness(state.dynasty.heirs[0]), 85, 'the input campaign was never mutated');
  }],
  ['the shadow falls first on a gang brother, then a citizen, the psychiatrist, a guard', () => {
    const brother = heir({
      id: 'heir_g',
      name: 'Titus Vex',
      stats: { might: 5, agility: 5, intellect: 9, charisma: 5, cunning: 8, resilience: 4 },
    });
    const base = withHeirs([heir(), brother]);
    let state = enrollInJungen(enrollInJungen(base, 'heir_j').state, 'heir_g').state;
    state = {
      ...state,
      autonomousAgents: [],
      dynasty: {
        ...state.dynasty,
        heirs: state.dynasty.heirs.map((h) =>
          h.id === 'heir_j' ? { ...h, jungen: { ...h.jungen!, darkness: 90, gang: ['heir_g'] } } : h
        ),
      },
    };
    assert.equal(pickJungenSeizureVictim(state, state.dynasty.heirs[0]).id, 'heir_g', 'a gang brother is nearest');
    const gangSeizure = checkJungenShadowSeizure(state);
    assert.equal(
      gangSeizure.dynasty.heirs[0].jungen?.operations?.[0]?.targetId,
      'heir_g',
      'the gang brother is the one broken'
    );
    assert.equal(gangSeizure.dynasty.heirs[1], undefined, 'the broken brother is consumed into the Asylum');
    assert.ok(
      (gangSeizure.asylumInmates ?? []).some((i) => i.originKind === 'heir' && i.originId === 'heir_g'),
      'the victim is committed to the Asylum'
    );

    const single = enrolled({}, 90);
    const citizenState = {
      ...single,
      autonomousAgents: [{ ...(single.autonomousAgents[0] ?? {}), id: 'agent_baker', name: 'Marcus the baker' }] as CampaignState['autonomousAgents'],
      familyPsychiatrist: { hired: true, quality: 2, cycles: 0, treated: [] },
    };
    assert.equal(pickJungenSeizureVictim(citizenState, citizenState.dynasty.heirs[0]).name, 'Marcus the baker', 'a citizen comes before the psychiatrist');

    const psychiatristState = { ...single, autonomousAgents: [], familyPsychiatrist: { hired: true, quality: 2, cycles: 0, treated: [] } };
    assert.equal(pickJungenSeizureVictim(psychiatristState, psychiatristState.dynasty.heirs[0]).kind, 'psychiatrist', 'the psychiatrist is fair game');

    const bare = { ...single, autonomousAgents: [], familyPsychiatrist: null };
    const guard = pickJungenSeizureVictim(bare, bare.dynasty.heirs[0]);
    assert.equal(guard.kind, 'guard', 'with no one nearer, a guard at his post is in reach');
    assert.ok(guard.name.length > 0);
  }],
  ['a malformed Jungen record is repaired and a legacy save still loads', () => {
    assert.equal(normalizeJungenRecord(undefined), undefined, 'an absent block stays absent');
    assert.equal(normalizeJungenRecord('junk'), undefined);
    assert.equal(normalizeJungenRecord([]), undefined);
    const repaired = normalizeJungenRecord({
      enrolled: 'yes',
      trainingCycles: 99,
      graduated: 1,
      darkness: 250,
      psychiatristSessions: 9,
      heat: -4,
      mindRites: {
        zersetzung: { sealed: true },
        torture: { sealed: true, victimId: 'slave_1', techniqueId: 'iron', cycle: 3 },
        interrogation: { sealed: 'yes', prisonerId: 'p1', infoYield: -5 },
        splicing: { sealed: true, beastId: 'wolf', subjectId: 's1', mutagenId: 'm1', cycle: 2 },
      },
      operations: [
        { id: 'op_1', kind: 'torture', targetId: 'slave_1', targetName: 'Dio', cycle: 3, success: true },
        { kind: 'no_id' },
      ],
      gang: ['a', 'a', 5, 'b'],
      viceDoses: [{ substance: 'dust', mission: 'torture', bonus: 8, cycle: 3 }, { substance: 'bogus' }],
    });
    assert.ok(repaired);
    assert.equal(repaired.enrolled, false, 'a non-boolean enrolled reads false');
    assert.equal(repaired.trainingCycles, JUNGEN_TRAINING_CYCLES, 'training cycles are clamped to 0–4');
    assert.equal(repaired.darkness, 100, 'darkness clamps to 100');
    assert.equal(repaired.psychiatristSessions, JUNGEN_PSYCHIATRIST_MAX_SESSIONS, 'sessions clamp to the cap');
    assert.equal(repaired.heat, 0, 'heat clamps to 0–100');
    assert.equal(repaired.mindRites?.zersetzung, undefined, 'a sealed rite with no targetId is dropped (no forged seal)');
    assert.equal(repaired.mindRites?.torture?.sealed, true);
    assert.equal(repaired.mindRites?.interrogation?.sealed, false, 'a non-boolean seal reads false');
    assert.equal(repaired.mindRites?.interrogation?.infoYield, 0);
    assert.equal(repaired.mindRites?.splicing?.mutagenId, 'm1');
    assert.equal(repaired.operations?.length, 1, 'only operations with an id and kind survive');
    assert.deepEqual(repaired.gang, ['a', 'b'], 'gang ids are de-duplicated strings');
    assert.equal(repaired.viceDoses?.length, 1, 'unknown substances are dropped');
    assert.equal(repaired.viceDoses?.[0].bonus, 8);

    const legacy = withHeir(heir());
    const legacyLoaded = normalizeCampaign(legacy);
    assert.equal(legacyLoaded.dynasty.heirs[0].jungen, undefined, 'an old save without the field loads with it absent');
    const withJunge = normalizeCampaign({
      ...withHeir(heir({ jungen: { enrolled: true, trainingCycles: 2, graduated: false, darkness: 40 } })),
    });
    const loaded = withJunge.dynasty.heirs[0].jungen;
    assert.ok(loaded, 'a present record survives the save round trip');
    assert.equal(loaded.enrolled, true);
    assert.equal(loaded.trainingCycles, 2);
    assert.equal(loaded.darkness, 40);
    assert.equal(loaded.heat, 0, 'missing optional numbers are backfilled');
    assert.deepEqual(loaded.operations, []);
    const corrupt = normalizeCampaign({
      ...withHeir(heir({ jungen: 'not-a-record' as unknown as DynastyHeir['jungen'] })),
    });
    assert.equal(corrupt.dynasty.heirs[0].jungen, undefined, 'a corrupt block is dropped rather than poisoning the heir');
  }],
  ['Wave 207 — the shadow archives the most-invested bond (the Mirror), not a downgrade', () => {
    // The consort outranks any citizen: a spouse is a bond the player wed on purpose.
    const spouse = enrolled({}, 85);
    const consort = {
      ...spouse,
      dynasty: { ...spouse.dynasty, spouseAgentId: 'agent_varied_7', spouseName: 'Corvus Draco' },
    };
    assert.equal(
      pickJungenSeizureVictim(consort, consort.dynasty.heirs[0]).id,
      'agent_varied_7',
      'the consort is the most-invested mark'
    );

    // A landed seizure archives the consort (Speculum Mentis §16.1): the marriage is
    // severed and the husk leaves the citizen roll, committed to the Asylum.
    const archived = checkJungenShadowSeizure(consort);
    assert.equal(
      archived.autonomousAgents.some((a) => a.id === 'agent_varied_7'),
      false,
      'the consort is archived off the roll'
    );
    assert.equal(archived.dynasty.spouseAgentId, null, 'the marriage is severed');
    assert.equal(archived.dynasty.spouseName, null, 'the consort name is cleared');
    assert.ok(
      (archived.asylumInmates ?? []).some((i) => i.originId === 'agent_varied_7' && i.originKind === 'citizen'),
      'the consort is committed to the Asylum'
    );

    // Without a consort, the sworn / 50+ friend with the highest affinity is archived
    // too — never kept on the roll at affinity -40.
    const invested = enrolled({}, 85);
    assert.equal(
      pickJungenSeizureVictim(invested, invested.dynasty.heirs[0]).id,
      'agent_varied_7',
      'a 50+ friend (affinity 62) outranks the nearest stranger'
    );
    const broken = checkJungenShadowSeizure(invested);
    assert.equal(
      broken.autonomousAgents.some((a) => a.id === 'agent_varied_7'),
      false,
      'the sworn friend is archived off the roll'
    );
    assert.ok(
      (broken.asylumInmates ?? []).some((i) => i.originId === 'agent_varied_7' && i.originKind === 'citizen'),
      'the sworn friend is committed to the Asylum'
    );
  }],
  ['Wave 207 — two Junge in one pass: the second does not re-claim the archived consort', () => {
    const base = enrolled({}, 85);
    const two = {
      ...base,
      dynasty: {
        ...base.dynasty,
        spouseAgentId: 'agent_varied_7',
        spouseName: 'Corvus Draco',
        heirs: [
          { ...base.dynasty.heirs[0], id: 'heir_j' },
          { ...base.dynasty.heirs[0], id: 'heir_k', name: 'Marcus Vex' },
        ].map((h) => ({ ...h, jungen: { ...h.jungen!, darkness: 85, gang: [] } })),
      },
    };
    const out = checkJungenShadowSeizure(two);
    assert.equal(
      out.autonomousAgents.some((a) => a.id === 'agent_varied_7'),
      false,
      'the consort is archived once'
    );
    assert.equal(out.dynasty.spouseAgentId, null, 'the marriage is severed once');
    const seizures = out.dynasty.heirs
      .flatMap((h) => h.jungen?.operations ?? [])
      .filter((o) => o.kind === 'seizure');
    assert.equal(seizures.length, 2, 'each Junge seizes once');
    const targets = seizures.map((o) => o.targetId);
    assert.ok(targets.includes('agent_varied_7'), 'the first son takes the consort');
    assert.equal(new Set(targets).size, 2, 'the two sons take two different victims');
  }],
  ['Wave 204 — with no invested bond the shadow still takes the nearest citizen', () => {
    const s = enrolled({}, 85);
    // A roll of only an Acquaintance citizen (affinity < 50, no consort) has no invested mark.
    const plain = {
      ...s,
      autonomousAgents: [
        { ...(s.autonomousAgents[0] ?? {}), id: 'agent_plain', name: 'Plain Citizen' },
      ] as CampaignState['autonomousAgents'],
    };
    assert.equal(
      pickJungenSeizureVictim(plain, plain.dynasty.heirs[0]).id,
      'agent_plain',
      'no invested bond: the nearest citizen is the mark'
    );
    const out = checkJungenShadowSeizure(plain);
    assert.equal(
      out.autonomousAgents.some((a) => a.id === 'agent_plain'),
      false,
      'a stranger is taken, not left on the roll'
    );
    assert.ok(
      (out.asylumInmates ?? []).some((i) => i.originId === 'agent_plain' && i.originKind === 'citizen'),
      'the stranger is committed to the Asylum'
    );
  }],
];

test('jungenEngine.test.ts — 14 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'jungenEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
