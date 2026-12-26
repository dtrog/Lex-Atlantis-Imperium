// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 125 — the Jungen find their voice.
 *
 * The pure design contract (src/game/jungenAudio.ts): the five-tier darkness
 * drone table, the ten-recipe budget (eight one-shots, two loops) with its
 * duck and layer limits, the ledge-crossing and fresh-seizure seams, and the
 * mission-board cue map. Plus source-level proof that audio.ts carries
 * playJungenCue and App.tsx calls the four seams.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
// Imported before audio/jungenAudio on purpose: this breaks the pre-existing
// jungenEngine -> ... -> actaDiurna -> jungenStory import cycle at a safe point.
import { JUNGEN_SHADOW_TIERS } from './jungenStory';
import { audioEngine } from './audio';
import {
  JUNGEN_AUDIO_LIMITS,
  JUNGEN_CUE_RECIPES,
  JUNGEN_DRONE_TIERS,
  JUNGEN_LOOP_CUES,
  JUNGEN_MISSION_CUES,
  JUNGEN_ONESHOT_CUES,
  darknessDroneFor,
  jungenLedgeCrossed,
  jungenMissionCueFor,
  jungenSeizureCuesIn,
} from './jungenAudio';
import type { CampaignState } from './types';

const audioSource = readFileSync(new URL('./audio.ts', import.meta.url), 'utf8');
const appSource = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');

type ProbeOp = { id: string; kind: string };

const jungeHeir = (id: string, darkness: number, enrolled = true, operations: ProbeOp[] = []) => ({
  id,
  name: 'Heir ' + id,
  jungen: { enrolled, darkness, operations },
});

const stateWith = (heirs: unknown[]) => ({ dynasty: { heirs } }) as unknown as CampaignState;

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the five doctrine tiers: boundary readings pick the right tier', () => {
    const bounds: Array<[number, number]> = [
      [0, 0], [24, 0], [25, 1], [49, 1], [50, 2], [74, 2], [75, 3], [84, 3], [85, 4], [100, 4],
    ];
    for (const [darkness, tier] of bounds) {
      assert.equal(darknessDroneFor(darkness).tier, tier, 'darkness ' + darkness);
    }
  }],
  ['the tier labels are the doctrine names, low to high', () => {
    assert.deepEqual(JUNGEN_DRONE_TIERS.map((t) => t.label), [
      'Shadowless', 'Cunning', 'Dark', 'Umbrae', 'Seized',
    ]);
    assert.deepEqual(JUNGEN_DRONE_TIERS.map((t) => t.tier), [0, 1, 2, 3, 4]);
  }],
  ['the drone labels match the darkness meter tier labels at their own thresholds', () => {
    for (let i = 0; i < JUNGEN_SHADOW_TIERS.length; i++) {
      const tier = JUNGEN_SHADOW_TIERS[i];
      const drone = darknessDroneFor(tier.min);
      assert.equal(drone.tier, i, tier.label + ' tier index');
      assert.equal(drone.label, tier.label, tier.label + ' label');
    }
  }],
  ['darkness is clamped 0–100 and garbage reads as Shadowless', () => {
    assert.equal(darknessDroneFor(-5).tier, 0);
    assert.equal(darknessDroneFor(-0.001).label, 'Shadowless');
    assert.equal(darknessDroneFor(101).tier, 4);
    assert.equal(darknessDroneFor(1000).tier, 4);
    assert.equal(darknessDroneFor(Number.NaN).tier, 0);
    assert.equal(darknessDroneFor(Number.POSITIVE_INFINITY).tier, 0);
    assert.equal(darknessDroneFor(Number.NEGATIVE_INFINITY).tier, 0);
  }],
  ['Seized is the only tier with the 41.2 Hz sub and the companion minor second starts at Cunning', () => {
    assert.equal(JUNGEN_DRONE_TIERS[0].companionHz, null);
    for (const tier of JUNGEN_DRONE_TIERS.slice(1)) {
      assert.equal(typeof tier.companionHz, 'number');
      assert.ok((tier.companionHz as number) > tier.rootHz, 'the companion sits above the root');
    }
    for (const tier of JUNGEN_DRONE_TIERS.slice(0, 4)) assert.equal(tier.subHz, undefined);
    assert.equal(JUNGEN_DRONE_TIERS[4].subHz, 41.2);
    assert.equal(JUNGEN_DRONE_TIERS[4].companionHz, 87.31);
    assert.equal(darknessDroneFor(85).subHz, 41.2);
    assert.equal(darknessDroneFor(84).subHz, undefined);
  }],
  ['the meter can be heard: root falls, gain and tremolo rise, the filter closes', () => {
    for (let i = 1; i < JUNGEN_DRONE_TIERS.length; i++) {
      const prev = JUNGEN_DRONE_TIERS[i - 1];
      const tier = JUNGEN_DRONE_TIERS[i];
      assert.ok(tier.rootHz < prev.rootHz, 'root falls at tier ' + i);
      assert.ok(tier.gain > prev.gain, 'gain rises at tier ' + i);
      assert.ok(tier.tremoloHz > prev.tremoloHz, 'tremolo rises at tier ' + i);
      assert.ok(tier.lowpassHz < prev.lowpassHz, 'lowpass closes at tier ' + i);
    }
  }],
  ['ten recipes: eight one-shot cues and two loops, keyed by every sound', () => {
    assert.equal(JUNGEN_ONESHOT_CUES.length, 8);
    assert.equal(JUNGEN_LOOP_CUES.length, 2);
    assert.equal(Object.keys(JUNGEN_CUE_RECIPES).length, 10);
    assert.deepEqual(
      Object.keys(JUNGEN_CUE_RECIPES).sort(),
      [...JUNGEN_ONESHOT_CUES, ...JUNGEN_LOOP_CUES].sort(),
    );
    assert.equal(new Set([...JUNGEN_ONESHOT_CUES, ...JUNGEN_LOOP_CUES]).size, 10);
    assert.equal(new Set(JUNGEN_ONESHOT_CUES).size, 8);
  }],
  ['every one-shot fits the budget: at most 2450 ms and 5 layers; the seizure is the longest', () => {
    for (const cue of JUNGEN_ONESHOT_CUES) {
      const recipe = JUNGEN_CUE_RECIPES[cue];
      assert.equal(recipe.kind, 'oneshot', cue);
      assert.ok(recipe.durationMs > 0 && recipe.durationMs <= JUNGEN_AUDIO_LIMITS.maxOneshotMs, cue + ' duration ' + recipe.durationMs);
      assert.ok(recipe.layers >= 1 && recipe.layers <= JUNGEN_AUDIO_LIMITS.maxOneshotLayers, cue + ' layers ' + recipe.layers);
    }
    assert.equal(JUNGEN_CUE_RECIPES.jungen_seizure.durationMs, 2450);
    assert.equal(Math.max(...JUNGEN_ONESHOT_CUES.map((c) => JUNGEN_CUE_RECIPES[c].durationMs)), 2450);
  }],
  ['the two loops stay within 4 layers and the contract allows exactly two continuous graphs', () => {
    assert.equal(JUNGEN_LOOP_CUES.length, JUNGEN_AUDIO_LIMITS.continuousGraphs);
    for (const cue of JUNGEN_LOOP_CUES) {
      const recipe = JUNGEN_CUE_RECIPES[cue];
      assert.equal(recipe.kind, 'loop', cue);
      assert.equal(recipe.durationMs, 0, cue + ' is open-ended');
      assert.ok(recipe.layers >= 1 && recipe.layers <= JUNGEN_AUDIO_LIMITS.maxLoopLayers, cue + ' layers');
      assert.equal(recipe.duck, undefined, cue + ' ducks nothing');
    }
  }],
  ['only ledge, seizure and strike duck the music, all inside the safe ranges', () => {
    const ducked = JUNGEN_ONESHOT_CUES.filter((cue) => JUNGEN_CUE_RECIPES[cue].duck !== undefined).sort();
    assert.deepEqual(ducked, ['jungen_ledge', 'jungen_seizure', 'jungen_strike']);
    for (const cue of ducked) {
      const duck = JUNGEN_CUE_RECIPES[cue].duck!;
      assert.ok(duck.level >= 0.05 && duck.level <= 1, cue + ' level ' + duck.level);
      assert.ok(duck.holdMs >= 40 && duck.holdMs <= 6000, cue + ' hold ' + duck.holdMs);
      assert.ok(duck.releaseMs >= 40 && duck.releaseMs <= 4000, cue + ' release ' + duck.releaseMs);
    }
    assert.deepEqual(JUNGEN_CUE_RECIPES.jungen_seizure.duck, { level: 0.22, holdMs: 2400, releaseMs: 1400 });
    assert.deepEqual(JUNGEN_CUE_RECIPES.jungen_strike.duck, { level: 0.78, holdMs: 420, releaseMs: 350 });
    assert.deepEqual(JUNGEN_CUE_RECIPES.jungen_ledge.duck, { level: 0.8, holdMs: 300, releaseMs: 250 });
  }],
  ['the audio limits are pinned: 2450 ms, 5 one-shot layers, 4 loop layers, 2 graphs, 250 ms ramp', () => {
    assert.deepEqual({ ...JUNGEN_AUDIO_LIMITS }, {
      maxOneshotMs: 2450,
      maxOneshotLayers: 5,
      maxLoopLayers: 4,
      continuousGraphs: 2,
      rampMs: 250,
    });
  }],
  ['ledge crossed: 84 → 85 fires; darkness is rounded first', () => {
    assert.equal(jungenLedgeCrossed(stateWith([jungeHeir('a', 84)]), stateWith([jungeHeir('a', 85)])), true);
    assert.equal(jungenLedgeCrossed(stateWith([jungeHeir('a', 84.4)]), stateWith([jungeHeir('a', 85)])), true, '84.4 rounds to 84, then crosses');
    assert.equal(jungenLedgeCrossed(stateWith([jungeHeir('a', 84.9)]), stateWith([jungeHeir('a', 85)])), false, '84.9 rounds to 85 — already on the ledge');
    assert.equal(jungenLedgeCrossed(stateWith([jungeHeir('a', 0)]), stateWith([jungeHeir('a', 100)])), true);
  }],
  ['ledge crossed: already at 85 does not re-fire, and 80 → 84 is not yet', () => {
    assert.equal(jungenLedgeCrossed(stateWith([jungeHeir('a', 85)]), stateWith([jungeHeir('a', 90)])), false);
    assert.equal(jungenLedgeCrossed(stateWith([jungeHeir('a', 80)]), stateWith([jungeHeir('a', 84)])), false);
    assert.equal(jungenLedgeCrossed(stateWith([jungeHeir('a', 84)]), stateWith([jungeHeir('a', 84)])), false);
  }],
  ['ledge crossed: a darkness drop is never a crossing', () => {
    assert.equal(jungenLedgeCrossed(stateWith([jungeHeir('a', 90)]), stateWith([jungeHeir('a', 50)])), false);
    assert.equal(jungenLedgeCrossed(stateWith([jungeHeir('a', 100)]), stateWith([jungeHeir('a', 0)])), false);
  }],
  ['ledge crossed: only an enrolled Junge who was already enrolled can cross', () => {
    assert.equal(jungenLedgeCrossed(stateWith([jungeHeir('a', 84, false)]), stateWith([jungeHeir('a', 85, false)])), false);
    assert.equal(jungenLedgeCrossed(stateWith([jungeHeir('a', 84, false)]), stateWith([jungeHeir('a', 85, true)])), false);
    assert.equal(jungenLedgeCrossed(stateWith([]), stateWith([jungeHeir('a', 85)])), false);
    assert.equal(jungenLedgeCrossed(stateWith([jungeHeir('a', 84)]), stateWith([jungeHeir('a', 85, false)])), false);
  }],
  ['ledge crossed: one of several heirs crossing is enough; malformed states are safe', () => {
    const before = stateWith([jungeHeir('a', 10), jungeHeir('b', 84), jungeHeir('c', 90)]);
    const after = stateWith([jungeHeir('a', 25), jungeHeir('b', 90), jungeHeir('c', 91)]);
    assert.equal(jungenLedgeCrossed(before, after), true);
    assert.equal(jungenLedgeCrossed({} as CampaignState, {} as CampaignState), false);
    assert.equal(jungenLedgeCrossed({ dynasty: {} } as unknown as CampaignState, after), false);
    assert.equal(jungenLedgeCrossed(before, undefined as unknown as CampaignState), false);
  }],
  ['seizure cues: a fresh kind:seizure operation is reported once with the heir name', () => {
    const before = stateWith([jungeHeir('a', 80)]);
    const after = stateWith([jungeHeir('a', 70, true, [{ id: 'op_seize_1', kind: 'seizure' }])]);
    assert.deepEqual(jungenSeizureCuesIn(before, after), [{ heirId: 'a', heirName: 'Heir a' }]);
  }],
  ['seizure cues: a ledger entry already present before the change is not new', () => {
    const op = { id: 'op_seize_1', kind: 'seizure' };
    const before = stateWith([jungeHeir('a', 70, true, [op])]);
    const after = stateWith([jungeHeir('a', 70, true, [op])]);
    assert.deepEqual(jungenSeizureCuesIn(before, after), []);
  }],
  ['seizure cues: other operation kinds (rite, strike, treat) never trigger the sting', () => {
    const before = stateWith([jungeHeir('a', 70)]);
    const after = stateWith([jungeHeir('a', 70, true, [
      { id: 'op_1', kind: 'rite' },
      { id: 'op_2', kind: 'strike' },
      { id: 'op_3', kind: 'treatment' },
    ])]);
    assert.deepEqual(jungenSeizureCuesIn(before, after), []);
  }],
  ['seizure cues: new seizures across heirs come in heir order, duplicate ids report once', () => {
    const before = stateWith([jungeHeir('a', 70), jungeHeir('b', 70)]);
    const after = stateWith([
      jungeHeir('a', 70, true, [{ id: 's1', kind: 'seizure' }, { id: 's1', kind: 'seizure' }]),
      jungeHeir('b', 70, true, [{ id: 's2', kind: 'seizure' }]),
      jungeHeir('c', 70, true, [{ id: 's1', kind: 'seizure' }]),
    ]);
    assert.deepEqual(jungenSeizureCuesIn(before, after), [
      { heirId: 'a', heirName: 'Heir a' },
      { heirId: 'b', heirName: 'Heir b' },
      { heirId: 'c', heirName: 'Heir c' },
    ]);
  }],
  ['seizure cues: missing ledgers, missing jungen and empty states are safe', () => {
    assert.deepEqual(jungenSeizureCuesIn({} as CampaignState, {} as CampaignState), []);
    assert.deepEqual(jungenSeizureCuesIn(undefined as unknown as CampaignState, undefined as unknown as CampaignState), []);
    const bare = { dynasty: { heirs: [{ id: 'a', name: 'a' }] } } as unknown as CampaignState;
    assert.deepEqual(jungenSeizureCuesIn(bare, bare), []);
    assert.deepEqual(jungenSeizureCuesIn(bare, stateWith([jungeHeir('a', 70, true, [{ id: 's', kind: 'seizure' }])])), [
      { heirId: 'a', heirName: 'Heir a' },
    ]);
  }],
  ['mission cue map: the five events resolve and an unknown event backfires quietly', () => {
    assert.deepEqual({ ...JUNGEN_MISSION_CUES }, {
      open: 'jungen_board_open',
      select: 'jungen_petition_select',
      whisper: 'playWhisper',
      seal: 'jungen_petition_seal',
      backfire: 'jungen_petition_select',
    });
    for (const [event, cue] of Object.entries(JUNGEN_MISSION_CUES)) {
      assert.equal(jungenMissionCueFor(event as keyof typeof JUNGEN_MISSION_CUES), cue, event);
    }
    assert.equal(jungenMissionCueFor('unknown' as never), 'jungen_petition_select');
    for (const cue of ['jungen_board_open', 'jungen_petition_select', 'jungen_petition_seal'] as const) {
      assert.ok(JUNGEN_ONESHOT_CUES.includes(cue), cue + ' has a recipe');
    }
  }],
  ['the audio engine exposes playJungenCue and a headless call is a silent no-op', () => {
    assert.equal(typeof audioEngine.playJungenCue, 'function');
    assert.doesNotThrow(() => audioEngine.playJungenCue('jungen_roll'));
    assert.doesNotThrow(() => audioEngine.playJungenCue('jungen_strike', { slip: true }));
    assert.doesNotThrow(() => audioEngine.playJungenCue('jungen_seizure'));
  }],
  ['audio.ts playJungenCue: muting, context guard, 50 ms throttle and all eight one-shot branches', () => {
    const start = audioSource.indexOf('public playJungenCue(');
    assert.ok(start !== -1, 'the method exists');
    const body = audioSource.slice(start, start + 5200);
    assert.match(body, /public playJungenCue\(cue: JungenCue, opts: \{ slip\?: boolean \} = \{\}\): void/);
    assert.ok(body.includes('if (this.muted) return;'), 'mute guard first');
    assert.ok(body.includes('const ctx = this.getContext();') && body.includes('if (!ctx) return;'), 'no context, no cue');
    assert.ok(body.includes('this.lastJungenCueAt.get(cue)'), 'per-cue throttle map');
    assert.ok(body.includes('since < 0.05'), '50 ms throttle');
    for (const cue of ['jungen_post', 'jungen_ledge', 'jungen_seizure', 'jungen_strike', 'jungen_roll', 'jungen_board_open', 'jungen_petition_select', 'jungen_petition_seal']) {
      assert.ok(body.includes(cue), cue + ' handled by playJungenCue');
    }
    assert.ok(body.includes('if (opts.slip)'), 'the slip branch exists');
    assert.equal((body.match(/duckMusic\(/g) ?? []).length, 3, 'exactly three cues duck the score (ledge, seizure, landed strike)');
    assert.ok(audioSource.includes('private lastJungenCueAt = new Map<string, number>();'));
    assert.ok(audioSource.includes("import type { JungenCue, JungenDarknessDrone } from './jungenAudio';"));
  }],
  ['App.tsx wires the four seams: roll, ledge after roll and strike, strike slip, cycle seizure', () => {
    assert.ok(appSource.includes("import { jungenLedgeCrossed, jungenMissionCueFor, jungenSeizureCuesIn, type JungenMissionEvent } from './game/jungenAudio';"));
    assert.ok(appSource.includes("audioEngine.playJungenCue('jungen_roll');"));
    assert.ok(appSource.includes("audioEngine.playJungenCue('jungen_strike', { slip: res.outcome?.success === false });"));
    assert.equal(
      (appSource.match(/if \(jungenLedgeCrossed\(campaign, res\.state\)\) audioEngine\.playJungenCue\('jungen_ledge'\);/g) ?? []).length,
      2,
      'the ledge cue fires after both the roll and the strike, never on a state that did not cross',
    );
    assert.ok(appSource.includes('if (jungenSeizureCuesIn(campaign, next).length > 0) {'));
    assert.ok(appSource.includes("audioEngine.playJungenCue('jungen_seizure');"));
    assert.ok(appSource.includes('const next = advanceGlobalCycle(campaign);'), 'the seizure cue is beside the cycle, not the strike');
  }],
  ['the strike branch no longer plays the Mädchen wax-seal stamp', () => {
    const idx = appSource.indexOf("audioEngine.playJungenCue('jungen_strike'");
    assert.ok(idx !== -1, 'the strike cue call exists');
    assert.ok(!appSource.slice(idx - 600, idx).includes('audioEngine.playSealStamp()'), 'the seal stamp is gone from the strike branch');
    const afterBlock = appSource.slice(idx, idx + 900);
    assert.ok(afterBlock.includes('const outcome = res.outcome;'), 'the strike branch still plays the citadel stage');
    assert.ok(!afterBlock.includes('audioEngine.playSealStamp()'), 'and nothing re-adds the seal stamp after it');
  }],
];

test('jungenAudio.test.ts — ' + CASES.length + ' cases', async () => {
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
    failures.length + ' of ' + CASES.length + ' case(s) failed in jungenAudio.test.ts:' + String.fromCharCode(10) + lines.join(String.fromCharCode(10)),
    { cause: failures.map(({ error }) => error) }
  );
});
