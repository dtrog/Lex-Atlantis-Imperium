// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { actaDiurnaBoard, newestActaChronicle } from './actaDiurna';
import {
  checkJungenShadowSeizure,
  enrollInJungen,
  heirJungenDarkness,
  isGraduatedJunge,
  JUNGEN_RITE_ORDER,
  performJungenRite,
  stepJungenTraining,
} from './jungenEngine';
import {
  heirSchoolDossierBadge,
  heirSchoolDossierLine,
  JUNGEN_ACTA_FACE_MAX,
  JUNGEN_SHADOW_TIERS,
  JUNGEN_UMBRA_BASE_BLURB,
  JUNGEN_UMBRA_FALLBACK_BLURB,
  JUNGEN_UMBRA_FALLBACK_STATS,
  JUNGEN_UMBRA_WAITING_LINE,
  jungenActaFaceFor,
  jungenActaWhisper,
  jungenActaWhisperFor,
  jungenShadowTier,
  jungenShadowTierLabel,
  jungenUmbraBlurb,
  jungenUmbraStatsLine,
  jungenVellusLine,
  madchenActaLine,
  madchenVellusLine,
  newestJungenStrike,
  newestMadchenDeed,
  schoolDeedReceipt,
  vellusSchoolLine,
} from './jungenStory';
import { JUNGE_STRIKE_METHOD_TABLE, jungeStrike, jungeTargetList, type JungeStrikeMethod, type JungeStrikeTarget } from './jungeTargetOps';
import { hashUnit } from './madchenKeeper';
import { createInitialCampaign } from './strategyEngine';
import type { CampaignState, DynastyHeir, JungenOperationRecord } from './types';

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

/** Enrol the heir through the real gate, then pin the darkness the case needs. */
const enrolledJunge = (overrides: Partial<DynastyHeir> = {}, darkness = 0): CampaignState => {
  const h = heir(overrides);
  const res = enrollInJungen(withHeir(h), h.id);
  assert.equal(res.ok, true, 'fixture enrolment succeeds');
  const state = res.state;
  return {
    ...state,
    dynasty: {
      ...state.dynasty,
      heirs: state.dynasty.heirs.map((x) =>
        x.id === h.id ? { ...x, jungen: { ...x.jungen!, darkness } } : x
      ),
    },
  };
};

const patchJunge = (
  state: CampaignState,
  patch: Partial<NonNullable<DynastyHeir['jungen']>>,
  heirId = 'heir_j'
): CampaignState => ({
  ...state,
  dynasty: {
    ...state.dynasty,
    heirs: state.dynasty.heirs.map((h) =>
      h.id === heirId ? { ...h, jungen: { ...h.jungen!, ...patch } } : h
    ),
  },
});

const withOperations = (
  state: CampaignState,
  heirId: string,
  operations: JungenOperationRecord[]
): CampaignState => ({
  ...state,
  dynasty: {
    ...state.dynasty,
    heirs: state.dynasty.heirs.map((h) =>
      h.id === heirId ? { ...h, jungen: { ...h.jungen!, operations } } : h
    ),
  },
});

const strikeOp = (over: Partial<JungenOperationRecord> = {}): JungenOperationRecord => ({
  id: 'jungen_strike_7_heir_j_agent_baker_zersetzung_0',
  kind: 'strike',
  targetId: 'agent_baker',
  targetName: 'Marcus the baker',
  cycle: 7,
  success: true,
  detail: 'Zersetzung: landed against Marcus the baker (citizen).',
  ...over,
});

/** Graduated Junge (Junge · Elite) with a deterministic citizen roll pool. */
function eliteFixture(): { campaign: CampaignState; heirId: string } {
  const h = heir();
  const base = createInitialCampaign(PROFILE);
  let state: CampaignState = {
    ...base,
    cycle: 7,
    dinarii: 500,
    dynasty: { ...base.dynasty, heirs: [h] },
  };
  const enrolled = enrollInJungen(state, h.id);
  assert.equal(enrolled.ok, true, 'fixture enrolment succeeds');
  state = enrolled.state;
  // Wave 118 — every mind rite now needs a real proof; the fixture supplies one for each.
  const prisoner = {
    id: 'prisoner_rite_test',
    name: 'Crixus',
    originNationId: 'carthage',
    originNationName: 'Carthage',
    source: 'siege',
    capturedCycle: 7,
    infoValue: 40,
    broken: false,
  };
  const slave = {
    id: 'slave_rite_test',
    name: 'Drusa',
    gender: 'female',
    origin: 'Test',
    capturedCycle: 7,
    stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
    working: false,
    health: 80,
    workRate: 40,
    rations: 'full',
  };
  state = {
    ...state,
    dinarii: 2000,
    prisoners: [prisoner as unknown as CampaignState['prisoners'][number]],
    slaves: [slave as unknown as CampaignState['slaves'][number]],
  };
  const riteProofs: Record<(typeof JUNGEN_RITE_ORDER)[number], Parameters<typeof performJungenRite>[3]> = {
    zersetzung: { targetId: 'agent_aurelia', targetName: 'Aurelia-VII' },
    torture: { victimId: 'beast_molossian_hound', targetName: 'Brutus (Molossian War Hound)' },
    interrogation: { prisonerId: 'prisoner_rite_test', infoYield: 40 },
    splicing: { beastId: 'wolf', subjectId: 'slave_rite_test', subjectKind: 'slave', mutagenId: 'mutagen_mild' },
  };
  for (const kind of JUNGEN_RITE_ORDER) {
    const rite = performJungenRite(state, h.id, kind, riteProofs[kind]);
    assert.equal(rite.ok, true, `fixture ${kind} rite: ${rite.message}`);
    state = rite.state;
  }
  for (let i = 0; i < 4; i += 1) state = stepJungenTraining(state);
  assert.equal(isGraduatedJunge(state.dynasty.heirs.find((x) => x.id === h.id)), true, 'fixture graduates');
  const baseAgents = Array.isArray(state.autonomousAgents) && state.autonomousAgents.length > 0 ? state.autonomousAgents : [];
  const donor = baseAgents[0];
  const pool = Array.from({ length: 24 }, (_, i) => ({ ...donor, id: `agent_x${i}`, name: `Citizen X${i}` }));
  return { campaign: { ...state, autonomousAgents: [...baseAgents, ...pool] }, heirId: h.id };
}

function targetWhere(
  campaign: CampaignState,
  heirId: string,
  method: JungeStrikeMethod,
  wantSuccess: boolean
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

/** Enrolled Mädchen daughter for the Wave 118 Acta, Vellus and dossier cases. */
const madchenHeir = (over: Partial<DynastyHeir> = {}, madchen: Record<string, unknown> = {}): DynastyHeir => {
  const h = heir({
    id: 'heir_m',
    name: 'Flavia Vex',
    gender: 'female',
    ...over,
  });
  return {
    ...h,
    madchen: {
      enrolled: true,
      trainingCycles: 2,
      graduated: false,
      bloodlust: 32,
      heat: 0,
      notoriety: 0,
      operations: [],
      ...madchen,
    } as unknown as DynastyHeir['madchen'],
  };
};

const madchenDeed = (over: Record<string, unknown> = {}) => ({
  id: 'deed_11_arena_humiliation_0',
  kind: 'arena_humiliation',
  label: 'Arena Humiliation',
  epithet: 'Mocking Sovereign',
  ethical: -4,
  cycle: 11,
  note: 'Flavia Vex humiliated Cassius — a citizen of the forum.',
  ...over,
});

const withHeirs = (heirs: DynastyHeir[], deeds: unknown[] = []): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    cycle: 12,
    deeds: deeds as unknown as CampaignState['deeds'],
    dynasty: { ...base.dynasty, heirs },
  };
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the darkness meter keeps the doctrine’s five labels at exact thresholds', () => {
    assert.deepEqual(
      JUNGEN_SHADOW_TIERS.map((t) => [t.label, t.min]),
      [
        ['Shadowless', 0],
        ['Cunning', 25],
        ['Dark', 50],
        ['Umbrae', 75],
        ['Seized', 85],
      ]
    );
    const cases: Array<[number, string]> = [
      [-5, 'Shadowless'],
      [0, 'Shadowless'],
      [24, 'Shadowless'],
      [25, 'Cunning'],
      [49, 'Cunning'],
      [50, 'Dark'],
      [74, 'Dark'],
      [75, 'Umbrae'],
      [84, 'Umbrae'],
      [85, 'Seized'],
      [86, 'Seized'],
      [100, 'Seized'],
    ];
    for (const [darkness, label] of cases) {
      assert.equal(jungenShadowTier(darkness).label, label, `darkness ${darkness}`);
      assert.equal(jungenShadowTierLabel(darkness), label, `darkness ${darkness} label`);
    }
    assert.equal(jungenShadowTier(Number.NaN).label, 'Shadowless', 'a corrupt meter reads as 0');
    assert.equal(jungenShadowTier(Number.POSITIVE_INFINITY).label, 'Shadowless');
    assert.equal(jungenShadowTier(85).id, 'seized');
    for (const tier of JUNGEN_SHADOW_TIERS) assert.ok(tier.copy.length > 10, `${tier.label} carries copy`);
  }],
  ['an empty house falls back deterministically to the standing post and the waiting line', () => {
    const empty = createInitialCampaign(PROFILE);
    const blurb = jungenUmbraBlurb(empty);
    assert.equal(blurb, JUNGEN_UMBRA_FALLBACK_BLURB);
    assert.equal(jungenUmbraBlurb(empty), blurb, 'the same campaign gives the same blurb');
    assert.equal(blurb, `${JUNGEN_UMBRA_BASE_BLURB} ${JUNGEN_UMBRA_WAITING_LINE}`);
    assert.ok(blurb.includes('notes what the daylight misses'), 'the standing sentence voice is kept');
    assert.match(blurb, /council waits/);
    const stats = jungenUmbraStatsLine(empty);
    assert.equal(stats, JUNGEN_UMBRA_FALLBACK_STATS);
    assert.equal(jungenUmbraStatsLine(empty), stats, 'the same campaign gives the same stats line');
    assert.ok(stats.includes('Shadow-Council Aspirant'), 'today’s literal post line survives the fallback');
    assert.ok(stats.includes('no son enrolled'));
    assert.ok(!/undefined|null|NaN/.test(blurb + stats));
    // A son of the house who never enrolled is not a Junge act.
    const civilian = withHeir(heir());
    assert.equal(jungenUmbraBlurb(civilian), JUNGEN_UMBRA_FALLBACK_BLURB);
    assert.equal(jungenUmbraStatsLine(civilian), JUNGEN_UMBRA_FALLBACK_STATS);
  }],
  ['an enrolled Junge speaks through the blurb and stats line', () => {
    let state = enrolledJunge({ name: 'Octavius Vex' }, 60);
    state = patchJunge(state, { gang: ['heir_b', 'heir_c'], graduated: true });
    const before = JSON.stringify(state);
    const blurb = jungenUmbraBlurb(state);
    assert.ok(blurb.startsWith(JUNGEN_UMBRA_BASE_BLURB), 'the standing post description stays as the base line');
    assert.ok(blurb.includes('Octavius Vex'));
    assert.ok(blurb.includes('darkness 60/100 — Dark'), 'darkness and tier are spoken');
    assert.ok(blurb.includes(jungenShadowTier(60).copy));
    assert.ok(!blurb.includes('council waits'), 'a house with a Junge is not waiting');
    assert.ok(!/undefined|null|NaN/.test(blurb));
    assert.equal(
      jungenUmbraStatsLine(state),
      'Concilium Umbrae · Octavius Vex (Junge · Elite) · Darkness 60/100 · Dark · Brothers 2/4'
    );
    assert.equal(jungenUmbraBlurb(state), blurb, 'deterministic');
    assert.equal(jungenUmbraStatsLine(state), jungenUmbraStatsLine(state), 'deterministic stats line');
    assert.equal(JSON.stringify(state), before, 'the campaign was not mutated');
  }],
  ['after a shadow seizure the blurb says Seized and names the broken mind', () => {
    let state = enrolledJunge({ name: 'Octavius Vex' }, 86);
    state = patchJunge(state, {
      operations: [
        strikeOp({ id: 'op_strike', targetName: 'Cassia', cycle: 6 }),
        {
          id: 'jungen_seizure_7_heir_j',
          kind: 'seizure',
          targetId: 'agent_baker',
          targetName: 'Marcus the baker',
          cycle: 7,
          success: true,
          detail: 'The shadow took him: Octavius Vex broke Marcus the baker without leave.',
        },
      ],
    });
    const seized = jungenUmbraBlurb(state);
    assert.ok(seized.includes('Seized'), 'the seizure is spoken');
    assert.ok(seized.includes('Marcus the baker'), 'the broken mind is named');
    assert.ok(jungenUmbraStatsLine(state).includes('· Seized ·'));
    // The meter drops after the taking: the history still says Seized and names the victim.
    const afterDrop = patchJunge(state, { darkness: 56 });
    const dropped = jungenUmbraBlurb(afterDrop);
    assert.ok(dropped.includes('Seized'), 'Seized survives the reset');
    assert.ok(dropped.includes('Marcus the baker'), 'the broken mind is still named after the reset');
    assert.ok(dropped.includes('darkness 56/100 — Dark'), 'the current tier is honest about the reset');
    assert.ok(jungenUmbraStatsLine(afterDrop).includes('Darkness 56/100 · Dark'));
  }],
  ['a real shadow seizure feeds the blurb the broken mind it records', () => {
    let state = enrolledJunge({ name: 'Octavius Vex' }, 86);
    const donor = state.autonomousAgents[0];
    state = {
      ...state,
      autonomousAgents: [{ ...donor, id: 'agent_baker', name: 'Marcus the baker' }],
      familyPsychiatrist: null,
    };
    const after = checkJungenShadowSeizure(state);
    assert.notEqual(after, state, 'the seizure fires at 86');
    const op = after.dynasty.heirs[0].jungen?.operations?.find((o) => o.kind === 'seizure');
    assert.ok(op, 'a seizure operation was recorded');
    assert.equal(op!.targetName, 'Marcus the baker');
    assert.ok(heirJungenDarkness(after.dynasty.heirs[0]) < 85, 'the meter dropped after the taking');
    const blurb = jungenUmbraBlurb(after);
    assert.ok(blurb.includes('Seized'));
    assert.ok(blurb.includes('Marcus the baker'));
  }],
  ['the whisper names the target of a landed strike and never a failed roll', () => {
    let state = enrolledJunge({ name: 'Octavius Vex' }, 30);
    const slipped = strikeOp({
      id: 'op_slipped',
      targetName: 'Cassia',
      success: false,
      detail: 'Zersetzung: slipped against Cassia (citizen).',
    });
    state = withOperations(state, 'heir_j', [slipped]);
    assert.equal(jungenActaWhisper(state), null, 'a failed roll adds no line');
    assert.equal(newestJungenStrike(state), null);
    const ops: JungenOperationRecord[] = [
      slipped,
      strikeOp({
        id: 'op_torture',
        targetId: 'pet_p',
        targetName: 'Brutus',
        success: true,
        detail: 'Torture: landed against Brutus (pet).',
      }),
    ];
    state = withOperations(state, 'heir_j', ops);
    const whisper = jungenActaWhisper(state);
    assert.equal(whisper, 'A whisper in the Civic Quarter: Brutus is said to have fallen silent.');
    assert.ok(whisper!.includes('Brutus'));
    ops.push(strikeOp({ id: 'op_slipped_again', targetName: 'Dio', success: false, cycle: 8 }));
    state = withOperations(state, 'heir_j', [...ops]);
    assert.equal(jungenActaWhisper(state), whisper, 'a later failed roll does not erase a landed whisper');
    ops.push(
      strikeOp({
        id: 'op_zersetzung',
        targetName: 'Cassia',
        cycle: 9,
        success: true,
        detail: 'Zersetzung: landed against Cassia (citizen).',
      })
    );
    state = withOperations(state, 'heir_j', [...ops]);
    assert.equal(
      jungenActaWhisper(state),
      'A whisper in the Civic Quarter: Cassia is said to have turned on their friends.'
    );
    const strike = newestJungenStrike(state);
    assert.equal(strike?.targetName, 'Cassia');
    assert.equal(strike?.method, 'zersetzung');
    assert.equal(strike?.heirName, 'Octavius Vex');
    assert.equal(strike?.cycle, 9);
    // Lane A's optional method field wins over the detail label when present.
    const fieldOnly = withOperations(enrolledJunge({}, 30), 'heir_j', [
      {
        ...strikeOp({ id: 'op_field', targetName: 'Brutus', detail: 'Zersetzung: landed against Brutus (pet).' }),
        method: 'torture',
      } as unknown as JungenOperationRecord,
    ]);
    assert.equal(
      jungenActaWhisper(fieldOnly),
      'A whisper in the Civic Quarter: Brutus is said to have fallen silent.',
      'the optional method field is preferred'
    );
    assert.equal(newestJungenStrike(fieldOnly)?.method, 'torture');
    const detailOnly = withOperations(enrolledJunge({}, 30), 'heir_j', [
      strikeOp({ id: 'op_detail', targetName: 'Brutus', detail: 'Torture: landed against Brutus (pet).' }),
    ]);
    assert.equal(newestJungenStrike(detailOnly)?.method, 'torture', 'detail label is the fallback');
    assert.equal(jungenActaWhisperFor(''), '', 'no target name, no whisper');
    const long = jungenActaWhisperFor('Quintus '.repeat(30), 'torture');
    assert.ok(long.length <= 140, `whisper is ${long.length} chars`);
    assert.ok(long.endsWith('…'));
  }],
  ['the newest landed strike across the house wins, not the latest failed one', () => {
    const base = createInitialCampaign(PROFILE);
    let state: CampaignState = {
      ...base,
      dynasty: { ...base.dynasty, heirs: [heir(), heir({ id: 'heir_b', name: 'Titus Vex' })] },
    };
    state = enrollInJungen(state, 'heir_j').state;
    state = enrollInJungen(state, 'heir_b').state;
    state = withOperations(state, 'heir_j', [
      strikeOp({ id: 'a_old', targetName: 'Old Name', cycle: 4 }),
    ]);
    state = withOperations(state, 'heir_b', [
      strikeOp({ id: 'b_new', targetName: 'Fresh Name', cycle: 5, detail: 'Torture: landed against Fresh Name (citizen).' }),
    ]);
    assert.ok(jungenActaWhisper(state)!.includes('Fresh Name'), 'the newer strike of another Junge wins');
    assert.equal(newestJungenStrike(state)?.heirId, 'heir_b');
    // An older landed strike appended later never displaces the newer one.
    state = withOperations(state, 'heir_j', [
      strikeOp({ id: 'a_old', targetName: 'Old Name', cycle: 4 }),
      strikeOp({ id: 'a_older', targetName: 'Stale Name', cycle: 2 }),
    ]);
    assert.ok(jungenActaWhisper(state)!.includes('Fresh Name'));
    assert.equal(jungenActaWhisper(state), jungenActaWhisper(state), 'deterministic');
  }],
  ['a real jungeStrike: a landed blow reaches the Acta and a failed roll adds nothing', () => {
    const fixture = eliteFixture();
    const good = targetWhere(fixture.campaign, fixture.heirId, 'torture', true);
    const landed = jungeStrike(fixture.campaign, fixture.heirId, good.id, 'torture');
    assert.equal(landed.ok, true, landed.message);
    assert.equal(landed.outcome?.success, true);
    const strike = newestJungenStrike(landed.state);
    assert.equal(strike?.targetName, good.name);
    assert.equal(strike?.method, 'torture');
    assert.ok(jungenActaWhisper(landed.state)!.includes(good.name));
    const board = actaDiurnaBoard(landed.state);
    assert.equal(board.jungenWhisper, jungenActaWhisper(landed.state));
    assert.equal(board.lines.length, 5);
    assert.equal(board.lines[4], board.jungenWhisper);
    const chronicle = newestActaChronicle(landed.state);
    assert.ok(chronicle?.headline.includes(good.name), `the chronicle names ${good.name}: ${chronicle?.headline}`);
    const bad = targetWhere(fixture.campaign, fixture.heirId, 'torture', false);
    const slipped = jungeStrike(fixture.campaign, fixture.heirId, bad.id, 'torture');
    assert.equal(slipped.ok, true, slipped.message);
    assert.equal(slipped.outcome?.success, false);
    assert.equal(jungenActaWhisper(slipped.state), null, 'a failed roll adds no whisper');
    const before = actaDiurnaBoard(fixture.campaign);
    const after = actaDiurnaBoard(slipped.state);
    assert.equal(after.jungenWhisper, null);
    assert.equal(after.lines.length, 4);
    assert.deepEqual(after.lines, before.lines, 'a failed roll leaves the four lines exactly as they were');
    assert.deepEqual(newestActaChronicle(slipped.state), newestActaChronicle(fixture.campaign));
  }],
  ['the world view reads the Umbra dossier from the story module — no literal paragraph', async () => {
    const view = await readFile(new URL('../components/ImperiumWorld3DView.tsx', import.meta.url), 'utf8');
    const at = view.indexOf("id: 'entity_jungen_umbra'");
    assert.ok(at > 0, 'the Umbra entity exists in the view');
    const slice = view.slice(at, at + 1400);
    assert.ok(slice.includes('description: jungenUmbraBlurb(campaign)'), 'description is dynamic');
    assert.ok(slice.includes('statsLine: jungenUmbraStatsLine(campaign)'), 'stats line is dynamic');
    assert.ok(!slice.includes('wound spool'), 'the old literal description is gone');
    assert.ok(!slice.includes('notes what the daylight misses'), 'the old literal is not left in the view');
    assert.ok(
      view.includes("import { jungenUmbraBlurb, jungenUmbraStatsLine } from '../game/jungenStory';"),
      'the story module is imported'
    );
  }],
  ['malformed Jungen data never throws or prints undefined', () => {
    const junk = {
      dynasty: {
        heirs: [
          null,
          'x',
          { id: 'h1', name: 'No Record', jungen: null },
          { id: 'h2', name: 'Bad Flag', jungen: { enrolled: 'yes' } },
        ],
      },
    } as unknown as CampaignState;
    assert.equal(jungenUmbraBlurb(junk), JUNGEN_UMBRA_FALLBACK_BLURB);
    assert.equal(jungenUmbraStatsLine(junk), JUNGEN_UMBRA_FALLBACK_STATS);
    assert.equal(jungenActaWhisper(junk), null);
    assert.equal(newestJungenStrike(junk), null);
    assert.equal(jungenUmbraBlurb({} as CampaignState), JUNGEN_UMBRA_FALLBACK_BLURB);
    const enrolled = enrolledJunge({}, 10);
    const corrupt = patchJunge(enrolled, {
      operations: [null, { kind: 'strike', success: true, targetName: 5 }] as unknown as JungenOperationRecord[],
    });
    assert.equal(jungenActaWhisper(corrupt), null, 'a strike with no usable target name adds no line');
    assert.ok(!/undefined|null|NaN/.test(jungenUmbraBlurb(corrupt) + jungenUmbraStatsLine(corrupt)));
  }],
  ['Wave 118 — the Acta face carries the Jungen charge in 43 chars and never clips', () => {
    assert.equal(JUNGEN_ACTA_FACE_MAX, 43);
    const z = jungenActaFaceFor('Marcus the baker', 'zersetzung');
    assert.equal(z, 'Marcus the baker turned on their friends');
    assert.ok(z!.length <= JUNGEN_ACTA_FACE_MAX);
    assert.ok(!z!.includes('A whisper') && !z!.includes('…'), 'no 32-char prefix, no ellipsis');
    assert.equal(jungenActaFaceFor('Brutus', 'torture'), 'Brutus fell silent');
    assert.equal(jungenActaFaceFor('Dido', null), 'Dido is spoken of in the dark');
    // Too long for the full charge: the short zersetzung form fits.
    assert.equal(jungenActaFaceFor('Marcus Aurelius Antoninus', 'zersetzung'), 'Marcus Aurelius Antoninus turned on friends');
    // Too long for both: an authored whole-sentence whisper that never borrows a word of the name.
    const long = jungenActaFaceFor('Quintus Fabius Maximus Verrucosus Cunctator', 'zersetzung');
    assert.ok(long && long.length <= JUNGEN_ACTA_FACE_MAX);
    assert.ok(!long!.includes('Quintus') && !long!.includes('…'));
    assert.notEqual(long, z, 'the fallback is a different, name-free sentence');
    // Empty name uses a whole-sentence fallback; a budget too small for any wording is null.
    const unnamed = jungenActaFaceFor('', 'torture');
    assert.ok(unnamed && unnamed.length <= JUNGEN_ACTA_FACE_MAX);
    assert.equal(jungenActaFaceFor('Marcus the baker', 'zersetzung', 4), null);
    assert.equal(jungenActaFaceFor('Marcus the baker', 'zersetzung'), jungenActaFaceFor('Marcus the baker', 'zersetzung'));
  }],
  ['Wave 118 — kind:mission board ops earn the whisper; failed or unknown ones add nothing', () => {
    const state = enrolledJunge({}, 30);
    const mission = (over: Partial<JungenOperationRecord> = {}): JungenOperationRecord => ({
      id: 'jungen_mission_agent_baker_destroy_character',
      kind: 'mission',
      targetId: 'agent_baker',
      targetName: 'Marcus the baker',
      cycle: 14,
      success: true,
      detail: 'Destroy character: Citizen — broken; belief erosion 36, resolve 30 → 0.',
      ...over,
    });
    const landed = withOperations(state, 'heir_j', [mission()]);
    assert.equal(newestJungenStrike(landed)?.method, 'zersetzung', 'destroy character is a zersetzung method');
    assert.equal(newestJungenStrike(landed)?.targetName, 'Marcus the baker');
    assert.equal(
      jungenActaWhisper(landed),
      'A whisper in the Civic Quarter: Marcus the baker is said to have turned on their friends.'
    );
    const talk = withOperations(state, 'heir_j', [
      mission({ id: 'jungen_mission_agent_baker_talk', detail: 'Talk (Zersetzung): Citizen — shaken, not broken; belief erosion 18, resolve 30 → 12.' }),
    ]);
    assert.equal(newestJungenStrike(talk)?.method, 'zersetzung');
    const actors = withOperations(state, 'heir_j', [
      mission({ id: 'jungen_mission_agent_baker_hire_actors', detail: 'Hire actors: Citizen — shaken, not broken; belief erosion 24, resolve 30 → 6.' }),
    ]);
    assert.equal(newestJungenStrike(actors)?.method, 'zersetzung');
    const extort = withOperations(state, 'heir_j', [
      mission({ id: 'jungen_mission_agent_baker_extort', detail: 'Extort: Citizen — shaken, not broken; belief erosion 12, resolve 30 → 18.' }),
    ]);
    assert.equal(newestJungenStrike(extort)?.method, null);
    assert.equal(
      jungenActaWhisper(extort),
      'A whisper in the Civic Quarter: Marcus the baker is spoken of in the dark.'
    );
    const failed = withOperations(state, 'heir_j', [
      mission({ success: false, detail: 'Destroy character: Citizen — slipped; belief erosion 36, resolve 30 → 30.' }),
    ]);
    assert.equal(jungenActaWhisper(failed), null, 'a failed mission adds no whisper');
    assert.equal(actaDiurnaBoard(failed).lines.length, 4);
    const failedTalk = withOperations(state, 'heir_j', [
      mission({ id: 'jungen_mission_agent_baker_talk_failed', success: false, detail: 'Talk (Zersetzung): Citizen — slipped; belief erosion 18, resolve 30 → 30.' }),
    ]);
    assert.equal(jungenActaWhisper(failedTalk), null);
    assert.equal(jungenActaWhisper(withOperations(state, 'heir_j', [])), null);
  }],
  ['Wave 118 — a landed Mädchen deed leaves an Acta line; other schools, failed rolls and other kinds do not', () => {
    const base = createInitialCampaign(PROFILE);
    assert.equal(newestMadchenDeed(base), null);
    assert.equal(madchenActaLine(base), null);

    const onlyMadchen = withHeirs([madchenHeir()], [madchenDeed()]);
    const deed = newestMadchenDeed(onlyMadchen);
    assert.equal(deed?.heirName, 'Flavia Vex');
    assert.equal(deed?.deedKind, 'arena_humiliation');
    assert.equal(deed?.cycle, 11);
    const line = 'The city does not look away: Flavia Vex humiliated Cassius — a citizen of the forum.';
    assert.equal(madchenActaLine(onlyMadchen), line);
    const board = actaDiurnaBoard(onlyMadchen);
    assert.equal(board.madchenLine, line);
    assert.equal(board.jungenWhisper, null);
    assert.equal(board.lines.length, 5);
    assert.equal(board.lines[4], line);

    // A deed of a daughter not enrolled in the Mädchen school never prints.
    const unenrolled = withHeirs([madchenHeir({}, { enrolled: false })], [madchenDeed()]);
    assert.equal(madchenActaLine(unenrolled), null);
    // A deed kind that is not a school deed never prints.
    const otherKind = withHeirs([madchenHeir()], [madchenDeed({ kind: 'theft' })]);
    assert.equal(madchenActaLine(otherKind), null);
    // A failed strike leaves no deed at all.
    assert.equal(madchenActaLine(withHeirs([madchenHeir()], [])), null);

    // The newer landed deed wins; array order breaks cycle ties toward the later entry.
    const twoDeeds = withHeirs([madchenHeir()], [
      madchenDeed(),
      madchenDeed({ id: 'deed_13_assassination_0', kind: 'assassination', cycle: 13, note: 'Flavia Vex assassinated Brutus — a citizen of the forum.' }),
      madchenDeed({ id: 'deed_12_humiliation_0', cycle: 12, note: 'Flavia Vex humiliated Dio — a citizen of the forum.' }),
    ]);
    assert.ok(madchenActaLine(twoDeeds)!.includes('assassinated Brutus'), 'cycle 13 is newest even when appended earlier');
    assert.equal(newestMadchenDeed(twoDeeds)?.cycle, 13);

    // Mixed house: the Junge whisper is line 5 and the Mädchen line is line 6.
    const junge = withOperations(enrolledJunge({}, 30), 'heir_j', [strikeOp()]);
    const whisper = jungenActaWhisper(junge)!;
    assert.ok(whisper.includes('Marcus the baker'));
    const mixed = withHeirs([madchenHeir(), junge.dynasty.heirs[0]], [madchenDeed()]);
    const mixedBoard = actaDiurnaBoard(mixed);
    assert.equal(mixedBoard.jungenWhisper, whisper);
    assert.equal(mixedBoard.madchenLine, line);
    assert.equal(mixedBoard.lines.length, 6);
    assert.equal(mixedBoard.lines[4], whisper);
    assert.equal(mixedBoard.lines[5], line);
    assert.equal(mixedBoard.lines[0], board.moodLine, 'mood line unchanged');
    assert.equal(mixedBoard.lines[1], board.warLine, 'war line unchanged');
    assert.equal(mixedBoard.lines[3], board.dispatchLine, 'dispatch line unchanged');
  }],
  ['Wave 118 — Vellus says what the school did: authored lines for Junge and Mädchen states', () => {
    const base = createInitialCampaign(PROFILE);
    assert.equal(jungenVellusLine(base), null);
    assert.equal(madchenVellusLine(base), null);
    assert.equal(vellusSchoolLine(base), null, 'no enrolled child, no school line');

    const junge = enrolledJunge({}, 30);
    const jLine = jungenVellusLine(junge)!;
    assert.ok(jLine.includes('Markus Vellus') && jLine.includes('Octavius Vex'));
    assert.ok(jLine.includes('0/4 rites sealed') && jLine.includes('Darkness 30/100'), jLine);
    const afterStrike = withOperations(junge, 'heir_j', [strikeOp()]);
    const struckLine = jungenVellusLine(afterStrike)!;
    assert.ok(struckLine.includes('Marcus the baker'), struckLine);
    assert.notEqual(struckLine, jLine);

    const elite = eliteFixture().campaign;
    const eliteLine = jungenVellusLine(elite)!;
    assert.ok(eliteLine.includes('Junge · Elite'), eliteLine);
    assert.ok(eliteLine.includes('Darkness'), eliteLine);

    const madchen = withHeirs([madchenHeir()]);
    const mLine = madchenVellusLine(madchen)!;
    assert.ok(mLine.includes('Markus Vellus') && mLine.includes('Flavia Vex'), mLine);
    assert.ok(mLine.includes('0/4 bloods') && mLine.includes('2/4 drills'), mLine);
    assert.ok(!mLine.includes('Junge'), 'a Mädchen line never confuses the schools');

    const withDeed = withHeirs([madchenHeir()], [madchenDeed()]);
    const deedLine = madchenVellusLine(withDeed)!;
    assert.ok(deedLine.includes('Flavia Vex humiliated Cassius'), deedLine);

    const madchenElite = withHeirs([
      madchenHeir({}, { trainingCycles: 4, graduated: true, bloodRites: { completed: 4, fatalities: 2, humiliations: 1 } }),
    ]);
    const eliteMadchenLine = madchenVellusLine(madchenElite)!;
    assert.ok(eliteMadchenLine.includes('Mädchen · Elite'), eliteMadchenLine);

    const mixed = withHeirs([madchenHeir(), junge.dynasty.heirs[0]]);
    const bothLine = vellusSchoolLine(mixed)!;
    assert.ok(bothLine.includes('Flavia Vex') && bothLine.includes('Octavius Vex'));
    assert.equal(bothLine, `${madchenVellusLine(mixed)} ${jungenVellusLine(mixed)}`);
  }],
  ['Wave 118 — the heir dossier badge and description tell Mädchen and Jungen apart', () => {
    assert.equal(heirSchoolDossierBadge(heir()), null);
    assert.equal(heirSchoolDossierLine(heir()), null);

    const m = madchenHeir();
    assert.equal(heirSchoolDossierBadge(m), 'Mädchen (0/4 Bloods · 2/4 Drills)');
    const mLine = heirSchoolDossierLine(m)!;
    assert.ok(mLine.includes('enrolled in the Atlantis Mädchen') && mLine.includes('0/4 bloods sealed') && mLine.includes('2/4 drills'), mLine);
    assert.ok(mLine.includes('bloodlust 32/100'));

    const mElite = madchenHeir({}, { trainingCycles: 4, graduated: true, bloodRites: { completed: 4, fatalities: 2, humiliations: 1 } });
    assert.equal(heirSchoolDossierBadge(mElite), 'Mädchen · Elite (4/4 Bloods · 4/4 Drills)');
    assert.ok(heirSchoolDossierLine(mElite)!.includes('Mädchen · Elite of the yard'));

    const j = enrolledJunge({}, 30).dynasty.heirs[0];
    const jBadge = heirSchoolDossierBadge(j)!;
    assert.ok(jBadge.startsWith('Junge ('), jBadge);
    assert.ok(jBadge.includes('0/4 Rites') && jBadge.includes('Darkness 30/100'), jBadge);
    assert.ok(!jBadge.includes('Mädchen'), 'a Junge badge never borrows the other school label');
    const jLine = heirSchoolDossierLine(j)!;
    assert.ok(jLine.includes('Concilium Umbrae') && jLine.includes('0/4 rites sealed') && jLine.includes('Darkness 30/100'), jLine);
    assert.ok(jLine.includes('Brothers '), jLine);
    assert.ok(!jLine.includes('Mädchen'));

    const jElite = eliteFixture().campaign.dynasty.heirs[0];
    const jEliteBadge = heirSchoolDossierBadge(jElite)!;
    assert.ok(jEliteBadge.startsWith('Junge · Elite ('), jEliteBadge);
    assert.ok(heirSchoolDossierBadge(jElite)!.includes('4/4 Rites'));
  }],
  ['Wave 118 — one printed receipt per landed deed with its belief delta, refused on a failed roll', () => {
    const jungeReceipt = schoolDeedReceipt({
      school: 'jungen',
      deed: 'destroy_character',
      cycle: 14,
      actorName: 'Octavius Vex',
      targetName: 'Marcus the baker',
      gang: 3,
    });
    assert.ok(jungeReceipt, 'a landed Junge deed prints one receipt');
    assert.equal(jungeReceipt!.school, 'jungen');
    assert.equal(jungeReceipt!.deed, 'destroy_character');
    assert.deepEqual(jungeReceipt!.belief, { trust: -2, fear: 3, resentment: 3 });
    assert.equal(jungeReceipt!.beliefLine, 'trust -2, fear +3, resentment +3');
    assert.ok(jungeReceipt!.headline.endsWith(' (trust -2, fear +3, resentment +3)'), jungeReceipt!.headline);
    assert.ok(jungeReceipt!.headline.length <= 140);
    assert.ok(!jungeReceipt!.headline.includes('Octavius Vex'), 'the Junge is never named');
    assert.ok(jungeReceipt!.headline.includes('Marcus the baker'));

    const mReceipt = schoolDeedReceipt({
      school: 'madchen',
      deed: 'humiliate',
      cycle: 11,
      actorName: 'Flavia Vex',
      targetName: 'Cassius',
    });
    assert.ok(mReceipt, 'a landed Mädchen deed prints one receipt');
    assert.equal(mReceipt!.school, 'madchen');
    assert.equal(mReceipt!.beliefLine, 'resentment +2');
    assert.ok(mReceipt!.headline.startsWith('Flavia Vex — '), mReceipt!.headline);
    assert.ok(mReceipt!.headline.includes('Cassius is humiliated'));
    assert.ok(mReceipt!.headline.endsWith(' (resentment +2)'), mReceipt!.headline);

    assert.equal(schoolDeedReceipt({ school: 'jungen', deed: 'destroy_character', landed: false, targetName: 'Marcus the baker' }), null, 'a failed roll prints nothing');
    assert.equal(schoolDeedReceipt({ school: 'jungen', deed: 'humiliate', targetName: 'Cassius' }), null, 'wrong school for the deed prints nothing');
    assert.equal(schoolDeedReceipt({ school: 'madchen', deed: 'torture', targetName: 'Brutus' }), null);
  }],
];

test('jungenStory.test.ts — 16 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'jungenStory.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
