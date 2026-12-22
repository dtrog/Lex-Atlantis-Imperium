import assert from 'node:assert/strict';
import { test } from 'node:test';
import { audioEngine } from './audio';

// ---------------------------------------------------------------------------
// Minimal fake Web Audio for the signature cues (whisper / battle call /
// verdict) and the score-duck broadcast. Only what audio.ts actually touches.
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

class FakeAudioContext {
  static latest: FakeAudioContext | null = null;
  state = 'running';
  currentTime = 0;
  sampleRate = 48000;
  destination = new FakeNode();
  oscillators: FakeOsc[] = [];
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
  resume(): Promise<void> {
    this.state = 'running';
    return Promise.resolve();
  }
  close(): Promise<void> {
    this.state = 'closed';
    return Promise.resolve();
  }
}

const engineState = audioEngine as unknown as { ctx: unknown; lastWhisperAt: number };

function resetAudioEngine(): void {
  audioEngine.setMuted(false);
  engineState.ctx = null;
  engineState.lastWhisperAt = -1;
}

// ---------------------------------------------------------------------------
// duckMusic broadcast
// ---------------------------------------------------------------------------

test('duckMusic broadcasts clamped requests, skips mute, and never breaks on a bad listener', () => {
  resetAudioEngine();
  const seen: Array<[number, number, number]> = [];
  const off = audioEngine.onMusicDuck((level, holdMs, releaseMs) => seen.push([level, holdMs, releaseMs]));
  try {
    audioEngine.duckMusic();
    assert.deepEqual(seen[0], [0.35, 900, 600], 'defaults are a shallow, short duck');

    audioEngine.duckMusic(0.01, 999999, -5);
    assert.deepEqual(seen[1], [0.05, 6000, 40], 'out-of-range values are clamped');

    audioEngine.duckMusic(Number.NaN, Number.POSITIVE_INFINITY, Number.NaN);
    assert.deepEqual(seen[2], [0.35, 900, 600], 'non-finite values fall back to defaults');

    audioEngine.setMuted(true);
    audioEngine.duckMusic(0.2, 100, 100);
    assert.equal(seen.length, 3, 'a muted engine asks for no duck');
    audioEngine.setMuted(false);

    const bad = audioEngine.onMusicDuck(() => {
      throw new Error('broken listener');
    });
    assert.doesNotThrow(() => audioEngine.duckMusic(0.4, 200, 100));
    assert.deepEqual(seen[3], [0.4, 200, 100], 'a throwing listener must not starve the next');
    bad();

    off();
    audioEngine.duckMusic(0.4, 200, 100);
    assert.equal(seen.length, 4, 'unsubscribe stops delivery');
  } finally {
    off();
    audioEngine.setMuted(false);
  }
});

// ---------------------------------------------------------------------------
// playWhisper — the Three Dark Verbs cue
// ---------------------------------------------------------------------------

test('playWhisper schedules two short low filtered tones, ducks once, and is rate-limited', () => {
  resetAudioEngine();
  const scope = globalThis as unknown as { window?: unknown };
  scope.window = { AudioContext: FakeAudioContext };
  FakeAudioContext.latest = null;
  const seen: Array<[number, number, number]> = [];
  const off = audioEngine.onMusicDuck((level, holdMs, releaseMs) => seen.push([level, holdMs, releaseMs]));
  try {
    audioEngine.setMuted(false);
    audioEngine.playWhisper();
    const ctx = FakeAudioContext.latest as FakeAudioContext | null;
    assert.ok(ctx, 'a context is created lazily');
    assert.equal(ctx!.oscillators.length, 2, 'two tones make the whisper');
    assert.equal(ctx!.filters.length, 2, 'each tone is filtered');
    assert.ok(ctx!.filters.every((filter) => filter.type === 'lowpass'), 'both filters are low-pass');
    assert.ok(
      ctx!.filters.every((filter) => (filter.frequency.calls[0]?.value ?? 9999) <= 600),
      'the low-pass cutoffs sit in the low hundreds of Hz',
    );
    assert.equal(ctx!.oscillators.map((osc) => osc.type).sort().join(','), 'sawtooth,triangle');
    for (const osc of ctx!.oscillators) {
      const first = osc.frequency.calls[0]?.value ?? 9999;
      assert.ok(first < 220 && first > 100, `whisper tone starts low (${first} Hz)`);
      assert.ok(osc.stoppedAt > osc.startedAt, 'the tone has a short finite envelope');
      assert.ok(osc.stoppedAt - osc.startedAt <= 0.3, 'the whisper stays brief');
    }
    assert.ok(ctx!.gains.every((gain) => gain.connected.includes(ctx!.destination)), 'both tones reach the output');
    assert.ok(
      seen.some(([level]) => Math.abs(level - 0.55) < 1e-9),
      'the whisper asks the score to dip',
    );

    // Rate limit: a second call in the same instant adds no voices.
    audioEngine.playWhisper();
    assert.equal(ctx!.oscillators.length, 2, 'the 160 ms whisper floor holds');

    // After the floor, the next whisper sounds again.
    ctx!.currentTime = 0.2;
    audioEngine.playWhisper();
    assert.equal(ctx!.oscillators.length, 4, 'a later whisper schedules a fresh pair');

    // Muted: the context is not consulted, no tones, no duck.
    const ducksBefore = seen.length;
    audioEngine.setMuted(true);
    ctx!.currentTime = 1;
    audioEngine.playWhisper();
    assert.equal(ctx!.oscillators.length, 4, 'a muted whisper schedules nothing');
    assert.equal(seen.length, ducksBefore, 'a muted whisper does not duck the score');
  } finally {
    off();
    audioEngine.setMuted(false);
    delete scope.window;
    resetAudioEngine();
  }
});

test('playWhisper and duckMusic never throw without Web Audio', () => {
  resetAudioEngine();
  assert.equal(typeof (globalThis as { window?: unknown }).window, 'undefined');
  assert.doesNotThrow(() => audioEngine.playWhisper());
  assert.doesNotThrow(() => audioEngine.duckMusic());
});

// ---------------------------------------------------------------------------
// Existing signature cues ask for the duck too
// ---------------------------------------------------------------------------

test('battle call and both verdict branches request a score duck', () => {
  resetAudioEngine();
  const seen: Array<[number, number, number]> = [];
  const off = audioEngine.onMusicDuck((level, holdMs, releaseMs) => seen.push([level, holdMs, releaseMs]));
  try {
    audioEngine.playBattleCall();
    assert.deepEqual(seen[0], [0.35, 1000, 700]);
    audioEngine.playVettingVerdict(true);
    assert.deepEqual(seen[1], [0.5, 550, 500]);
    audioEngine.playVettingVerdict(false);
    assert.deepEqual(seen[2], [0.5, 550, 500]);
  } finally {
    off();
    resetAudioEngine();
  }
});
