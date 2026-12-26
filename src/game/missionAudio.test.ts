// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

import { ARENA_SFX_CUES } from './arenaAudio';
import { finisherSoundTimeline } from './arenaFinisher';
import {
  ARENA_MAEDCHEN_IMPACT_MS,
  ARENA_PLAY_DELAY_CEILING_MS,
  MISSION_STAGE_CONTACT_MS,
  MISSION_STAGE_HOLD_END_MS,
  MISSION_STAGE_IMPACT_START_MS,
  MISSION_STAGE_OFFSET_MS,
  MISSION_STAGE_TOTAL_MS,
  MISSION_STAGE_TRAVEL_END_MS,
  TORTURE_BLOW_COUNT,
  TORTURE_BLOW_EVERY_MS,
  TORTURE_BREAK_MS,
  TORTURE_FIRST_BLOW_MS,
  ZERSETZUNG_BREAK_MS,
  ZERSETZUNG_FIRST_WHISPER_MS,
  ZERSETZUNG_PULSE_EVERY_MS,
  ZERSETZUNG_WHISPER_COUNT,
  missionBeatNames,
  missionCuePlan,
  missionSoundTimeline,
  playMissionCue,
  playMissionScore,
  type MissionSoundCue,
  type MissionSoundRequest,
} from './missionAudio';

const CATALOG: ReadonlySet<string> = new Set(ARENA_SFX_CUES.map((cue) => cue.id));
const rows = (cues: readonly MissionSoundCue[]) =>
  cues.map((cue) => [cue.beat, cue.atMs, cue.cue, cue.volume] as const);

const CLEAN: MissionSoundRequest = { school: 'maedchen', method: 'assassinate', severity: 'wound', success: true };
const BLOOD: MissionSoundRequest = { school: 'maedchen', method: 'assassinate', severity: 'blood', success: true };
const ZERSETZUNG: MissionSoundRequest = { school: 'jungen', method: 'zersetzung', success: true };
const TORTURE: MissionSoundRequest = { school: 'jungen', method: 'torture', success: true };

function assertSortedInsideHold(cues: readonly MissionSoundCue[]): void {
  let previous = -1;
  for (const cue of cues) {
    assert.ok(Number.isInteger(cue.atMs) && cue.atMs >= 0, `atMs must be a non-negative integer: ${cue.atMs}`);
    assert.ok(cue.atMs >= previous, `timeline must be sorted by atMs (${cue.atMs} after ${previous})`);
    assert.ok(cue.atMs <= MISSION_STAGE_HOLD_END_MS, `beat ${cue.beat} at ${cue.atMs} lands after the hold`);
    previous = cue.atMs;
  }
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Mädchen assassinate at wound sits on the 1020 ms contact', () => {
    assert.deepEqual(rows(missionSoundTimeline(CLEAN)), [
      ['riser', 660, 'swing_riser', 0.55],
      ['contact', 1020, 'poleaxe_cleave', 1],
      ['contact', 1038, 'impact_flesh', 0.85],
      ['contact', 1056, 'cast_chime', 0.45],
      ['fall', 1480, 'body_fall', 0.95],
      ['clatter', 1500, 'armor_clatter', 0.7],
      ['sting', 1640, 'brass_sting', 0.8],
    ]);
    assertSortedInsideHold(missionSoundTimeline(CLEAN));
  }],

  ['the fatality shift is the arena timeline + 310 ms for every kept beat', () => {
    assert.equal(MISSION_STAGE_OFFSET_MS, 310);
    assert.equal(MISSION_STAGE_CONTACT_MS - ARENA_MAEDCHEN_IMPACT_MS, MISSION_STAGE_OFFSET_MS);
    const arena = finisherSoundTimeline('maedchen', 'fatality');
    const kept = arena.filter(
      (cue) =>
        !(cue.cue.startsWith('crowd_') || cue.cue === 'humiliation_razz') && cue.beat !== 'clatter',
    );
    assert.deepEqual(
      rows(missionSoundTimeline(BLOOD)),
      kept.map((cue) => [cue.beat, cue.atMs + MISSION_STAGE_OFFSET_MS, cue.cue, cue.volume] as const),
    );
    // The arena lands at 710 ms; the citadel stage's blood flash is at 1020 ms.
    assert.equal(ARENA_MAEDCHEN_IMPACT_MS, 710);
    assert.equal(MISSION_STAGE_CONTACT_MS, 1020);
  }],

  ['a clean blood cut drops the armour clatter; a missing severity defaults to blood', () => {
    const blood = missionSoundTimeline(BLOOD);
    assert.equal(blood.length, 6);
    assert.ok(!blood.some((cue) => cue.beat === 'clatter'));
    assert.ok(!blood.some((cue) => cue.cue === 'armor_clatter'));
    const implicit = missionSoundTimeline({ school: 'maedchen', method: 'assassinate', success: true });
    assert.deepEqual(rows(implicit), rows(blood));
    assert.deepEqual(rows(missionSoundTimeline({ school: 'maedchen', method: 'assassinate' })), rows(blood));
  }],

  ['wound, dismember and decapitate keep the armour clatter at 1500 ms', () => {
    for (const severity of ['wound', 'dismember', 'decapitate'] as const) {
      const cues = missionSoundTimeline({ school: 'maedchen', method: 'assassinate', severity, success: true });
      const clatter = cues.find((cue) => cue.beat === 'clatter');
      assert.ok(clatter, `${severity} must keep the clatter`);
      assert.equal(clatter.cue, 'armor_clatter');
      assert.equal(clatter.atMs, 1500);
      assert.equal(clatter.volume, 0.7);
      assert.equal(cues.length, 7);
    }
  }],

  ['a miss is the riser only — no contact, no fall, no sting, no crowd', () => {
    assert.deepEqual(rows(missionSoundTimeline({ ...CLEAN, success: false })), [['riser', 660, 'swing_riser', 0.55]]);
    assert.deepEqual(rows(missionSoundTimeline({ ...CLEAN, severity: 'decapitate', success: false })), [
      ['riser', 660, 'swing_riser', 0.55],
    ]);
    assert.deepEqual(rows(missionSoundTimeline({ ...CLEAN, severity: 'miss', success: true })), [
      ['riser', 660, 'swing_riser', 0.55],
    ]);
    assert.deepEqual(rows(missionSoundTimeline({ school: 'maedchen', method: 'humiliate', success: false })), [
      ['riser', 700, 'swing_riser', 0.4],
    ]);
    assert.equal(missionSoundTimeline({ ...CLEAN, success: false, audience: 'public' }).length, 1);
  }],

  ['numeric severity 0..4 maps onto the Mädchen ladder', () => {
    const withSeverity = (severity: number, success = true) =>
      missionSoundTimeline({ school: 'maedchen', method: 'assassinate', severity, success });
    assert.deepEqual(rows(withSeverity(0)), rows(missionSoundTimeline(BLOOD)));
    assert.deepEqual(rows(withSeverity(1)), rows(missionSoundTimeline(BLOOD)));
    assert.ok(withSeverity(2).some((cue) => cue.beat === 'clatter'));
    assert.ok(withSeverity(3).some((cue) => cue.beat === 'clatter'));
    assert.ok(withSeverity(4).some((cue) => cue.beat === 'clatter'));
    assert.ok(withSeverity(99).some((cue) => cue.beat === 'clatter'));
    // success === false always wins: no severity can turn a failed strike into a hit.
    assert.deepEqual(rows(withSeverity(0, false)), [['riser', 660, 'swing_riser', 0.55]]);
    assert.deepEqual(rows(withSeverity(4, false)), [['riser', 660, 'swing_riser', 0.55]]);
  }],

  ['Mädchen humiliation plays the prop voice at contact and the soft fall', () => {
    const cues = missionSoundTimeline({
      school: 'maedchen',
      method: 'humiliate',
      severity: 'wound',
      success: true,
      propId: 'pacifier_scepter',
    });
    assert.deepEqual(rows(cues), [
      ['riser', 700, 'swing_riser', 0.4],
      ['prop', 1020, 'pacifier_squeak', 0.8],
      ['fall', 1480, 'body_fall', 0.45],
    ]);
    assert.ok(!cues.some((cue) => ['sting', 'clatter', 'contact'].includes(cue.beat)));
    assert.ok(!cues.some((cue) => cue.cue === 'brass_sting' || cue.cue === 'cast_chime'));
    assertSortedInsideHold(cues);
  }],

  ['the five humour props each pick their arena voice at 1020 ms', () => {
    const props: Array<[string, string]> = [
      ['rubber_chicken', 'chicken_honk'],
      ['pacifier_scepter', 'pacifier_squeak'],
      ['pram_of_the_fallen', 'pram_creak'],
      ['cap_and_bells', 'jester_bells'],
      ['diaper_of_shame', 'raspberry_rasp'],
    ];
    for (const [propId, cue] of props) {
      const prop = missionSoundTimeline({ school: 'maedchen', method: 'humiliate', propId, success: true }).find(
        (entry) => entry.beat === 'prop',
      );
      assert.ok(prop, `${propId} must produce a prop beat`);
      assert.equal(prop.atMs, 1020);
      assert.equal(prop.cue, cue);
      assert.equal(prop.volume, 0.8);
    }
    const unknownProp = missionSoundTimeline({
      school: 'maedchen',
      method: 'humiliate',
      propId: 'not_a_prop',
      success: true,
    }).find((entry) => entry.beat === 'prop');
    assert.equal(unknownProp?.cue, 'pacifier_squeak');
    const noProp = missionSoundTimeline({ school: 'maedchen', method: 'humiliate', success: true }).find(
      (entry) => entry.beat === 'prop',
    );
    assert.equal(noProp?.cue, 'pacifier_squeak');
  }],

  ['no crowd voice in a private night: the default audience is none', () => {
    for (const request of [{ ...CLEAN }, { school: 'maedchen', method: 'humiliate', success: true } as const, ZERSETZUNG, TORTURE]) {
      for (const audience of [undefined, 'none'] as const) {
        const cues = missionSoundTimeline({ ...request, audience });
        assert.ok(cues.length > 0);
        for (const cue of cues) {
          assert.ok(!cue.cue.startsWith('crowd_'), `private night leaked ${cue.cue}`);
          assert.ok(cue.cue !== 'humiliation_razz', 'private night leaked the razz');
        }
      }
    }
  }],

  ['an audience restores the arena crowd on the shifted Mädchen clock', () => {
    const fatality = missionSoundTimeline({ ...CLEAN, audience: 'public' });
    assert.equal(fatality.length, 10);
    assert.deepEqual(
      rows(fatality.filter((cue) => ['gasp', 'apex', 'hush'].includes(cue.beat))),
      [
        ['gasp', 310, 'crowd_gasp', 0.85],
        ['apex', 1060, 'crowd_apex', 0.95],
        ['hush', 1260, 'crowd_hush', 0.5],
      ],
    );
    assertSortedInsideHold(fatality);
    const humiliation = missionSoundTimeline({
      school: 'maedchen',
      method: 'humiliate',
      success: true,
      propId: 'rubber_chicken',
      audience: 'public',
    });
    assert.deepEqual(rows(humiliation), [
      ['gasp', 310, 'crowd_gasp', 0.8],
      ['riser', 700, 'swing_riser', 0.4],
      ['prop', 1020, 'chicken_honk', 0.8],
      ['laugh', 1080, 'crowd_laugh', 0.85],
      ['razz', 1240, 'humiliation_razz', 0.8],
      ['fall', 1480, 'body_fall', 0.45],
    ]);
    assertSortedInsideHold(humiliation);
  }],

  ['Zersetzung: contact, five whispers, two flinches, the break', () => {
    const cues = missionSoundTimeline(ZERSETZUNG);
    assert.deepEqual(rows(cues), [
      ['contact', 1020, 'expose_sting', 0.8],
      ['whisper', 1150, 'whisper', 0.6],
      ['whisper', 1370, 'whisper', 0.6],
      ['flinch', 1370, 'stun_ring', 0.6],
      ['whisper', 1590, 'whisper', 0.6],
      ['whisper', 1810, 'whisper', 0.6],
      ['flinch', 1810, 'stun_ring', 0.6],
      ['whisper', 2030, 'whisper', 0.6],
      ['break', 2140, 'body_fall', 0.9],
    ]);
    assert.deepEqual(
      cues.filter((cue) => cue.cue === 'whisper').map((cue) => cue.atMs),
      [1150, 1370, 1590, 1810, 2030],
    );
    assert.equal(ZERSETZUNG_FIRST_WHISPER_MS, 1150);
    assert.equal(ZERSETZUNG_PULSE_EVERY_MS, 220);
    assert.equal(ZERSETZUNG_WHISPER_COUNT, 5);
    assert.equal(ZERSETZUNG_BREAK_MS, 2140);
    assert.deepEqual(
      cues.filter((cue) => cue.beat === 'flinch').map((cue) => cue.atMs),
      [1370, 1810],
    );
    assertSortedInsideHold(cues);
  }],

  ['Zersetzung whispers stay above the 160 ms whisper rate limit in audio.ts', () => {
    const whispers = missionSoundTimeline(ZERSETZUNG)
      .filter((cue) => cue.cue === 'whisper')
      .map((cue) => cue.atMs);
    assert.ok(whispers.length === 5);
    for (let i = 1; i < whispers.length; i += 1) {
      assert.ok(whispers[i] - whispers[i - 1] >= 160, `whisper gap ${whispers[i] - whispers[i - 1]} ms is under the rate limit`);
    }
    assert.equal(whispers[1] - whispers[0], ZERSETZUNG_PULSE_EVERY_MS);
  }],

  ['Torture: four blows, a stagger, the break on its own fixed dry clock', () => {
    const cues = missionSoundTimeline(TORTURE);
    assert.deepEqual(rows(cues), [
      ['swing', 860, 'swing_light', 0.45],
      ['contact', 1020, 'impact_flesh', 0.95],
      ['swing', 1140, 'swing_light', 0.4],
      ['blow', 1300, 'impact_flesh', 0.85],
      ['swing', 1420, 'swing_light', 0.4],
      ['blow', 1580, 'impact_flesh', 0.85],
      ['swing', 1700, 'swing_light', 0.4],
      ['blow', 1860, 'impact_flesh', 0.8],
      ['stagger', 1990, 'stun_ring', 0.55],
      ['break', 2140, 'body_fall', 0.9],
    ]);
    assert.deepEqual(
      cues.filter((cue) => cue.beat === 'contact' || cue.beat === 'blow').map((cue) => cue.atMs),
      [1020, 1300, 1580, 1860],
    );
    assert.equal(TORTURE_FIRST_BLOW_MS, 1020);
    assert.equal(TORTURE_BLOW_EVERY_MS, 280);
    assert.equal(TORTURE_BLOW_COUNT, 4);
    assert.equal(TORTURE_BREAK_MS, 2140);
    assertSortedInsideHold(cues);
  }],

  ['every Jungen beat fits inside the hold (≤ 2220 ms), never after restore', () => {
    for (const method of ['zersetzung', 'torture']) {
      for (const audience of ['none', 'jungen', 'public'] as const) {
        const cues = missionSoundTimeline({ school: 'jungen', method, success: true, audience });
        assert.ok(cues.length >= 9, `${method}/${audience} produced too few beats`);
        assertSortedInsideHold(cues);
        assert.equal(cues[cues.length - 1].atMs, 2140);
      }
    }
    assert.ok(ZERSETZUNG_BREAK_MS < MISSION_STAGE_HOLD_END_MS);
    assert.ok(MISSION_STAGE_HOLD_END_MS < MISSION_STAGE_TOTAL_MS);
  }],

  ['a failed Jungen rite is one deflated beat and never the break', () => {
    assert.deepEqual(rows(missionSoundTimeline({ ...ZERSETZUNG, success: false, audience: 'public' })), [
      ['whisper', 1020, 'whisper', 0.6],
    ]);
    assert.deepEqual(rows(missionSoundTimeline({ ...TORTURE, success: false, audience: 'public' })), [
      ['contact', 1020, 'stun_ring', 0.6],
    ]);
    for (const method of ['zersetzung', 'torture']) {
      const cues = missionSoundTimeline({ school: 'jungen', method, success: false });
      assert.ok(!cues.some((cue) => cue.cue === 'body_fall' || cue.beat === 'break'));
      assert.ok(!cues.some((cue) => cue.cue.startsWith('crowd_')));
    }
  }],

  ['the stage clock constants are the seat-08 contract', () => {
    assert.equal(MISSION_STAGE_TRAVEL_END_MS, 600);
    assert.equal(MISSION_STAGE_IMPACT_START_MS, 600);
    assert.equal(MISSION_STAGE_CONTACT_MS, 1020);
    assert.equal(MISSION_STAGE_HOLD_END_MS, 2220);
    assert.equal(MISSION_STAGE_TOTAL_MS, 2670);
    assert.equal(ARENA_MAEDCHEN_IMPACT_MS, 710);
    assert.equal(MISSION_STAGE_OFFSET_MS, MISSION_STAGE_CONTACT_MS - ARENA_MAEDCHEN_IMPACT_MS);
    assert.equal(ARENA_PLAY_DELAY_CEILING_MS, 500);
    assert.ok(MISSION_STAGE_TRAVEL_END_MS < MISSION_STAGE_CONTACT_MS);
    assert.ok(MISSION_STAGE_HOLD_END_MS < MISSION_STAGE_TOTAL_MS);
    assert.ok(MISSION_STAGE_HOLD_END_MS - MISSION_STAGE_CONTACT_MS === 1200);
  }],

  ['missionCuePlan splits beats around the arena 500 ms ceiling and the parts sum exactly', () => {
    for (let t = 0; t <= 3000; t += 1) {
      const plan = missionCuePlan(t);
      assert.equal(plan.timerMs + plan.arenaDelayMs, t, `split must preserve the beat at ${t}`);
      assert.ok(plan.timerMs >= 0);
      assert.ok(plan.arenaDelayMs >= 0 && plan.arenaDelayMs <= ARENA_PLAY_DELAY_CEILING_MS);
      assert.equal(plan.timerMs > 0, t > ARENA_PLAY_DELAY_CEILING_MS);
    }
    assert.deepEqual(missionCuePlan(0), { timerMs: 0, arenaDelayMs: 0 });
    assert.deepEqual(missionCuePlan(250), { timerMs: 0, arenaDelayMs: 250 });
    assert.deepEqual(missionCuePlan(500), { timerMs: 0, arenaDelayMs: 500 });
    assert.deepEqual(missionCuePlan(501), { timerMs: 1, arenaDelayMs: 500 });
    assert.deepEqual(missionCuePlan(1020), { timerMs: 520, arenaDelayMs: 500 });
    assert.deepEqual(missionCuePlan(1640), { timerMs: 1140, arenaDelayMs: 500 });
    assert.deepEqual(missionCuePlan(2670), { timerMs: 2170, arenaDelayMs: 500 });
    assert.deepEqual(missionCuePlan(-20), { timerMs: 0, arenaDelayMs: 0 });
    assert.deepEqual(missionCuePlan(Number.NaN), { timerMs: 0, arenaDelayMs: 0 });
    // The citadel's contact beat (1020 ms) is past the arena's own delay ceiling.
    const contact = missionCuePlan(MISSION_STAGE_CONTACT_MS);
    assert.equal(contact.arenaDelayMs, 500);
    assert.equal(contact.timerMs, 520);
  }],

  ['every cue is a real catalog cue or the whisper, with a legal volume inside the hold', () => {
    const all: MissionSoundCue[] = [];
    for (const school of ['maedchen', 'jungen']) {
      for (const method of ['assassinate', 'humiliate', 'torture', 'zersetzung']) {
        for (const success of [true, false]) {
          for (const audience of ['none', 'jungen', 'public']) {
            all.push(
              ...missionSoundTimeline({
                school,
                method,
                severity: 'wound',
                success,
                audience,
                propId: 'rubber_chicken',
              }),
            );
          }
        }
      }
    }
    assert.ok(all.length > 100);
    for (const cue of all) {
      assert.ok(cue.cue === 'whisper' || CATALOG.has(cue.cue), `unknown cue ${cue.cue}`);
      assert.ok(Number.isFinite(cue.volume) && cue.volume > 0 && cue.volume <= 1, `volume ${cue.volume}`);
      assert.ok(typeof cue.beat === 'string' && cue.beat.length > 0);
      assert.ok(Number.isInteger(cue.atMs) && cue.atMs >= 0);
      assert.ok(cue.atMs <= MISSION_STAGE_HOLD_END_MS, `${cue.beat} at ${cue.atMs} lands after the hold`);
    }
    const plan = missionCuePlan(1640);
    assert.equal(plan.timerMs + plan.arenaDelayMs, 1640);
  }],

  ['missionBeatNames dedupes the beat names in time order for data-mission-audio-beats', () => {
    const names = (request: MissionSoundRequest) => missionBeatNames(missionSoundTimeline(request));
    assert.equal(names(CLEAN), 'riser,contact,fall,clatter,sting');
    assert.equal(names(BLOOD), 'riser,contact,fall,sting');
    assert.equal(names({ school: 'maedchen', method: 'humiliate', success: true }), 'riser,prop,fall');
    assert.equal(names(ZERSETZUNG), 'contact,whisper,flinch,break');
    assert.equal(names(TORTURE), 'swing,contact,blow,stagger,break');
    assert.equal(names({ ...CLEAN, success: false }), 'riser');
    assert.equal(names({ ...CLEAN, audience: 'public' }), 'gasp,riser,contact,apex,hush,fall,clatter,sting');
    assert.equal(names({ school: 'jungen', method: 'torture', success: false }), 'contact');
    assert.equal(missionBeatNames([]), '');
    assert.equal(missionBeatNames(missionSoundTimeline(null)), '');
    // No repeated names, whatever the cue count.
    const namesList = missionBeatNames(missionSoundTimeline(CLEAN)).split(',');
    assert.equal(new Set(namesList).size, namesList.length);
  }],

  ['Jungen audience: other Jungen get murmur and laugh, the public gets gasp and cheer', () => {
    const jungen = missionSoundTimeline({ ...ZERSETZUNG, audience: 'jungen' });
    assert.deepEqual(rows(jungen.filter((cue) => cue.cue.startsWith('crowd_'))), [
      ['witness', 1020, 'crowd_murmur', 0.35],
      ['applause', 2140, 'crowd_laugh', 0.5],
    ]);
    assertSortedInsideHold(jungen);
    const publicTorture = missionSoundTimeline({ ...TORTURE, audience: 'public' });
    assert.deepEqual(rows(publicTorture.filter((cue) => cue.cue.startsWith('crowd_'))), [
      ['witness', 1020, 'crowd_gasp', 0.5],
      ['applause', 2140, 'crowd_cheer', 0.55],
    ]);
    assertSortedInsideHold(publicTorture);
  }],

  ['unknown input is total: unknown school returns none, unlisted methods fall back', () => {
    assert.deepEqual(missionSoundTimeline(null), []);
    assert.deepEqual(missionSoundTimeline(undefined), []);
    assert.deepEqual(missionSoundTimeline({ school: 'unknown', method: 'assassinate' }), []);
    assert.deepEqual(rows(missionSoundTimeline({ school: 'jungen' })), rows(missionSoundTimeline(ZERSETZUNG)));
    // The world stage spells the school 'madchen'; the module accepts both spellings.
    assert.deepEqual(rows(missionSoundTimeline({ ...BLOOD, school: 'madchen' })), rows(missionSoundTimeline(BLOOD)));
    assert.deepEqual(rows(missionSoundTimeline({ ...BLOOD, school: 'mädchen' })), rows(missionSoundTimeline(BLOOD)));
    // Any Mädchen method other than 'humiliate' is the fatality; any Jungen method other than 'torture' is the whisper stack.
    assert.deepEqual(rows(missionSoundTimeline({ ...BLOOD, method: 'sabotage' })), rows(missionSoundTimeline(BLOOD)));
    assert.deepEqual(rows(missionSoundTimeline({ school: 'jungen', method: 'sabotage', success: true })), rows(missionSoundTimeline(ZERSETZUNG)));
    assert.deepEqual(rows(missionSoundTimeline({ school: 'jungen', method: 'interrogation', success: true })), rows(missionSoundTimeline(ZERSETZUNG)));
    // targetKind is part of the stage's request shape and is accepted without changing the score.
    assert.deepEqual(rows(missionSoundTimeline({ ...BLOOD, targetKind: 'patrician' })), rows(missionSoundTimeline(BLOOD)));
  }],

  ['runtime helpers are safe without an AudioContext and stop() cancels pending beats', () => {
    assert.doesNotThrow(() => playMissionCue('move_step', { atMs: 0 }));
    assert.doesNotThrow(() => playMissionCue('whisper', { atMs: 0 }));
    assert.doesNotThrow(() => playMissionCue('move_step', { atMs: 0, volume: 0.5 }));
    assert.doesNotThrow(() => playMissionCue('not_a_cue' as never, { atMs: 0 }));
    assert.doesNotThrow(() => playMissionCue('move_step'));
    const handle = playMissionScore(missionSoundTimeline(CLEAN));
    assert.equal(typeof handle.stop, 'function');
    handle.stop();
    assert.doesNotThrow(() => handle.stop());
    assert.doesNotThrow(() => playMissionScore([]).stop());
  }],
];

test('missionAudio.test.ts — 22 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'missionAudio.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
