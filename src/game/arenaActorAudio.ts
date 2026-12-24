/**
 * Wave 2 — pre-rendered arena actor voice samples (optional enhancement).
 *
 * The arena mix is procedural Web Audio first (see arenaAudio.ts). This module
 * optionally loads a small pre-rendered AAC pack from /audio/arena so the four
 * voiced actors (hero, imperator, lion, hound) also sound complete when the
 * live synthesis path is busy. It is strictly additive:
 *   - attach(container) starts loading; until a sample is decoded every cue
 *     silently falls back to the procedural recipe in arenaAudio.ts.
 *   - audioEngine.isMuted() → nothing plays; muting stops active samples.
 *   - missing files / unsupported codecs / no AudioContext / no DOM → inert,
 *     never throws into React, procedural audio keeps playing.
 *   - dispose() stops voices, clears buffers, removes the marker attributes.
 *
 * The pack is rendered offline from the very same ARENA_SFX_RECIPES (see
 * scripts/audio/render-arena-actor-audio.mjs) so sample and synthesis share
 * one sound design.
 */
import { audioEngine } from './audio';

/** Attribute written on the arena container while/after the pack loads. Value: '0/21' … '21/21' or 'fallback'. */
export const ARENA_ACTOR_AUDIO_MARKER = 'data-arena-actor-audio-loaded';
/** Secondary attribute carrying the loader state: 'loading' | 'ready' | 'partial' | 'unavailable'. */
export const ARENA_ACTOR_AUDIO_STATE_MARKER = 'data-arena-actor-audio-state';
/** Public URL directory of the sample pack (Vite/Next serve public/ at the root). */
export const ARENA_ACTOR_SAMPLE_DIR = '/audio/arena/';

export interface ArenaActorSampleDefinition {
  /** ArenaSfxCue id the sample stands in for. */
  readonly cue: string;
  /** File name inside ARENA_ACTOR_SAMPLE_DIR. */
  readonly file: string;
}

/** Every voiced actor cue rendered into the pack (21 files). */
export const ARENA_ACTOR_SAMPLE_DEFS: readonly ArenaActorSampleDefinition[] = [
  { cue: 'hero_attack', file: 'hero-attack.m4a' },
  { cue: 'hero_hit', file: 'hero-hit.m4a' },
  { cue: 'hero_block', file: 'hero-block.m4a' },
  { cue: 'hero_last_breath', file: 'hero-last-breath.m4a' },
  { cue: 'imperator_attack', file: 'imperator-attack.m4a' },
  { cue: 'imperator_hit', file: 'imperator-hit.m4a' },
  { cue: 'imperator_block', file: 'imperator-block.m4a' },
  { cue: 'imperator_last_breath', file: 'imperator-last-breath.m4a' },
  { cue: 'lion_attack', file: 'lion-attack.m4a' },
  { cue: 'lion_hit', file: 'lion-hit.m4a' },
  { cue: 'lion_block', file: 'lion-block.m4a' },
  { cue: 'lion_last_breath', file: 'lion-last-breath.m4a' },
  { cue: 'lion_roar', file: 'lion-roar.m4a' },
  { cue: 'hound_attack', file: 'hound-attack.m4a' },
  { cue: 'hound_hit', file: 'hound-hit.m4a' },
  { cue: 'hound_block', file: 'hound-block.m4a' },
  { cue: 'hound_last_breath', file: 'hound-last-breath.m4a' },
  { cue: 'hound_snarl', file: 'hound-snarl.m4a' },
  { cue: 'hound_bite', file: 'hound-bite.m4a' },
  { cue: 'hero_motif', file: 'hero-motif.m4a' },
  { cue: 'imperator_motif', file: 'imperator-motif.m4a' },
];

export type ArenaActorAudioState = 'idle' | 'loading' | 'ready' | 'partial' | 'unavailable';

export interface ArenaActorAudioStatus {
  readonly attached: boolean;
  readonly state: ArenaActorAudioState;
  readonly total: number;
  readonly loaded: number;
  readonly activeVoices: number;
  readonly marker: string | null;
}

type MarkableContainer = {
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
};

interface ActorAudioState {
  attached: boolean;
  container: MarkableContainer | null;
  context: AudioContext | null;
  buffers: Map<string, AudioBuffer>;
  active: Set<AudioBufferSourceNode>;
  generation: number;
  loaded: number;
  settled: number;
  state: ArenaActorAudioState;
  marker: string | null;
  unsubscribeMute: (() => void) | null;
}

const state: ActorAudioState = {
  attached: false,
  container: null,
  context: null,
  buffers: new Map(),
  active: new Set(),
  generation: 0,
  loaded: 0,
  settled: 0,
  state: 'idle',
  marker: null,
  unsubscribeMute: null,
};

function isMarkableContainer(value: unknown): value is MarkableContainer {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as { setAttribute?: unknown; removeAttribute?: unknown };
  return typeof candidate.setAttribute === 'function' && typeof candidate.removeAttribute === 'function';
}

function writeMarker(): void {
  const container = state.container;
  if (!container) return;
  try {
    container.setAttribute(ARENA_ACTOR_AUDIO_MARKER, state.marker ?? `0/${ARENA_ACTOR_SAMPLE_DEFS.length}`);
    container.setAttribute(ARENA_ACTOR_AUDIO_STATE_MARKER, state.state);
  } catch {
    // detached / exotic container — the loader still works without the marker
  }
}

function clearMarkers(container: MarkableContainer | null): void {
  if (!container) return;
  try {
    container.removeAttribute(ARENA_ACTOR_AUDIO_MARKER);
    container.removeAttribute(ARENA_ACTOR_AUDIO_STATE_MARKER);
  } catch {
    // ignore
  }
}

function stopActiveSamples(): void {
  for (const source of Array.from(state.active)) {
    try {
      source.onended = null;
    } catch {
      // ignore
    }
    try {
      source.stop();
    } catch {
      // already stopped
    }
    try {
      source.disconnect();
    } catch {
      // ignore
    }
  }
  state.active.clear();
}

function refreshState(): void {
  if (state.state === 'idle' || state.state === 'unavailable') return;
  if (state.loaded >= ARENA_ACTOR_SAMPLE_DEFS.length) state.state = 'ready';
  else if (state.settled >= ARENA_ACTOR_SAMPLE_DEFS.length) state.state = state.loaded > 0 ? 'partial' : 'unavailable';
  state.marker =
    state.loaded >= ARENA_ACTOR_SAMPLE_DEFS.length
      ? `${state.loaded}/${ARENA_ACTOR_SAMPLE_DEFS.length}`
      : `${state.loaded}/${ARENA_ACTOR_SAMPLE_DEFS.length}`;
  writeMarker();
}

async function loadSample(def: ArenaActorSampleDefinition, ctx: AudioContext, generation: number): Promise<void> {
  try {
    const fetcher = (globalThis as { fetch?: typeof fetch }).fetch;
    if (typeof fetcher !== 'function') throw new Error('fetch unavailable');
    const response = await fetcher(ARENA_ACTOR_SAMPLE_DIR + def.file);
    if (!response || !response.ok) throw new Error(`HTTP ${response ? response.status : 'no response'}`);
    const data = await response.arrayBuffer();
    const decoded = await ctx.decodeAudioData(data);
    if (generation !== state.generation || !state.attached) return;
    if (decoded && typeof decoded === 'object') {
      state.buffers.set(def.cue, decoded);
      state.loaded += 1;
    }
  } catch {
    // A missing or undecodable sample simply leaves this cue on the procedural path.
  } finally {
    if (generation === state.generation && state.attached) {
      state.settled += 1;
      refreshState();
    }
  }
}

/**
 * Attach the sample loader to an arena container element. Idempotent for the
 * same container; attaching a different container disposes the previous one.
 * Returns true when loading actually started (Web Audio + fetch available).
 */
export function attachArenaActorAudio(container: unknown): boolean {
  try {
    if (!isMarkableContainer(container)) return false;
    if (state.attached && state.container === container) return state.state === 'loading' || state.state === 'ready' || state.state === 'partial';
    disposeArenaActorAudio();
    state.container = container;
    state.attached = true;
    state.generation += 1;
    const generation = state.generation;
    state.loaded = 0;
    state.settled = 0;
    state.marker = `0/${ARENA_ACTOR_SAMPLE_DEFS.length}`;
    const ctx = audioEngine.getAudioContext();
    const canDecode =
      !!ctx &&
      typeof (ctx as AudioContext).decodeAudioData === 'function' &&
      typeof (ctx as AudioContext).createBufferSource === 'function' &&
      typeof (ctx as AudioContext).createGain === 'function';
    const canFetch = typeof (globalThis as { fetch?: unknown }).fetch === 'function';
    if (!ctx || !canDecode || !canFetch) {
      state.state = 'unavailable';
      state.marker = 'fallback';
      writeMarker();
      return false;
    }
    state.context = ctx;
    state.state = 'loading';
    writeMarker();
    try {
      state.unsubscribeMute = audioEngine.onMuteChange((muted) => {
        if (muted) stopActiveSamples();
      });
    } catch {
      state.unsubscribeMute = null;
    }
    for (const def of ARENA_ACTOR_SAMPLE_DEFS) {
      void loadSample(def, ctx, generation);
    }
    return true;
  } catch {
    state.state = 'unavailable';
    return false;
  }
}

/** True when the cue can be served from a decoded sample right now. */
export function hasArenaActorSample(cue: string): boolean {
  return typeof cue === 'string' && state.attached && state.buffers.has(cue);
}

/**
 * Try to play a pre-rendered actor voice for `cue`. Returns true when the
 * sample was scheduled (caller must NOT also schedule the procedural recipe);
 * returns false in every other case so the procedural path takes over.
 * `volume` is the already-normalised 0..1 cue gain, `delaySeconds` 0..0.5.
 */
export function tryPlayArenaActorSample(cue: string, volume?: number, delaySeconds?: number): boolean {
  try {
    if (!state.attached || !state.container) return false;
    if (typeof cue !== 'string') return false;
    if (audioEngine.isMuted()) return false;
    const buffer = state.buffers.get(cue);
    if (!buffer) return false;
    const ctx = state.context;
    if (!ctx || (ctx as { state?: string }).state === 'closed') return false;
    if (typeof ctx.createBufferSource !== 'function' || typeof ctx.createGain !== 'function') return false;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    const rawVolume = typeof volume === 'number' && Number.isFinite(volume) ? volume : 1;
    const level = Math.min(2, Math.max(0, rawVolume));
    try {
      gain.gain.value = level;
    } catch {
      // exotic mock gain param without .value — still schedule at unity
    }
    source.connect(gain);
    gain.connect(ctx.destination);
    const rawDelay = typeof delaySeconds === 'number' && Number.isFinite(delaySeconds) ? delaySeconds : 0;
    const delay = Math.min(0.5, Math.max(0, rawDelay));
    const now = typeof ctx.currentTime === 'number' && Number.isFinite(ctx.currentTime) ? ctx.currentTime : 0;
    const when = now + 0.005 + delay;
    source.onended = () => {
      state.active.delete(source);
      try {
        source.disconnect();
      } catch {
        // ignore
      }
      try {
        gain.disconnect();
      } catch {
        // ignore
      }
    };
    source.start(when);
    state.active.add(source);
    return true;
  } catch {
    return false;
  }
}

/** Stop every sample voice, drop decoded buffers and remove the marker attributes. */
export function disposeArenaActorAudio(): void {
  try {
    state.generation += 1;
    stopActiveSamples();
    state.buffers.clear();
    state.context = null;
    state.loaded = 0;
    state.settled = 0;
    state.marker = null;
    state.state = 'idle';
    state.attached = false;
    const unsubscribe = state.unsubscribeMute;
    state.unsubscribeMute = null;
    if (typeof unsubscribe === 'function') {
      try {
        unsubscribe();
      } catch {
        // ignore
      }
    }
    const container = state.container;
    state.container = null;
    clearMarkers(container);
  } catch {
    // never throw into React cleanup
  }
}

/** Dispose only when the given container is the one currently attached (StrictMode-safe). */
export function detachArenaActorAudio(container?: unknown): void {
  if (container !== undefined && state.attached && state.container !== container) return;
  disposeArenaActorAudio();
}

export function getArenaActorAudioStatus(): ArenaActorAudioStatus {
  return {
    attached: state.attached,
    state: state.state,
    total: ARENA_ACTOR_SAMPLE_DEFS.length,
    loaded: state.loaded,
    activeVoices: state.active.size,
    marker: state.marker,
  };
}

export const arenaActorAudio = {
  attach: attachArenaActorAudio,
  detach: detachArenaActorAudio,
  dispose: disposeArenaActorAudio,
  status: getArenaActorAudioStatus,
  hasSample: hasArenaActorSample,
  tryPlaySample: tryPlayArenaActorSample,
};

export default arenaActorAudio;
