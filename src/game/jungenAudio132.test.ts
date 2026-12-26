// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 132 — the darkness you can hear.
 *
 * The Wave 125 audio contract becomes playable: jungenAmbientDarkness picks the
 * darkest enrolled son, audioEngine.setJungenDarknessDrone holds one continuous
 * graph (250 ms ramp, mute-safe, same tier = no rebuild) and the mission board
 * select / whisper / seal / backfire cues route through App's cue player.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
// Imported before audio/jungenAudio on purpose: this breaks the pre-existing
// jungenEngine -> ... -> actaDiurna -> jungenStory import cycle at a safe point.
import { JUNGEN_SHADOW_TIERS } from './jungenStory';
import { audioEngine } from './audio';
import {
  JUNGEN_DRONE_TIERS,
  darknessDroneFor,
  jungenAmbientDarkness,
  jungenMissionCueFor,
} from './jungenAudio';
import type { CampaignState } from './types';

const audioSource = readFileSync(new URL('./audio.ts', import.meta.url), 'utf8');
const appSource = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
const politySource = readFileSync(new URL('../components/PolityView.tsx', import.meta.url), 'utf8');
const panelSource = readFileSync(new URL('../components/JungenMissionBoardPanel.tsx', import.meta.url), 'utf8');
const opsSource = readFileSync(new URL('../components/JungenOperationsPanel.tsx', import.meta.url), 'utf8');

// ---------------------------------------------------------------------------
// Minimal fake Web Audio (same shape as audioEngine.test.ts): the drone only
// needs oscillator / gain / biquad filter and the ramp bookkeeping.
// ---------------------------------------------------------------------------

class FakeParam {
  value = 0;
  calls: Array<{ kind: string; value: number }> = [];
  setValueAtTime(value: number, _time: number): this {
    this.value = value;
    this.calls.push({ kind: 'set', value });
    return this;
  }
  linearRampToValueAtTime(value: number, _time: number): this {
    this.value = value;
    this.calls.push({ kind: 'linear', value });
    return this;
  }
  exponentialRampToValueAtTime(value: number, _time: number): this {
    this.value = value;
    this.calls.push({ kind: 'exponential', value });
    return this;
  }
}

class FakeNode {
  connected: unknown[] = [];
  connect(target: unknown): unknown {
    this.connected.push(target);
    return target;
  }
  disconnect(): void {
    this.connected = [];
  }
}

class FakeGain extends FakeNode {
  gain = new FakeParam();
}
class FakeFilter extends FakeNode {
  type = 'lowpass';
  frequency = new FakeParam();
  Q = new FakeParam();
}
class FakeOsc extends FakeNode {
  type = 'sine';
  frequency = new FakeParam();
  detune = new FakeParam();
  startedAt = -1;
  stoppedAt = -1;
  start(time = 0): void {
    this.startedAt = time;
  }
  stop(time = 0): void {
    this.stoppedAt = time;
  }
}

class FakeBuffer {
  channels: Float32Array[];
  sampleRate: number;
  duration: number;
  constructor(channels: number, length: number, sampleRate: number) {
    this.channels = Array.from({ length: channels }, () => new Float32Array(length));
    this.sampleRate = sampleRate;
    this.duration = length / sampleRate;
  }
  getChannelData(channel: number): Float32Array {
    return this.channels[channel];
  }
}

class FakeBufferSource extends FakeNode {
  buffer: FakeBuffer | null = null;
  startedAt = -1;
  stoppedAt = -1;
  start(time = 0): void {
    this.startedAt = time;
  }
  stop(time = 0): void {
    this.stoppedAt = time;
  }
}

class FakeAudioContext {
  static latest: FakeAudioContext | null = null;
  state = 'running';
  currentTime = 0;
  sampleRate = 48000;
  destination = new FakeNode();
  oscillators: FakeOsc[] = [];
  bufferSources: FakeBufferSource[] = [];
  filters: FakeFilter[] = [];
  gains: FakeGain[] = [];
  constructor() {
    FakeAudioContext.latest = this;
  }
  createOscillator(): FakeOsc {
    const osc = new FakeOsc();
    this.oscillators.push(osc);
    return osc;
  }
  createGain(): FakeGain {
    const gain = new FakeGain();
    this.gains.push(gain);
    return gain;
  }
  createBiquadFilter(): FakeFilter {
    const filter = new FakeFilter();
    this.filters.push(filter);
    return filter;
  }
  createBuffer(channels: number, length: number, sampleRate: number): FakeBuffer {
    return new FakeBuffer(channels, length, sampleRate);
  }
  createBufferSource(): FakeBufferSource {
    const source = new FakeBufferSource();
    this.bufferSources.push(source);
    return source;
  }
  resume(): Promise<void> {
    this.state = 'running';
    return Promise.resolve();
  }
  close(): Promise<void> {
    this.state = 'closed';
    return Promise.resolve();
  }
}

type DroneInternals = {
  ctx: FakeAudioContext | null;
  muted: boolean;
  lastWhisperAt: number;
  lastJungenCueAt: Map<string, number>;
  jungenDroneTarget: { tier: number } | null;
  jungenDroneTier: number | null;
  jungenDroneOscs: FakeOsc[];
  jungenDroneGain: FakeGain | null;
};
const internals = audioEngine as unknown as DroneInternals;

function resetEngine(): void {
  internals.ctx = null;
  internals.jungenDroneTarget = null;
  internals.jungenDroneTier = null;
  internals.jungenDroneOscs = [];
  internals.jungenDroneGain = null;
  internals.lastWhisperAt = -1;
  if (audioEngine.isMuted()) audioEngine.setMuted(false);
  internals.lastJungenCueAt.clear();
  FakeAudioContext.latest = null;
  (globalThis as unknown as { window?: unknown }).window = { AudioContext: FakeAudioContext };
}

function liveOscs(ctx: FakeAudioContext): FakeOsc[] {
  return ctx.oscillators.filter((osc) => osc.stoppedAt === -1);
}

function freqsOf(oscs: FakeOsc[]): number[] {
  return oscs.map((osc) => osc.frequency.calls[0]?.value ?? Number.NaN).sort((a, b) => a - b);
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['jungenAmbientDarkness reads the darkest enrolled son, or null when nobody is enrolled', () => {
    const state = (heirs: unknown[]) => ({ dynasty: { heirs } }) as unknown as CampaignState;
    assert.equal(jungenAmbientDarkness(null), null);
    assert.equal(jungenAmbientDarkness(undefined), null);
    assert.equal(jungenAmbientDarkness(state([])), null);
    assert.equal(jungenAmbientDarkness(state([{ id: 'a', jungen: { enrolled: false, darkness: 90 } }])), null);
    assert.equal(
      jungenAmbientDarkness(state([
        { id: 'a', jungen: { enrolled: true, darkness: 30 } },
        { id: 'b', jungen: { enrolled: true, darkness: 70 } },
        { id: 'c', jungen: { enrolled: false, darkness: 99 } },
      ])),
      70,
    );
    assert.equal(jungenAmbientDarkness(state([{ id: 'a', jungen: { enrolled: true, darkness: 0 } }])), 0);
    const ambient = jungenAmbientDarkness(state([
      { id: 'a', jungen: { enrolled: true, darkness: 30 } },
      { id: 'b', jungen: { enrolled: true, darkness: 80 } },
    ]));
    assert.equal(ambient, 80);
    assert.equal(darknessDroneFor(ambient!).tier, 3, 'ambient 80 is the Umbrae drone');
  }],

  ['the drone table still tracks the five doctrine meter thresholds', () => {
    for (let i = 0; i < JUNGEN_SHADOW_TIERS.length; i++) {
      assert.equal(darknessDroneFor(JUNGEN_SHADOW_TIERS[i].min).tier, i, JUNGEN_SHADOW_TIERS[i].label);
    }
    assert.equal(JUNGEN_DRONE_TIERS.length, JUNGEN_SHADOW_TIERS.length);
  }],

  ['a drone target waits for a context: setJungenDarknessDrone never unlocks audio by itself', () => {
    resetEngine();
    assert.equal(FakeAudioContext.latest, null);
    audioEngine.setJungenDarknessDrone(darknessDroneFor(50));
    assert.equal(FakeAudioContext.latest, null, 'no context is created for the drone alone');
    assert.equal(internals.ctx, null);
    assert.equal(internals.jungenDroneTier, null);
    assert.equal(internals.jungenDroneTarget?.tier, 2);
    const ctx = audioEngine.getAudioContext() as unknown as FakeAudioContext;
    assert.ok(ctx, 'a context can be made after the target is known');
    assert.equal(FakeAudioContext.latest, ctx);
    assert.equal(internals.jungenDroneTier, 2, 'the pending tier is built when a context is finally made');
    assert.equal(liveOscs(ctx).length, 3);
  }],

  ['the Dark tier builds root + companion + tremolo through a lowpass at the tier gain', () => {
    resetEngine();
    audioEngine.getAudioContext();
    const ctx = FakeAudioContext.latest as FakeAudioContext;
    audioEngine.setJungenDarknessDrone(darknessDroneFor(50));
    assert.equal(ctx.oscillators.length, 3, 'two tones and one LFO');
    assert.deepEqual(freqsOf(liveOscs(ctx)), [0.7, 98, 146.83]);
    assert.ok(liveOscs(ctx).every((osc) => osc.type === 'sine'));
    const filter = ctx.filters[0];
    assert.equal(filter.type, 'lowpass');
    assert.equal(filter.frequency.calls[0]?.value, 900);
    assert.equal(filter.Q.calls[0]?.value, 0.7);
    const bus = ctx.gains.find((g) => g.connected.includes(ctx.destination));
    assert.ok(bus, 'the bus gain reaches the destination');
    assert.ok(filter.connected.includes(bus!), 'the filter feeds the bus');
    const tones = liveOscs(ctx).filter((osc) => osc.frequency.calls[0]?.value !== 0.7);
    assert.equal(tones.length, 2);
    for (const osc of tones) assert.ok(osc.connected.includes(filter), 'tone -> filter');
    assert.deepEqual(bus!.gain.calls[0], { kind: 'set', value: 0.0001 });
    assert.ok(bus!.gain.calls.some((call) => call.kind === 'linear' && call.value === 0.022));
    const lfo = ctx.oscillators.find((osc) => osc.frequency.calls[0]?.value === 0.7)!;
    const depth = ctx.gains.find((g) => g !== bus)!;
    assert.ok(lfo.connected.includes(depth), 'the LFO reaches its depth gain');
    assert.ok(depth.connected.includes(bus!.gain), 'the depth gain moves the bus gain');
    assert.ok(Math.abs(depth.gain.calls[0].value - 0.022 * 0.3) < 1e-12, 'tremolo depth is 30% of the tier gain');
    assert.ok(audioSource.includes('const rampEnd = now + 0.25;'), 'the 250 ms ramp is the JUNGEN_AUDIO_LIMITS.rampMs');
  }],

  ['a tier change rebuilds, the same tier does not, and null stops every voice', () => {
    resetEngine();
    audioEngine.getAudioContext();
    const ctx = FakeAudioContext.latest as FakeAudioContext;
    audioEngine.setJungenDarknessDrone(darknessDroneFor(50));
    const after2 = ctx.oscillators.length;
    assert.equal(after2, 3);
    audioEngine.setJungenDarknessDrone(darknessDroneFor(75));
    assert.equal(ctx.oscillators.length, after2 + 3, 'a tier change builds a fresh graph');
    assert.equal(liveOscs(ctx).length, 3);
    assert.deepEqual(freqsOf(liveOscs(ctx)), [1, 92.5, 138.59]);
    assert.ok(ctx.oscillators.slice(0, after2).every((osc) => osc.stoppedAt !== -1), 'the old tier is stopped');
    audioEngine.setJungenDarknessDrone(darknessDroneFor(84));
    assert.equal(ctx.oscillators.length, after2 + 3, 'same tier = no rebuild');
    audioEngine.setJungenDarknessDrone(null);
    assert.equal(liveOscs(ctx).length, 0, 'null closes the panel and stops every voice');
    assert.equal(internals.jungenDroneTier, null);
    audioEngine.setJungenDarknessDrone(darknessDroneFor(75));
    assert.equal(liveOscs(ctx).length, 3, 're-opening the panel builds the drone again');
  }],

  ['Shadowless is audible and Seized adds the 41.2 Hz sub under the minor second', () => {
    resetEngine();
    audioEngine.getAudioContext();
    const ctx = FakeAudioContext.latest as FakeAudioContext;
    audioEngine.setJungenDarknessDrone(darknessDroneFor(0));
    assert.equal(liveOscs(ctx).length, 2, 'tier 0 is a root tone and its tremolo, not silence');
    assert.deepEqual(freqsOf(liveOscs(ctx)), [0.35, 110]);
    audioEngine.setJungenDarknessDrone(darknessDroneFor(100));
    assert.equal(liveOscs(ctx).length, 4, 'Seized adds the sub layer beneath the minor second');
    assert.deepEqual(freqsOf(liveOscs(ctx)), [1.4, 41.2, 82.41, 87.31]);
    assert.equal(JUNGEN_DRONE_TIERS[4].subHz, 41.2);
  }],

  ['mute stops the drone, a target set while muted stays silent, unmute builds it in the same context', () => {
    resetEngine();
    audioEngine.getAudioContext();
    const ctx = FakeAudioContext.latest as FakeAudioContext;
    audioEngine.setJungenDarknessDrone(darknessDroneFor(50));
    assert.equal(liveOscs(ctx).length, 3);
    audioEngine.setMuted(true);
    assert.equal(liveOscs(ctx).length, 0, 'muting stops the drone');
    assert.equal(internals.jungenDroneTier, null);
    assert.equal(ctx.state, 'running', 'muting keeps the context itself');
    audioEngine.setJungenDarknessDrone(darknessDroneFor(80));
    assert.equal(liveOscs(ctx).length, 0, 'a target set while muted stays silent');
    audioEngine.setMuted(false);
    assert.equal(liveOscs(ctx).length, 3, 'unmuting builds the pending tier');
    assert.deepEqual(freqsOf(liveOscs(ctx)), [1, 92.5, 138.59]);
    assert.equal(FakeAudioContext.latest, ctx, 'no second context');
    audioEngine.setMuted(false);
    assert.equal(liveOscs(ctx).length, 3, 'setting the same mute value changes nothing');
  }],

  ['App maps every board event through jungenMissionCueFor and the handlers call its cue player', () => {
    assert.equal(jungenMissionCueFor('open'), 'jungen_board_open');
    assert.equal(jungenMissionCueFor('select'), 'jungen_petition_select');
    assert.equal(jungenMissionCueFor('whisper'), 'playWhisper');
    assert.equal(jungenMissionCueFor('seal'), 'jungen_petition_seal');
    assert.equal(jungenMissionCueFor('backfire'), 'jungen_petition_select');
    assert.ok(appSource.includes('function playJungenMissionCue(event: JungenMissionEvent): void {'));
    assert.ok(appSource.includes("if (cue === 'playWhisper') audioEngine.playWhisper();"));
    assert.ok(appSource.includes('else audioEngine.playJungenCue(cue);'));
    assert.ok(appSource.includes("playJungenMissionCue('open');"));
    assert.ok(appSource.includes("playJungenMissionCue('whisper');"));
    assert.ok(appSource.includes("playJungenMissionCue((res.outcomes ?? []).some((outcome) => outcome.success) ? 'seal' : 'backfire');"));
    assert.ok(appSource.includes('onMissionCue={playJungenMissionCue}'));
  }],

  ['the board raises select from both pickers and the cue prop is threaded through every layer', () => {
    assert.equal((panelSource.match(/onMissionCue\?\.\('select'\)/g) ?? []).length, 2, 'method select + escalate toggle');
    assert.ok(panelSource.includes('setEscalate(ev.target.checked);'));
    assert.ok(panelSource.includes('onMissionCue?: (event: JungenMissionEvent) => void;'));
    assert.ok(panelSource.includes('onMissionCue={onMissionCue}'));
    assert.ok(opsSource.includes('onMissionCue={onMissionCue}'));
    assert.ok(opsSource.includes('onMissionCue?: (event: JungenMissionEvent) => void;'));
    assert.ok(politySource.includes('onMissionCue={onMissionCue}'));
    assert.ok(politySource.includes('onMissionCue?: (event: JungenMissionEvent) => void;'));
  }],

  ['PolityView sounds the drone only on the lineage/family tab and stops it on leaving or unmount', () => {
    assert.ok(politySource.includes("const onJungenPanel = subTab === 'lineage' && domusTab === 'family';"));
    assert.ok(politySource.includes('const darkness = onJungenPanel ? jungenAmbientDarkness(campaign) : null;'));
    assert.ok(politySource.includes('audioEngine.setJungenDarknessDrone(darkness === null ? null : darknessDroneFor(darkness));'));
    assert.ok(politySource.includes('useEffect(() => () => audioEngine.setJungenDarknessDrone(null), []);'));
    assert.ok(politySource.includes('}, [subTab, domusTab, campaign]);'));
    assert.ok(audioSource.includes('if (this.ctx) {\n      this.syncJungenDarknessDrone();\n      this.syncJungenMurmur();\n    }'), 'a later context picks up the pending target (the Wave 133 murmur sync shares the block)');
    assert.ok(audioSource.includes('this.jungenDroneTier === this.jungenDroneTarget.tier'), 'same tier = no rebuild');
  }],
];

test('jungenAudio132.test.ts — ' + CASES.length + ' cases', async () => {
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
    failures.length + ' of ' + CASES.length + ' case(s) failed in jungenAudio132.test.ts:' + String.fromCharCode(10) + lines.join(String.fromCharCode(10)),
    { cause: failures.map(({ error }) => error) },
  );
});
