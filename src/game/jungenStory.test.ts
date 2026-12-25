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
  JUNGEN_SHADOW_TIERS,
  JUNGEN_UMBRA_BASE_BLURB,
  JUNGEN_UMBRA_FALLBACK_BLURB,
  JUNGEN_UMBRA_FALLBACK_STATS,
  JUNGEN_UMBRA_WAITING_LINE,
  jungenActaWhisper,
  jungenActaWhisperFor,
  jungenShadowTier,
  jungenShadowTierLabel,
  jungenUmbraBlurb,
  jungenUmbraStatsLine,
  newestJungenStrike,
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
  // Wave 116 — the four mind rites are sealed before the drills end.
  for (const kind of JUNGEN_RITE_ORDER) state = performJungenRite(state, h.id, kind).state;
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
];

test('jungenStory.test.ts — 11 cases', async () => {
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
