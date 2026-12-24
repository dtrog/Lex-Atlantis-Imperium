// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 2 — actor voice palette (hero, imperator, lion, hound) + sample pack loader.
 * Pure mapping tests need no Web Audio; loader tests use a tiny fake AudioContext.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

import {
  ARENA_ACTOR_VOICE_CUES,
  ARENA_SFX_CUES,
  ARENA_SFX_RECIPES,
  arenaActorVoiceFor,
  arenaActorVoiceForUnit,
  arenaAudio,
  cueForArenaVisualEvent,
  type ArenaActorVoice,
  type ArenaSfxCue,
} from './arenaAudio';
import {
  ARENA_ACTOR_AUDIO_MARKER,
  ARENA_ACTOR_AUDIO_STATE_MARKER,
  ARENA_ACTOR_SAMPLE_DEFS,
  arenaActorAudio,
  attachArenaActorAudio,
  detachArenaActorAudio,
  disposeArenaActorAudio,
  getArenaActorAudioStatus,
  hasArenaActorSample,
  tryPlayArenaActorSample,
} from './arenaActorAudio';
import { audioEngine } from './audio';

// ---------------------------------------------------------------------------
// Fake DOM / Web Audio for the sample loader
// ---------------------------------------------------------------------------

class FakeContainer {
  attrs = new Map<string, string>();
  mark = 'A';
  setAttribute(name: string, value: string): void {
    this.attrs.set(name, String(value));
  }
  removeAttribute(name: string): void {
    this.attrs.delete(name);
  }
  get loaded(): string | undefined {
    return this.attrs.get(ARENA_ACTOR_AUDIO_MARKER);
  }
}

interface FakeSource {
  buffer: unknown;
  onended: (() => void) | null;
  connected: unknown[];
  startedAt: number[];
  stopped: number;
  disconnected: number;
}

class FakeAudioContext {
  state = 'running';
  currentTime = 10;
  sampleRate = 44100;
  destination = { name: 'destination' };
  sources: FakeSource[] = [];
  gains: Array<{ gain: { value: number }; connected: unknown[] }> = [];
  decoded = 0;
  createGain() {
    const gain = { gain: { value: 1 }, connected: [] as unknown[], connect: (target: unknown) => gain.connected.push(target), disconnect: () => undefined };
    this.gains.push(gain);
    return gain;
  }
  createBufferSource(): FakeSource {
    const source: FakeSource = {
      buffer: null,
      onended: null,
      connected: [],
      startedAt: [],
      stopped: 0,
      disconnected: 0,
    };
    const raw = {
      get buffer() { return source.buffer; },
      set buffer(v) { source.buffer = v; },
      get onended() { return source.onended; },
      set onended(v) { source.onended = v; },
      connect: (target: unknown) => { source.connected.push(target); },
      disconnect: () => { source.disconnected += 1; },
      start: (when?: number) => { source.startedAt.push(typeof when === 'number' ? when : 0); },
      stop: () => { source.stopped += 1; },
    };
    this.sources.push(source);
    return raw as unknown as FakeSource;
  }
  decodeAudioData(_data: ArrayBuffer): Promise<{ duration: number; length: number }> {
    this.decoded += 1;
    return Promise.resolve({ duration: 0.3, length: 4410 });
  }
  resume(): Promise<void> {
    return Promise.resolve();
  }
}

type FetchMode = 'ok' | 'missing-lion-roar' | 'all-fail' | 'decode-fail-hero-hit';

function installAudio(mode: FetchMode = 'ok'): { ctx: FakeAudioContext; fetched: string[]; restore: () => void } {
  const ctx = new FakeAudioContext();
  const fetched: string[] = [];
  const originalWindow = (globalThis as { window?: unknown }).window;
  const originalFetch = (globalThis as { fetch?: unknown }).fetch;
  (globalThis as unknown as { window?: unknown }).window = { AudioContext: function FakeCtor() { return ctx; } };
  (audioEngine as unknown as { ctx: unknown }).ctx = null;
  audioEngine.setMuted(false);
  (globalThis as unknown as { fetch?: unknown }).fetch = async (url: string) => {
    fetched.push(String(url));
    if (mode === 'all-fail') return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) };
    if (mode === 'missing-lion-roar' && String(url).endsWith('lion-roar.m4a')) {
      return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) };
    }
    return { ok: true, status: 200, arrayBuffer: async () => {
      if (mode === 'decode-fail-hero-hit' && String(url).endsWith('hero-hit.m4a')) throw new Error('bad decode');
      return new ArrayBuffer(32);
    } };
  };
  const restore = () => {
    disposeArenaActorAudio();
    (globalThis as unknown as { window?: unknown }).window = originalWindow;
    (globalThis as unknown as { fetch?: unknown }).fetch = originalFetch;
    (audioEngine as unknown as { ctx: unknown }).ctx = null;
    audioEngine.setMuted(false);
  };
  return { ctx, fetched, restore };
}

async function flush(times = 8): Promise<void> {
  for (let i = 0; i < times; i += 1) await new Promise<void>((resolve) => setTimeout(resolve, 0));
}

// ---------------------------------------------------------------------------
// Pure palette + mapping
// ---------------------------------------------------------------------------

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['actor palette: every voiced cue is catalogued, recipe-complete and rendered to disk', () => {
  const expected: Record<ArenaActorVoice, [string, string, string, string]> = {
    hero: ['hero_attack', 'hero_hit', 'hero_block', 'hero_last_breath'],
    imperator: ['imperator_attack', 'imperator_hit', 'imperator_block', 'imperator_last_breath'],
    lion: ['lion_attack', 'lion_hit', 'lion_block', 'lion_last_breath'],
    hound: ['hound_attack', 'hound_hit', 'hound_block', 'hound_last_breath'],
  };
  for (const actor of Object.keys(expected) as ArenaActorVoice[]) {
    const voice = ARENA_ACTOR_VOICE_CUES[actor];
    assert.deepEqual([voice.attack, voice.hit, voice.block, voice.lastBreath], expected[actor]);
  }
  const ids = new Set(ARENA_SFX_CUES.map((definition) => definition.id));
  const actorCues = Object.values(ARENA_ACTOR_VOICE_CUES).flatMap((voice) => Object.values(voice));
  const extras: ArenaSfxCue[] = ['lion_roar', 'hound_snarl', 'hound_bite', 'hero_motif', 'imperator_motif'];
  const allVoiced = [...actorCues, ...extras];
  assert.equal(new Set(allVoiced).size, 21, '21 distinct actor cues');
  for (const cue of allVoiced) {
    assert.ok(ids.has(cue), `${cue} catalogued`);
    assert.ok(Object.prototype.hasOwnProperty.call(ARENA_SFX_RECIPES, cue), `${cue} has a procedural recipe`);
  }
  // The loader table and the shipped pack must cover exactly the same cues/files.
  assert.equal(ARENA_ACTOR_SAMPLE_DEFS.length, 21);
  assert.deepEqual(new Set(ARENA_ACTOR_SAMPLE_DEFS.map((def) => def.cue)), new Set(allVoiced));
  assert.equal(new Set(ARENA_ACTOR_SAMPLE_DEFS.map((def) => def.file)).size, 21);
  for (const def of ARENA_ACTOR_SAMPLE_DEFS) {
    assert.match(def.file, /^[a-z-]+\.m4a$/);
  }
  const manifestPath = path.join(process.cwd(), 'public/audio/arena/manifest.json');
  assert.ok(existsSync(manifestPath), 'public/audio/arena/manifest.json exists');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
    count: number;
    files: Array<{ cue: string; file: string; bytes: number; clippedSamples: number }>;
  };
  assert.equal(manifest.count, 21);
  assert.equal(manifest.files.length, 21);
  assert.deepEqual(manifest.files.map((entry) => entry.cue).sort(), [...allVoiced].sort());
  for (const entry of manifest.files) {
    const onDisk = path.join(process.cwd(), 'public/audio/arena', entry.file);
    assert.ok(existsSync(onDisk), `${entry.file} exists`);
    assert.equal(statSync(onDisk).size, entry.bytes, `${entry.file} bytes match manifest`);
    assert.equal(entry.clippedSamples, 0, `${entry.file} decoded without clipping`);
  }
}],
  ['actor voice resolver accepts explicit voices, aliases and unit shapes, never throws', () => {
  assert.equal(arenaActorVoiceFor('hero'), 'hero');
  assert.equal(arenaActorVoiceFor('player'), 'hero');
  assert.equal(arenaActorVoiceFor('SO VEREIGN'), null);
  assert.equal(arenaActorVoiceFor('sovereign'), 'hero');
  assert.equal(arenaActorVoiceFor('imperator'), 'imperator');
  assert.equal(arenaActorVoiceFor('emperor'), 'imperator');
  assert.equal(arenaActorVoiceFor('Lion'), 'lion');
  assert.equal(arenaActorVoiceFor('panther'), 'lion');
  assert.equal(arenaActorVoiceFor('hound'), 'hound');
  assert.equal(arenaActorVoiceFor('wolf'), 'hound');
  assert.equal(arenaActorVoiceFor('murmillo_bulwark'), null);
  for (const bad of [null, undefined, 42, {}, [], '']) assert.equal(arenaActorVoiceFor(bad), null);
  assert.equal(arenaActorVoiceForUnit('hero'), 'hero');
  assert.equal(arenaActorVoiceForUnit({ id: 'hero', faction: 'player', visualArchetype: 'sovereign' }), 'hero');
  assert.equal(arenaActorVoiceForUnit({ id: 'enemy_arena_lion' }), 'lion');
  assert.equal(arenaActorVoiceForUnit({ id: 'enemy_bout_wolf_2', beastArchetype: 'hound' }), 'hound');
  assert.equal(arenaActorVoiceForUnit({ id: 'court_imperator', archetype: 'imperator' }), 'imperator');
  assert.equal(arenaActorVoiceForUnit({ id: 'murmillo_bulwark', faction: 'enemy', archetype: 'regulator' }), null);
  assert.equal(arenaActorVoiceForUnit(null), null);
  const corrupt = new Proxy({}, { get() { throw new Error('boom'); } });
  assert.equal(arenaActorVoiceForUnit(corrupt), null);
  const hostile = new Proxy({}, { get() { throw new Error('boom'); } });
  assert.deepEqual(cueForArenaVisualEvent(hostile, { actor: 'hero' }), []);
}],
  ['four actors get distinct attack / hit / block / defeat palettes', () => {
  for (const actor of ['hero', 'imperator', 'lion', 'hound'] as const) {
    const palette = ARENA_ACTOR_VOICE_CUES[actor];
    const attack = cueForArenaVisualEvent({ kind: 'attack', label: 'steady strike' }, { actor });
    if (actor === 'hound') {
      assert.deepEqual(attack, ['hound_snarl', 'hound_attack']);
    } else {
      assert.deepEqual(attack, [palette.attack], `${actor} attack`);
    }
    assert.deepEqual(cueForArenaVisualEvent({ kind: 'hit', label: 'gladius', shieldDamage: 0 }, { actor }), [palette.hit], `${actor} hit`);
    assert.deepEqual(
      cueForArenaVisualEvent({ kind: 'hit', label: 'armour plate', shieldDamage: 12 }, { actor }),
      [palette.block, palette.hit],
      `${actor} guarded hit = block + wound`,
    );
    assert.deepEqual(cueForArenaVisualEvent({ kind: 'shield' }, { actor }), [palette.block], `${actor} shield`);
    assert.deepEqual(cueForArenaVisualEvent({ kind: 'defeat' }, { actor }), [palette.lastBreath, 'knockout_drum'], `${actor} defeat`);
  }
  const paletteCues = (['hero', 'imperator', 'lion', 'hound'] as const).flatMap((actor) => Object.values(ARENA_ACTOR_VOICE_CUES[actor]));
  assert.equal(new Set(paletteCues).size, 16, '16 distinct per-actor voice cues');
  // Aliases resolve through the same actor option.
  assert.deepEqual(cueForArenaVisualEvent({ kind: 'defeat' }, { actor: 'player' }), ['hero_last_breath', 'knockout_drum']);
  assert.deepEqual(cueForArenaVisualEvent({ kind: 'hit' }, { actor: 'wolf' }), ['hound_hit']);
}],
  ['lion roar and hound snarl/bite are distinct from ordinary attacks and hits', () => {
  assert.deepEqual(cueForArenaVisualEvent({ kind: 'attack', label: 'Lion roar' }, { actor: 'lion' }), ['lion_roar']);
  assert.deepEqual(cueForArenaVisualEvent({ kind: 'attack', label: 'Beast bellow' }, { actor: 'lion' }), ['lion_roar']);
  assert.deepEqual(cueForArenaVisualEvent({ kind: 'attack', label: 'Lion claw claw' }, { actor: 'lion' }), ['lion_attack']);
  assert.notDeepEqual(cueForArenaVisualEvent({ kind: 'attack', label: 'Lion roar' }, { actor: 'lion' }), cueForArenaVisualEvent({ kind: 'attack', label: 'Lion claw claw' }, { actor: 'lion' }));
  assert.deepEqual(cueForArenaVisualEvent({ kind: 'attack', label: 'Wolf bite bite' }, { actor: 'hound' }), ['hound_snarl', 'hound_bite']);
  assert.deepEqual(cueForArenaVisualEvent({ kind: 'attack', label: 'Hound fang snap' }, { actor: 'hound' }), ['hound_snarl', 'hound_bite']);
  assert.deepEqual(cueForArenaVisualEvent({ kind: 'attack', label: 'Hound lunge' }, { actor: 'hound' }), ['hound_snarl', 'hound_attack']);
  // A bite that CONNECTS is the hound's wound, not another jaw snap.
  assert.deepEqual(cueForArenaVisualEvent({ kind: 'hit', label: 'Wolf bite bite' }, { actor: 'hound' }), ['hound_hit']);
  assert.deepEqual(cueForArenaVisualEvent({ kind: 'hit', label: 'Lion claw' }, { actor: 'lion' }), ['lion_hit']);
  // Only the lion turns a roar attack into its arena-filling roar.
  assert.deepEqual(cueForArenaVisualEvent({ kind: 'attack', label: 'Lion roar' }, { actor: 'hero' }), ['beast_roar']);
}],
  ['human voices keep layered weapon/element cues; burning oil and legacy mapping stay intact', () => {
  assert.deepEqual(
    cueForArenaVisualEvent({ kind: 'attack', label: 'Gladius slash', element: 'pyro', isAoE: true }, { actor: 'hero' }),
    ['hero_attack', 'swing_heavy', 'cast_chime'],
  );
  assert.deepEqual(cueForArenaVisualEvent({ kind: 'attack', label: 'Trident thrust' }, { actor: 'imperator' }), ['imperator_attack']);
  assert.deepEqual(cueForArenaVisualEvent({ kind: 'attack', label: 'Arcane cast' }, { actor: 'hero' }), ['cast_chime']);
  assert.deepEqual(cueForArenaVisualEvent({ kind: 'hit', label: 'Burning oil', shieldDamage: 4 }, { actor: 'hero' }), ['brazier_swell']);
  // No actor / unknown actor → byte-for-byte legacy mapping.
  for (const opts of [undefined, {}, { actor: null }, { actor: 'murmillo_bulwark' }]) {
    assert.deepEqual(cueForArenaVisualEvent({ kind: 'attack', label: '1 Gladius slash' }, opts), ['swing_light']);
    assert.deepEqual(cueForArenaVisualEvent({ kind: 'attack', label: '1 Trident thrust' }, opts), ['trident_thrust']);
    assert.deepEqual(cueForArenaVisualEvent({ kind: 'attack', label: 'Lion claw claw' }, opts), ['beast_claw']);
    assert.deepEqual(cueForArenaVisualEvent({ kind: 'attack', label: 'Wolf bite bite' }, opts), ['beast_bite']);
    assert.deepEqual(cueForArenaVisualEvent({ kind: 'attack', label: 'Beast roar' }, opts), ['beast_roar']);
    assert.deepEqual(cueForArenaVisualEvent({ kind: 'hit', label: '1 Wolf bite bite' }, opts), ['beast_bite']);
    assert.deepEqual(cueForArenaVisualEvent({ kind: 'hit', shieldDamage: 8 }, opts), ['shield_block', 'impact_armor']);
    assert.deepEqual(cueForArenaVisualEvent({ kind: 'defeat' }, opts), ['knockout_drum']);
    assert.deepEqual(cueForArenaVisualEvent({ kind: 'shield' }, opts), ['shield_block']);
    assert.deepEqual(cueForArenaVisualEvent({ kind: 'combo' }, opts), ['combo_boom']);
    assert.deepEqual(cueForArenaVisualEvent({ kind: 'move' }, opts), []);
  }
  // Motifs are only owned by the hero and the imperator, and fail silent with no audio host.
  assert.equal(arenaAudio.playArenaMotif('lion'), null);
  assert.equal(arenaAudio.playArenaMotif('hound'), null);
  assert.equal(arenaAudio.playArenaMotif('not-an-actor'), null);
  assert.equal(arenaAudio.playArenaMotif('hero'), null);
}],
  ['loader is inert and marks fallback without Web Audio, never throws', () => {
  const originalWindow = (globalThis as { window?: unknown }).window;
  try {
    delete (globalThis as unknown as { window?: unknown }).window;
    (audioEngine as unknown as { ctx: unknown }).ctx = null;
    audioEngine.setMuted(false);
    const container = new FakeContainer();
    assert.equal(attachArenaActorAudio(null), false);
    assert.equal(attachArenaActorAudio({}), false);
    assert.equal(attachArenaActorAudio(container), false);
    assert.equal(getArenaActorAudioStatus().state, 'unavailable');
    assert.equal(getArenaActorAudioStatus().marker, 'fallback');
    assert.equal(container.loaded, 'fallback');
    assert.equal(container.attrs.get(ARENA_ACTOR_AUDIO_STATE_MARKER), 'unavailable');
    assert.equal(hasArenaActorSample('hero_attack'), false);
    assert.equal(tryPlayArenaActorSample('hero_attack'), false);
    assert.doesNotThrow(() => arenaActorAudio.dispose());
    assert.equal(container.attrs.size, 0);
    assert.equal(getArenaActorAudioStatus().state, 'idle');
    assert.equal(getArenaActorAudioStatus().attached, false);
    // window present but no AudioContext constructor is also a safe fallback.
    (globalThis as unknown as { window?: unknown }).window = {};
    const bare = new FakeContainer();
    assert.equal(attachArenaActorAudio(bare), false);
    assert.equal(bare.loaded, 'fallback');
    disposeArenaActorAudio();
    assert.equal(bare.attrs.size, 0);
  } finally {
    disposeArenaActorAudio();
    (globalThis as unknown as { window?: unknown }).window = originalWindow;
  }
}],
  ['loader decodes all 21 samples, marks ready, plays sample-first with clamping, and respects mute', async () => {
  const { ctx, fetched, restore } = installAudio('ok');
  try {
    const container = new FakeContainer();
    assert.equal(attachArenaActorAudio(container), true);
    assert.equal(getArenaActorAudioStatus().state, 'loading');
    assert.equal(container.loaded, '0/21');
    assert.equal(container.attrs.get(ARENA_ACTOR_AUDIO_STATE_MARKER), 'loading');
    await flush();
    const ready = getArenaActorAudioStatus();
    assert.equal(ready.state, 'ready');
    assert.equal(ready.loaded, 21);
    assert.equal(ready.total, 21);
    assert.equal(ready.marker, '21/21');
    assert.equal(container.loaded, '21/21');
    assert.equal(container.attrs.get(ARENA_ACTOR_AUDIO_STATE_MARKER), 'ready');
    assert.equal(fetched.length, 21);
    assert.ok(fetched.every((url) => url.startsWith('/audio/arena/') && url.endsWith('.m4a')));
    assert.ok(fetched.includes('/audio/arena/hero-motif.m4a'));
    assert.ok(fetched.includes('/audio/arena/lion-roar.m4a'));
    // Idempotent re-attach on the same container does not re-fetch.
    assert.equal(attachArenaActorAudio(container), true);
    assert.equal(fetched.length, 21);
    assert.equal(hasArenaActorSample('hero_attack'), true);
    assert.equal(hasArenaActorSample('lion_roar'), true);
    assert.equal(hasArenaActorSample('swing_light'), false, 'generic cues stay procedural');
    assert.equal(arenaActorAudio.hasSample('imperator_motif'), true);
    // Sample-first playback.
    assert.equal(tryPlayArenaActorSample('hero_attack', 0.5, 0.1), true);
    assert.equal(ctx.sources.length, 1);
    const first = ctx.sources[0];
    assert.ok(first.buffer && typeof first.buffer === 'object');
    assert.equal(first.startedAt.length, 1);
    assert.ok(Math.abs(first.startedAt[0] - (10 + 0.005 + 0.1)) < 1e-9, 'start time honours delay');
    assert.equal(ctx.gains[0].gain.value, 0.5);
    assert.equal(ctx.gains[0].connected[0], ctx.destination);
    assert.equal(getArenaActorAudioStatus().activeVoices, 1);
    // Volume clamps to 0..2, delay to 0..0.5; generic cues never consume a sample.
    assert.equal(tryPlayArenaActorSample('lion_roar', 99, 9), true);
    const loud = ctx.sources[1];
    assert.equal(ctx.gains[1].gain.value, 2);
    assert.ok(Math.abs(loud.startedAt[0] - (10 + 0.005 + 0.5)) < 1e-9);
    assert.equal(tryPlayArenaActorSample('hound_snarl', -4, -3), true);
    assert.equal(ctx.gains[2].gain.value, 0);
    assert.equal(tryPlayArenaActorSample('swing_light'), false);
    assert.equal(tryPlayArenaActorSample('not_a_cue'), false);
    // onended releases the voice.
    const active = ctx.sources[0] as unknown as { onended: (() => void) | null; disconnected: number };
    active.onended?.();
    assert.equal(getArenaActorAudioStatus().activeVoices, 2);
    assert.ok(active.disconnected >= 1, 'ended source disconnected');
    // Muting stops every active sample and blocks further sample playback.
    audioEngine.setMuted(true);
    assert.equal(getArenaActorAudioStatus().activeVoices, 0);
    assert.ok((ctx.sources[1] as unknown as { stopped: number }).stopped >= 1);
    assert.equal(tryPlayArenaActorSample('hero_attack'), false);
    audioEngine.setMuted(false);
    assert.equal(tryPlayArenaActorSample('hero_attack'), true);
    assert.equal(getArenaActorAudioStatus().activeVoices, 1);
    // Dispose stops voices, clears buffers/markers and returns to idle.
    const playingIndex = ctx.sources.length - 1;
    disposeArenaActorAudio();
    assert.ok((ctx.sources[playingIndex] as unknown as { stopped: number }).stopped >= 1);
    const after = getArenaActorAudioStatus();
    assert.deepEqual(
      { attached: after.attached, state: after.state, loaded: after.loaded, active: after.activeVoices, marker: after.marker },
      { attached: false, state: 'idle', loaded: 0, active: 0, marker: null },
    );
    assert.equal(container.attrs.size, 0, 'marker attributes removed');
    assert.equal(hasArenaActorSample('hero_attack'), false);
    assert.equal(tryPlayArenaActorSample('hero_attack'), false);
    // A stale async completion after dispose cannot resurrect buffers.
    await flush(2);
    assert.equal(getArenaActorAudioStatus().loaded, 0);
  } finally {
    restore();
  }
}],
  ['loader degrades to partial/unavailable when files are missing or undecodable', async () => {
  let audio = installAudio('missing-lion-roar');
  try {
    const container = new FakeContainer();
    assert.equal(attachArenaActorAudio(container), true);
    await flush();
    const partial = getArenaActorAudioStatus();
    assert.equal(partial.state, 'partial');
    assert.equal(partial.loaded, 20);
    assert.equal(partial.marker, '20/21');
    assert.equal(container.loaded, '20/21');
    assert.equal(hasArenaActorSample('lion_roar'), false);
    assert.equal(hasArenaActorSample('hound_snarl'), true);
    assert.equal(tryPlayArenaActorSample('lion_roar'), false, 'missing sample falls back to synthesis');
    assert.equal(tryPlayArenaActorSample('hound_snarl'), true);
  } finally {
    audio.restore();
  }
  audio = installAudio('all-fail');
  try {
    const container = new FakeContainer();
    assert.equal(attachArenaActorAudio(container), true);
    await flush();
    const none = getArenaActorAudioStatus();
    assert.equal(none.state, 'unavailable');
    assert.equal(none.loaded, 0);
    assert.equal(container.loaded, '0/21');
    assert.equal(tryPlayArenaActorSample('hero_attack'), false);
  } finally {
    audio.restore();
  }
  audio = installAudio('decode-fail-hero-hit');
  try {
    const container = new FakeContainer();
    assert.equal(attachArenaActorAudio(container), true);
    await flush();
    assert.equal(getArenaActorAudioStatus().state, 'partial');
    assert.equal(getArenaActorAudioStatus().loaded, 20);
    assert.equal(hasArenaActorSample('hero_hit'), false);
  } finally {
    audio.restore();
  }
}],
  ['container swap and targeted detach are StrictMode-safe', async () => {
  const { restore } = installAudio('ok');
  try {
    const a = new FakeContainer();
    const b = new FakeContainer();
    assert.equal(attachArenaActorAudio(a), true);
    await flush();
    assert.equal(a.loaded, '21/21');
    // Attaching a new container disposes the previous one (its markers go away).
    assert.equal(attachArenaActorAudio(b), true);
    assert.equal(a.attrs.size, 0);
    assert.equal(b.loaded, '0/21');
    // A stale cleanup for container A must not detach B.
    detachArenaActorAudio(a);
    assert.equal(getArenaActorAudioStatus().attached, true);
    await flush();
    assert.equal(b.loaded, '21/21');
    assert.equal(getArenaActorAudioStatus().state, 'ready');
    // The matching cleanup disposes B and removes its markers.
    detachArenaActorAudio(b);
    assert.equal(getArenaActorAudioStatus().attached, false);
    assert.equal(b.attrs.size, 0);
    assert.doesNotThrow(() => detachArenaActorAudio(undefined));
  } finally {
    restore();
  }
}],
];





// ---------------------------------------------------------------------------
// Loader: attach → decode → sample-first playback → fallback → dispose
// ---------------------------------------------------------------------------





test('arenaActorAudio.test.ts — 9 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaActorAudio.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
