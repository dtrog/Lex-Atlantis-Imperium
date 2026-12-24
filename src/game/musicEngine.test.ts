// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  AmbientMusicDirector,
  MUSIC_MOODS,
  MOOD_CHORD_PROGRESSIONS,
  buildPattern,
  getMoodConfig,
  musicEngine,
  noteToFreq,
  type MusicMood,
} from './musicEngine';
import { audioEngine } from './audio';

const MOODS: MusicMood[] = ['title', 'polity', 'wartable', 'combat', 'council', 'codex', 'world3d', 'armory', 'skills'];

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['every music mood has a coherent configuration', () => {
  for (const mood of MOODS) {
    const cfg = getMoodConfig(mood);
    assert.ok(cfg.scale.length >= 7, `${mood} has a full scale`);
    assert.ok(cfg.tempoBpm > 0 && cfg.tempoBpm < 200, `${mood} has a sane tempo`);
    assert.equal(cfg.percussionPattern.length, 8, `${mood} has an 8-step percussion pattern`);
    for (const layer of ['pad', 'choir', 'harp', 'drums', 'bell'] as const) {
      assert.ok(cfg.layers[layer] >= 0 && cfg.layers[layer] <= 1, `${mood}.${layer} is in 0..1`);
    }
  }
  assert.equal(Object.keys(MUSIC_MOODS).length, MOODS.length);
}],
  ['moods differ meaningfully (not too similar)', () => {
  const tempos = new Set(MOODS.map((m) => getMoodConfig(m).tempoBpm));
  const roots = new Set(MOODS.map((m) => getMoodConfig(m).rootMidi));
  assert.ok(tempos.size >= 4, 'tempos vary across moods');
  assert.ok(roots.size >= 3, 'tonal centers vary across moods');
}],
  ['noteToFreq maps concert pitch and octaves correctly', () => {
  assert.ok(Math.abs(noteToFreq(69) - 440) < 0.001, 'A4 = 440Hz');
  assert.ok(Math.abs(noteToFreq(81) - 880) < 0.001, 'A5 = 880Hz');
  assert.ok(Math.abs(noteToFreq(57) - 220) < 0.001, 'A3 = 220Hz');
}],
  ['buildPattern is deterministic and stays within the scale', () => {
  const a = buildPattern(42, 7, 16);
  const b = buildPattern(42, 7, 16);
  assert.deepEqual(a, b, 'same seed yields the same contour');
  assert.equal(a.length, 16);
  assert.ok(a.every((n) => n >= 0 && n < 7), 'all indices are valid scale degrees');
  const c = buildPattern(43, 7, 16);
  assert.notDeepEqual(a, c, 'a different seed yields a different contour');
}],
  ['world3d and combat cycle four-bar Phrygian harmonies (the ♭2 is a chord tone)', () => {
  for (const mood of ['world3d', 'combat'] as const) {
    const progression = MOOD_CHORD_PROGRESSIONS[mood];
    assert.ok(progression && progression.length === 4, `${mood} has a four-bar loop`);
    assert.ok(progression.some((chord) => chord.includes(1)), `${mood} includes the Phrygian ♭2`);
    assert.ok(progression.every((chord) => chord.length >= 3), `${mood} chords are triads or richer`);
  }
  assert.equal(MOOD_CHORD_PROGRESSIONS.world3d?.[0][0], 0);
  assert.equal(MOOD_CHORD_PROGRESSIONS.combat?.[0][0], 0);
}],
  ['score ducking lowers the master, keeps the deepest level, and self-restores', async () => {
  const scope = globalThis as unknown as { window?: unknown };
  scope.window = { AudioContext: DuckContext };
  DuckContext.latest = null;
  const director = new AmbientMusicDirector();
  try {
    director.start();
    const ctx = DuckContext.latest as DuckContext | null;
    assert.ok(ctx, 'the director created the shared AudioContext');
    const master = duckMaster(ctx!);
    assert.ok(master, 'the master gain feeds the destination');
    assert.equal(master!.gain.value, 0.55, 'the score starts at the 0.55 master');

    director.duck(0.3, 60, 40);
    assert.ok(
      master!.gain.targets.some((target) => Math.abs(target.value - 0.55 * 0.3) < 1e-9),
      'a duck targets 30% of the 0.55 master',
    );

    // A weaker, shorter request while ducked must not raise the level or cut
    // the hold short.
    director.duck(0.8, 20, 20);
    assert.ok(
      !master!.gain.targets.some((target) => Math.abs(target.value - 0.55 * 0.8) < 1e-9),
      'a weaker duck does not raise the level',
    );

    await new Promise((resolve) => setTimeout(resolve, 160));
    assert.ok(
      master!.gain.targets.some((target) => Math.abs(target.value - 0.55) < 1e-9),
      'the master restores itself after the hold',
    );

    // A muted score ignores duck requests outright.
    director.setMuted(true);
    const before = master!.gain.targets.length;
    director.duck(0.2, 40, 40);
    assert.equal(master!.gain.targets.length, before, 'a muted score is not ducked');
  } finally {
    director.setMuted(false);
    director.stop();
    delete scope.window;
  }
}],
  ['releaseDuck lifts an active duck early and cancels the pending restore', async () => {
  const scope = globalThis as unknown as { window?: unknown };
  scope.window = { AudioContext: DuckContext };
  DuckContext.latest = null;
  const director = new AmbientMusicDirector();
  try {
    director.start();
    const ctx = DuckContext.latest as DuckContext | null;
    assert.ok(ctx, 'the director created the shared AudioContext');
    const master = duckMaster(ctx!);
    assert.ok(master, 'the master gain feeds the destination');

    director.duck(0.25, 6000, 400);
    assert.ok(
      master!.gain.targets.some((target) => Math.abs(target.value - 0.55 * 0.25) < 1e-9),
      'the long duck lowers the master',
    );

    director.releaseDuck();
    assert.ok(
      master!.gain.targets.some((target) => Math.abs(target.value - 0.55) < 1e-9),
      'releaseDuck targets the full 0.55 master immediately',
    );
    const afterRelease = master!.gain.targets.length;
    await new Promise((resolve) => setTimeout(resolve, 40));
    assert.equal(
      master!.gain.targets.length,
      afterRelease,
      'releaseDuck cleared the pending self-restore timer (no later gain target)',
    );

    // Releasing when no duck is active is harmless and leaves the mix full.
    director.releaseDuck();
    assert.ok(
      master!.gain.targets.some((target) => Math.abs(target.value - 0.55) < 1e-9),
      'a second releaseDuck is an idempotent full restore',
    );
  } finally {
    director.setMuted(false);
    director.stop();
    delete scope.window;
  }
}],
  ['audioEngine.duckMusic reaches the singleton score and it recovers', async () => {
  const scope = globalThis as unknown as { window?: unknown };
  scope.window = { AudioContext: DuckContext };
  DuckContext.latest = null;
  audioEngine.setMuted(false);
  try {
    musicEngine.start();
    const ctx = DuckContext.latest as DuckContext | null;
    assert.ok(ctx, 'musicEngine.start() created the AudioContext');
    const master = duckMaster(ctx!);
    assert.ok(master, 'the master gain feeds the destination');

    audioEngine.duckMusic(0.4, 50, 40);
    assert.ok(
      master!.gain.targets.some((target) => Math.abs(target.value - 0.55 * 0.4) < 1e-9),
      'audioEngine.duckMusic reaches the registered score listener',
    );
    await new Promise((resolve) => setTimeout(resolve, 130));
    assert.ok(
      master!.gain.targets.some((target) => Math.abs(target.value - 0.55) < 1e-9),
      'the singleton score self-restores after the hold',
    );
  } finally {
    musicEngine.stop();
    audioEngine.setMuted(false);
    delete scope.window;
  }
}],
];





// ---------------------------------------------------------------------------
// Score ducking: a tiny fake Web Audio graph covering what start()/duck() use
// ---------------------------------------------------------------------------

class DuckParam {
  value = 0;
  targets: Array<{ value: number; timeConstant: number }> = [];
  setValueAtTime(value: number): this {
    this.value = value;
    return this;
  }
  linearRampToValueAtTime(value: number): this {
    this.value = value;
    return this;
  }
  exponentialRampToValueAtTime(value: number): this {
    this.value = value;
    return this;
  }
  setTargetAtTime(value: number, _start: number, timeConstant: number): this {
    this.value = value;
    this.targets.push({ value, timeConstant });
    return this;
  }
  cancelScheduledValues(): this {
    return this;
  }
}

class DuckNode {
  connected: unknown[] = [];
  connect(target: unknown): unknown {
    this.connected.push(target);
    return target;
  }
  disconnect(): void {
    this.connected = [];
  }
  start(): void {}
  stop(): void {}
  onended: (() => void) | null = null;
}

class DuckGain extends DuckNode {
  gain = new DuckParam();
}
class DuckOsc extends DuckNode {
  type = 'sine';
  frequency = new DuckParam();
  detune = new DuckParam();
}
class DuckFilter extends DuckNode {
  type = 'lowpass';
  frequency = new DuckParam();
  Q = new DuckParam();
}
class DuckDelay extends DuckNode {
  delayTime = new DuckParam();
}
class DuckBufferSource extends DuckNode {
  buffer: unknown = null;
  loop = false;
}

class DuckContext {
  static latest: DuckContext | null = null;
  state = 'running';
  currentTime = 0;
  sampleRate = 48000;
  destination = new DuckNode();
  gains: DuckGain[] = [];
  constructor() {
    DuckContext.latest = this;
  }
  createGain(): DuckGain {
    const gain = new DuckGain();
    this.gains.push(gain);
    return gain;
  }
  createOscillator(): DuckOsc {
    return new DuckOsc();
  }
  createDelay(): DuckDelay {
    return new DuckDelay();
  }
  createBufferSource(): DuckBufferSource {
    return new DuckBufferSource();
  }
  createBiquadFilter(): DuckFilter {
    return new DuckFilter();
  }
  createBuffer(_channels: number, length: number) {
    const data = new Float32Array(length);
    return { length, duration: length / 48000, getChannelData: () => data };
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

function duckMaster(ctx: DuckContext): DuckGain | undefined {
  return ctx.gains.find((gain) => gain.connected.includes(ctx.destination));
}




test('musicEngine.test.ts — 8 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'musicEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
