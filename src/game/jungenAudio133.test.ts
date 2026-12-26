// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 133 — the Concilium murmurs.
 *
 * The last contract-only Jungen sound becomes playable: audioEngine.setJungenMurmur
 * builds one room of men not quite speaking (band-passed room breath at 420 Hz with
 * a drifting LFO, a 58 + 61.7 Hz held breath and a band-passed syllable every 4–9 s),
 * wired to the Umbra post selection in the world view only — never on top of the
 * Polity darkness drone.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mock, test } from 'node:test';
// Imported before audio/jungenAudio on purpose: this breaks the pre-existing
// jungenEngine -> ... -> actaDiurna -> jungenStory import cycle at a safe point.
import { JUNGEN_SHADOW_TIERS } from './jungenStory';
import { audioEngine } from './audio';
import {
  JUNGEN_AUDIO_LIMITS,
  JUNGEN_CUE_RECIPES,
  JUNGEN_MURMUR_BREATH,
  JUNGEN_MURMUR_HELD_BREATH,
  JUNGEN_MURMUR_PEAK_GAIN,
  JUNGEN_MURMUR_SILENCE,
  JUNGEN_MURMUR_SYLLABLES,
  jungenMurmurGapMs,
  jungenMurmurSyllable,
} from './jungenAudio';

const audioSource = readFileSync(new URL('./audio.ts', import.meta.url), 'utf8');
const politySource = readFileSync(new URL('../components/PolityView.tsx', import.meta.url), 'utf8');
const worldViewSource = readFileSync(new URL('../components/ImperiumWorld3DView.tsx', import.meta.url), 'utf8');

// ---------------------------------------------------------------------------
// Minimal fake Web Audio (same shape as jungenAudio132.test.ts): the murmur
// adds a looping buffer source, a syllable buffer source and a timer.
// ---------------------------------------------------------------------------

class FakeParam {
  value = 0;
  calls: Array<{ kind: string; value: number; time: number }> = [];
  setValueAtTime(value: number, time: number): this {
    this.value = value;
    this.calls.push({ kind: 'set', value, time });
    return this;
  }
  linearRampToValueAtTime(value: number, time: number): this {
    this.value = value;
    this.calls.push({ kind: 'linear', value, time });
    return this;
  }
  exponentialRampToValueAtTime(value: number, time: number): this {
    this.value = value;
    this.calls.push({ kind: 'exponential', value, time });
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
  loop = false;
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

type MurmurInternals = {
  ctx: FakeAudioContext | null;
  muted: boolean;
  lastWhisperAt: number;
  lastJungenCueAt: Map<string, number>;
  jungenDroneTarget: { tier: number } | null;
  jungenDroneTier: number | null;
  jungenDroneOscs: FakeOsc[];
  jungenDroneGain: FakeGain | null;
  jungenMurmurWanted: boolean;
  jungenMurmurOscs: FakeOsc[];
  jungenMurmurSources: FakeBufferSource[];
  jungenMurmurBreath: FakeBufferSource | null;
  jungenMurmurGain: FakeGain | null;
  jungenMurmurTimer: ReturnType<typeof setTimeout> | null;
  jungenMurmurSyllables: number;
};
const internals = audioEngine as unknown as MurmurInternals;

function resetEngine(): void {
  if (internals.jungenMurmurTimer !== null) clearTimeout(internals.jungenMurmurTimer);
  internals.jungenMurmurTimer = null;
  internals.jungenMurmurWanted = false;
  internals.jungenMurmurOscs = [];
  internals.jungenMurmurSources = [];
  internals.jungenMurmurBreath = null;
  internals.jungenMurmurGain = null;
  internals.jungenMurmurSyllables = 0;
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

function valueOf(param: FakeParam): number | undefined {
  return param.calls.length > 0 ? param.calls[0].value : undefined;
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the murmur recipe is the Wave 115 brief: breath, held breath and three syllables', () => {
    assert.equal(JUNGEN_MURMUR_BREATH.hz, 420);
    assert.equal(JUNGEN_MURMUR_BREATH.q, 0.9);
    assert.equal(JUNGEN_MURMUR_BREATH.gain, 0.018);
    assert.equal(JUNGEN_MURMUR_BREATH.lfoHzMin, 0.07);
    assert.equal(JUNGEN_MURMUR_BREATH.lfoHzMax, 0.13);
    assert.equal(JUNGEN_MURMUR_BREATH.lfoDepth, 0.3);
    assert.equal(JUNGEN_MURMUR_HELD_BREATH.lowHz, 58);
    assert.equal(JUNGEN_MURMUR_HELD_BREATH.highHz, 61.7);
    assert.ok(Math.abs(JUNGEN_MURMUR_HELD_BREATH.highHz - JUNGEN_MURMUR_HELD_BREATH.lowHz - JUNGEN_MURMUR_HELD_BREATH.beatHz) < 0.001);
    assert.equal(JUNGEN_MURMUR_HELD_BREATH.gain, 0.014);
    assert.equal(JUNGEN_MURMUR_HELD_BREATH.fadeInMs, 1800);
    assert.equal(JUNGEN_MURMUR_HELD_BREATH.fadeOutMs, 1200);
    assert.deepEqual(JUNGEN_MURMUR_SYLLABLES.map((s) => s.hz), [300, 520, 760]);
    for (const syllable of JUNGEN_MURMUR_SYLLABLES) {
      assert.ok(syllable.durationMs >= 180 && syllable.durationMs <= 260, '0.18–0.26 s each');
      assert.ok(syllable.gain >= 0.008 && syllable.gain <= 0.012, 'gain 0.008–0.012');
    }
    assert.deepEqual(JUNGEN_MURMUR_SILENCE, { minMs: 4000, maxMs: 9000 });
    const brightest = JUNGEN_MURMUR_BREATH.gain + JUNGEN_MURMUR_HELD_BREATH.gain + Math.max(...JUNGEN_MURMUR_SYLLABLES.map((s) => s.gain));
    assert.ok(brightest <= JUNGEN_MURMUR_PEAK_GAIN, 'summed peak ' + brightest + ' must stay under 0.045');
    assert.equal(JUNGEN_CUE_RECIPES.jungen_murmur.kind, 'loop');
    assert.ok(JUNGEN_CUE_RECIPES.jungen_murmur.layers <= JUNGEN_AUDIO_LIMITS.maxLoopLayers);
    assert.equal(JUNGEN_AUDIO_LIMITS.continuousGraphs, 2);
    assert.equal(JUNGEN_SHADOW_TIERS.length, 5);
  }],

  ['jungenMurmurSyllable walks the three band-passes and jungenMurmurGapMs stays inside 4–9 s', () => {
    assert.equal(jungenMurmurSyllable(0).hz, 300);
    assert.equal(jungenMurmurSyllable(1).hz, 520);
    assert.equal(jungenMurmurSyllable(2).hz, 760);
    assert.equal(jungenMurmurSyllable(3).hz, 300);
    assert.equal(jungenMurmurSyllable(7).hz, 520);
    assert.equal(jungenMurmurSyllable(-1).hz, 520);
    assert.equal(jungenMurmurSyllable(Number.NaN).hz, 300);
    assert.equal(jungenMurmurGapMs(0), 4000);
    assert.equal(jungenMurmurGapMs(1), 9000);
    assert.equal(jungenMurmurGapMs(0.5), 6500);
    assert.equal(jungenMurmurGapMs(5), 9000);
    assert.equal(jungenMurmurGapMs(Number.NaN), 4000);
  }],

  ['setJungenMurmur never unlocks audio by itself: a context picks the wanted murmur up later', () => {
    resetEngine();
    assert.equal(FakeAudioContext.latest, null);
    audioEngine.setJungenMurmur(true);
    assert.equal(FakeAudioContext.latest, null, 'no context is created for the murmur alone');
    assert.equal(internals.ctx, null);
    assert.equal(internals.jungenMurmurWanted, true);
    assert.equal(internals.jungenMurmurGain, null);
    audioEngine.setJungenMurmur(false);
    assert.equal(internals.jungenMurmurWanted, false);
    audioEngine.setJungenMurmur(true);
    const ctx = audioEngine.getAudioContext() as unknown as FakeAudioContext;
    assert.ok(ctx, 'a context can be made after the murmur was requested');
    assert.ok(internals.jungenMurmurGain, 'the pending murmur was built with the fresh context');
    assert.equal(internals.jungenMurmurOscs.length, 3);
    audioEngine.setJungenMurmur(false);
  }],

  ['the murmur graph: looping 420 Hz breath with a drifting LFO, held breath 58 + 61.7, 1.8 s fade in', () => {
    resetEngine();
    const ctx = audioEngine.getAudioContext() as unknown as FakeAudioContext;
    audioEngine.setJungenMurmur(true);

    const breathSource = internals.jungenMurmurBreath;
    assert.ok(breathSource, 'room breath is a looping buffer source');
    assert.equal(breathSource.loop, true);
    assert.ok(breathSource.buffer && breathSource.buffer.duration >= 1, 'the breath buffer is a loop, not a one-shot');
    assert.equal(breathSource.startedAt, 0);

    const breathFilter = ctx.filters.find((f) => f.type === 'bandpass' && valueOf(f.frequency) === 420);
    assert.ok(breathFilter, 'room breath is band-passed at 420 Hz');
    assert.equal(valueOf(breathFilter.Q), 0.9);

    const live = liveOscs(ctx);
    assert.equal(live.length, 3, 'LFO + 58 + 61.7 sines');
    const freqs = live.map((osc) => valueOf(osc.frequency) as number).sort((a, b) => a - b);
    assert.equal(freqs[1], 58);
    assert.equal(freqs[2], 61.7);
    assert.ok(freqs[0] >= 0.07 && freqs[0] <= 0.13, 'the room breath LFO drifts at 0.07–0.13 Hz');

    const depth = ctx.gains.find((g) => Math.abs((valueOf(g.gain) ?? 0) - 0.018 * 0.3) < 1e-9);
    assert.ok(depth, 'the LFO depth gain is ±30 % of the 0.018 breath gain');
    const breathGain = ctx.gains.find((g) => valueOf(g.gain) === 0.018);
    assert.ok(breathGain, 'the room breath layer has its 0.018 gain');
    assert.ok(depth.connected.includes(breathGain.gain), 'the LFO depth is wired into the breath gain');

    const held = ctx.gains.find((g) => valueOf(g.gain) === 0.014);
    assert.ok(held, 'the held breath layer has its 0.014 gain');

    const master = internals.jungenMurmurGain;
    assert.ok(master, 'one master gain for the whole murmur');
    const ramp = master.gain.calls.find((c) => c.kind === 'linear' && c.value === 1);
    assert.ok(ramp, 'the master fades in to 1');
    assert.equal(ramp.time, 1.8, 'fade in is 1.8 s');
    assert.deepEqual(master.gain.calls[0], { kind: 'set', value: 0.0001, time: 0 });

    // Re-asserting the same wanted state never builds a second graph.
    const gainCount = ctx.gains.length;
    const oscCount = ctx.oscillators.length;
    audioEngine.setJungenMurmur(true);
    assert.equal(ctx.gains.length, gainCount);
    assert.equal(ctx.oscillators.length, oscCount);
    assert.equal(ctx.bufferSources.length, 1);
    audioEngine.setJungenMurmur(false);
  }],

  ['a syllable is a band-passed voice every 4–9 s, one at a time, from 300 → 520 → 760 Hz', () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    const realRandom = Math.random;
    Math.random = () => 0;
    try {
      resetEngine();
      const ctx = audioEngine.getAudioContext() as unknown as FakeAudioContext;
      audioEngine.setJungenMurmur(true);
      assert.ok(internals.jungenMurmurTimer !== null, 'the first syllable is scheduled 4–9 s out');
      assert.equal(ctx.bufferSources.length, 1, 'only the breath source exists at build time');
      mock.timers.tick(3999);
      assert.equal(ctx.bufferSources.length, 1, 'no syllable before the 4 s floor');
      mock.timers.tick(1);
      assert.equal(ctx.bufferSources.length, 2, 'one syllable at 4 s (random = 0)');
      let syllable = ctx.bufferSources[1];
      assert.equal(valueOf(ctx.filters[ctx.filters.length - 1].frequency), 300, 'the first syllable is the 300 Hz band-pass');
      assert.equal(ctx.filters[ctx.filters.length - 1].type, 'bandpass');
      assert.ok(Math.abs((syllable.buffer?.duration ?? 0) - 0.24) < 0.001, '300 Hz syllable lasts 0.24 s');
      const syllableGain = ctx.gains[ctx.gains.length - 1];
      assert.equal(syllableGain.gain.calls[1].value, 0.011);
      assert.equal(internals.jungenMurmurSyllables, 1);

      mock.timers.tick(3999);
      assert.equal(ctx.bufferSources.length, 2, 'never two syllables at once');
      mock.timers.tick(1);
      assert.equal(ctx.bufferSources.length, 3, 'the 520 Hz syllable follows 4 s later');
      assert.equal(valueOf(ctx.filters[ctx.filters.length - 1].frequency), 520);
      assert.ok(Math.abs((ctx.bufferSources[2].buffer?.duration ?? 0) - 0.19) < 0.001);
      mock.timers.tick(4000);
      assert.equal(valueOf(ctx.filters[ctx.filters.length - 1].frequency), 760);
      mock.timers.tick(4000);
      assert.equal(valueOf(ctx.filters[ctx.filters.length - 1].frequency), 300, 'the three syllables rotate');
      audioEngine.setJungenMurmur(false);
      assert.equal(internals.jungenMurmurTimer, null, 'leaving the post leaves no timer behind');
      mock.timers.tick(9000);
      assert.equal(ctx.bufferSources.length, 5, 'and no more syllables are scheduled');
    } finally {
      Math.random = realRandom;
      audioEngine.setJungenMurmur(false);
      mock.timers.reset();
      resetEngine();
    }
  }],

  ['mute silences the murmur, unmute rebuilds it, and a stop fades out over 1.2 s with no timer left', () => {
    resetEngine();
    audioEngine.getAudioContext();
    audioEngine.setJungenMurmur(true);
    assert.ok(internals.jungenMurmurGain);
    const firstMaster = internals.jungenMurmurGain;

    audioEngine.setMuted(true);
    assert.equal(internals.jungenMurmurGain, null, 'mute tears the graph down');
    assert.equal(internals.jungenMurmurTimer, null, 'mute also stops the syllable timer');
    assert.equal(liveOscs(internals.ctx as unknown as FakeAudioContext).length, 0, 'all oscillators are stopped');

    audioEngine.setMuted(false);
    assert.ok(internals.jungenMurmurGain, 'unmute rebuilds the wanted murmur in the same context');
    assert.equal(liveOscs(internals.ctx as unknown as FakeAudioContext).length, 3);

    const masterGain = (internals.jungenMurmurGain as unknown as FakeGain).gain;
    audioEngine.setJungenMurmur(false);
    assert.equal(internals.jungenMurmurGain, null);
    assert.equal(internals.jungenMurmurTimer, null);
    const fadeCall = masterGain.calls[masterGain.calls.length - 1];
    assert.equal(fadeCall.kind, 'linear');
    assert.equal(fadeCall.value, 0.0001);
    assert.equal(fadeCall.time, 1.2, 'fade out is 1.2 s');
    assert.equal(liveOscs(internals.ctx as unknown as FakeAudioContext).length, 0);

    // stopJungenAudio (the whole Jungen channel) stops a wanted murmur too.
    audioEngine.setJungenMurmur(true);
    assert.ok(internals.jungenMurmurGain);
    audioEngine.stopJungenAudio();
    assert.equal(internals.jungenMurmurWanted, false);
    assert.equal(internals.jungenMurmurGain, null);
    assert.equal(internals.jungenMurmurTimer, null);
    assert.ok(firstMaster !== internals.jungenMurmurGain);
  }],

  ['the Umbra post is the murmur surface: the world view starts it on selection and stops it on unmount; the Polity panel never calls it', () => {
    const effect = [
      '  useEffect(() => {',
      "    audioEngine.setJungenMurmur(selectedEntityId === 'entity_jungen_umbra');",
      '    return () => audioEngine.setJungenMurmur(false);',
      '  }, [selectedEntityId]);',
    ].join('\n');
    assert.ok(worldViewSource.includes(effect), 'the post-selection effect is wired verbatim');
    assert.ok(worldViewSource.includes("entity_jungen_umbra"), 'the Umbra post entity exists');
    assert.equal(politySource.includes('setJungenMurmur'), false, 'the Polity panel keeps the darkness drone only: never both beds');
    assert.ok(audioSource.includes('if (!this.jungenMurmurWanted || this.muted || !this.ctx)'));
  }],

  ['the audio engine exposes the murmur hooks the contract asks for (source structure)', () => {
    for (const needle of [
      'public setJungenMurmur(active: boolean): void',
      'private syncJungenMurmur(): void',
      'private buildJungenMurmur(): void',
      'private scheduleJungenMurmurSyllable(delayMs: number): void',
      'private playJungenMurmurSyllable(index: number): void',
      'private stopJungenMurmur(): void',
      'this.syncJungenMurmur();',
      'this.stopJungenMurmur();',
      'if (this.jungenMurmurGain) return;',
      'this.jungenMurmurTimer = setTimeout(() => {',
      'breath.loop = true;',
      'master.gain.linearRampToValueAtTime(1, now + JUNGEN_MURMUR_HELD_BREATH.fadeInMs / 1000);',
      'this.jungenMurmurGain.gain.linearRampToValueAtTime(0.0001, now + fade);',
    ]) {
      assert.ok(audioSource.includes(needle), 'audio.ts should include: ' + needle);
    }
    assert.equal((audioSource.match(/this\.jungenMurmurTimer = setTimeout\(/g) ?? []).length, 1, 'one timer, never two');
    assert.equal((audioSource.match(/this\.syncJungenMurmur\(\);/g) ?? []).length >= 4, true, 'mute, toggle, context and setter all sync');
  }],
];

test('jungenAudio133.test.ts — ' + CASES.length + ' cases', async () => {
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
    failures.length + ' of ' + CASES.length + ' case(s) failed in jungenAudio133.test.ts:' + String.fromCharCode(10) + lines.join(String.fromCharCode(10)),
    { cause: failures.map(({ error }) => error) },
  );
});
