// Character TTS voice layer for Lex Atlantis: Imperium.
//
// Browser Web Speech first (`window.speechSynthesis`), an optional server-TTS
// adapter hook, and a guarded no-op everywhere else (SSR, headless, old
// browsers, muted tab). Nothing here touches `window` at import time: every
// browser feature is read at call time, so the module is safe to import in
// `node:test` and in any server-side module graph.
//
// Public API (see docs/gamedev-team/wave-2/audio-tts.md):
//   voiceEngine.speak(text, { speaker, priority, interrupt, dedupeKey, onEnd })
//   voiceEngine.stop() / voiceEngine.unlock() / voiceEngine.isSupported()
//   voiceEngine.setServerAdapter(adapter | null)
//   voiceEngine.setServerPreference(bool) / voiceEngine.getDiagnostics()
//   getVoiceDiagnostics() / getInstalledVoices()
//   VOICE_CASTINGS, pickVoice, normalizeVoiceSpeaker, normalizeVoicePriority,
//   sanitizeVoiceText, splitVoiceText, estimateSpeechMs,
//   voiceSpeakerForBarkerSpeaker
//
// Mute follows `audioEngine`: the M key / header mute cancels speech and
// refuses new lines immediately (listener at the bottom of this module).
//
// No network calls live here. A server-TTS adapter is only invoked when the
// caller has registered one; the hook is off by default.

import { audioEngine } from './audio';

// ---------------------------------------------------------------------------
// Casting table (pure data)
// ---------------------------------------------------------------------------

export type VoiceSpeaker =
  | 'examinator'
  | 'markus'
  | 'medicus'
  | 'imperator'
  | 'praeco'
  | 'libitinarius'
  | 'veteran'
  | 'narrator';

export const VOICE_SPEAKERS: readonly VoiceSpeaker[] = [
  'examinator',
  'markus',
  'medicus',
  'imperator',
  'praeco',
  'libitinarius',
  'veteran',
  'narrator',
] as const;

export type VoicePriority = 'low' | 'normal' | 'high' | 'interrupt';

/** Numeric ordering for the queue. Equal priorities stay FIFO. */
export const VOICE_PRIORITY: Readonly<Record<VoicePriority, number>> = {
  low: 1,
  normal: 5,
  high: 8,
  interrupt: 10,
};

export interface VoiceCasting {
  readonly id: VoiceSpeaker;
  /** Display name used by diagnostics and the docs casting table. */
  readonly name: string;
  readonly role: string;
  /** One-line voice direction for casting notes (not read aloud). */
  readonly direction: string;
  /** Preferred BCP-47 language tag; en-GB is the house accent. */
  readonly lang: string;
  /** Web Speech rate (0.1–10; 0.72–1.16 is the house range). */
  readonly rate: number;
  /** Web Speech pitch (0–2; 0.42–1.14 is the house range). */
  readonly pitch: number;
  /** Web Speech volume (0–1), multiplied by the optional volumeScale. */
  readonly volume: number;
  /** Breathing room after this speaker's line before the next queued line. */
  readonly pauseAfterMs: number;
  /**
   * Lower-case substrings matched (in order) against `voice.name` and
   * `voice.voiceURI`. Best-effort only: OS voice inventories differ, so the
   * language match and its fallback do the real work.
   */
  readonly voiceHints: readonly string[];
}

export const VOICE_CASTINGS: Readonly<Record<VoiceSpeaker, VoiceCasting>> = {
  examinator: {
    id: 'examinator',
    name: 'Examinator-III',
    role: 'Vetting Agent · Gate of Initiation',
    direction: 'Cold, exact, procedural; every clause clipped and final. No warmth, no hurry.',
    lang: 'en-GB',
    rate: 0.88,
    pitch: 0.7,
    volume: 0.92,
    pauseAfterMs: 240,
    voiceHints: ['daniel', 'google uk english male', 'microsoft guy', 'arthur', 'alex', 'microsoft david'],
  },
  markus: {
    id: 'markus',
    name: 'Chancellor Markus Vellus',
    role: 'Shadow Chancellor · Manus Velium',
    direction: 'Velvet, low, unhurried; a smile you cannot hear.',
    lang: 'en-GB',
    rate: 0.84,
    pitch: 0.58,
    volume: 0.94,
    pauseAfterMs: 280,
    voiceHints: ['oliver', 'daniel', 'google uk english male', 'microsoft ryan', 'alex'],
  },
  medicus: {
    id: 'medicus',
    name: 'Medicus Animi',
    role: 'Psychiatrist · Keeper of the Panopticon',
    direction: 'Soft, clinical, patient; the bedside manner of someone reading a specimen.',
    lang: 'en-GB',
    rate: 0.86,
    pitch: 1.04,
    volume: 0.84,
    pauseAfterMs: 220,
    voiceHints: ['serena', 'samantha', 'microsoft sonia', 'google uk english female', 'fiona', 'karen'],
  },
  imperator: {
    id: 'imperator',
    name: 'Imperator Aurelian Prime',
    role: 'Sovereign Throne · §0.1',
    direction: 'Slower than everyone else in the room. Every word weighs something.',
    lang: 'en-GB',
    rate: 0.76,
    pitch: 0.5,
    volume: 1.0,
    pauseAfterMs: 340,
    voiceHints: ['google uk english male', 'daniel', 'alex', 'microsoft george', 'arthur'],
  },
  praeco: {
    id: 'praeco',
    name: 'Praeco of the Amphitheatrum',
    role: 'Barker · Arena Sand',
    direction: 'Fast, bright, merciless; he is selling you the sand.',
    lang: 'en-GB',
    rate: 1.16,
    pitch: 1.14,
    volume: 1.0,
    pauseAfterMs: 120,
    voiceHints: ['google uk english male', 'daniel', 'alex', 'microsoft david', 'fred'],
  },
  libitinarius: {
    id: 'libitinarius',
    name: 'Libitinarius',
    role: 'Undertaker of the Marble',
    direction: 'Grave-slow, hollow, gentle in the way of a closed door.',
    lang: 'en-GB',
    rate: 0.72,
    pitch: 0.42,
    volume: 0.86,
    pauseAfterMs: 380,
    voiceHints: ['fred', 'alex', 'daniel', 'microsoft mark', 'google uk english male'],
  },
  veteran: {
    id: 'veteran',
    name: 'Veteran Citizen',
    role: 'Neighbour · Civic Quarter',
    direction: 'Gruff, plain, tired; a man who has seen the Lex from the bottom.',
    lang: 'en-GB',
    rate: 0.94,
    pitch: 0.86,
    volume: 0.9,
    pauseAfterMs: 180,
    voiceHints: ['microsoft david', 'daniel', 'alex', 'google us english', 'microsoft mark'],
  },
  narrator: {
    id: 'narrator',
    name: 'Narrator',
    role: 'City · Chronicle · Scene',
    direction: 'Measured and dry. Speaks over the city, not to the player.',
    lang: 'en-GB',
    rate: 0.9,
    pitch: 0.88,
    volume: 0.88,
    pauseAfterMs: 260,
    voiceHints: ['samantha', 'microsoft libby', 'google uk english female', 'serena', 'karen', 'microsoft aria'],
  },
};

/** Hard bounds for queueing, text and the no-event watchdog. */
export const VOICE_LIMITS = {
  /** Lines waiting behind the one being spoken. */
  maxQueue: 8,
  /** Longest line accepted, in characters (a dossier paragraph, not a chapter). */
  maxChars: 600,
  /** Browser utterances per line — long text is cut at sentence boundaries. */
  segmentChars: 220,
  /** Minimum watchdog before treating a silent browser as finished. */
  watchdogMinMs: 2_500,
  /** Watchdog ceiling; a stuck line can never freeze the queue for longer. */
  watchdogMaxMs: 30_000,
  /** Watchdog = estimate × 2 + grace, clamped to [min, max]. */
  watchdogGraceMs: 1_500,
} as const;

export const VOICE_DEFAULT_SPEAKER: VoiceSpeaker = 'narrator';
export const VOICE_DEFAULT_LANG = 'en-GB';

// ---------------------------------------------------------------------------
// Pure helpers (no window, no audio, safe to unit-test directly)
// ---------------------------------------------------------------------------

function cleanToken(input: unknown): string {
  return typeof input === 'string' ? input.trim().toLowerCase().replace(/[_]+/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim() : '';
}

/** Accept a speaker id, a character name, or a loose alias; unknown → narrator. */
export function normalizeVoiceSpeaker(input: unknown): VoiceSpeaker {
  const raw = cleanToken(input);
  if (!raw) return VOICE_DEFAULT_SPEAKER;
  if ((VOICE_SPEAKERS as readonly string[]).includes(raw)) return raw as VoiceSpeaker;
  if (/examinator|vetting|trial of spirit|gate of initiation/.test(raw)) return 'examinator';
  if (/markus|vellus|chancellor|spymaster/.test(raw)) return 'markus';
  if (/medicus|psychiatr|speculum|panopticon/.test(raw)) return 'medicus';
  if (/imperator|aurelian|throne|caesar/.test(raw)) return 'imperator';
  if (/praeco|barker|herald/.test(raw)) return 'praeco';
  if (/libitinarius|undertaker|mortuary|funeral/.test(raw)) return 'libitinarius';
  if (/veteran|citizen|neighbo/.test(raw)) return 'veteran';
  return VOICE_DEFAULT_SPEAKER;
}

export function getVoiceCasting(input: unknown): VoiceCasting {
  return VOICE_CASTINGS[normalizeVoiceSpeaker(input)];
}

export function normalizeVoicePriority(input: unknown): VoicePriority {
  const raw = typeof input === 'string' ? input.trim().toLowerCase() : '';
  return raw === 'low' || raw === 'normal' || raw === 'high' || raw === 'interrupt' ? raw : 'normal';
}

/**
 * Map a Barker's Box speaker to a TTS casting. `crowd` is deliberately null:
 * the mob is voiced by `arenaAudio` crowd cues, not by speech synthesis.
 */
export function voiceSpeakerForBarkerSpeaker(speaker: unknown): VoiceSpeaker | null {
  const raw = cleanToken(speaker);
  if (!raw) return null;
  if (raw === 'praeco' || raw.includes('praeco') || raw.includes('barker') || raw.includes('herald')) return 'praeco';
  if (raw === 'imperator' || raw.includes('imperator') || raw.includes('throne')) return 'imperator';
  return null;
}

/** Minimal structural voice record — matches SpeechSynthesisVoice and plain fakes. */
export interface VoicePort {
  readonly name?: string;
  readonly lang?: string;
  readonly voiceURI?: string;
  readonly localService?: boolean;
  readonly default?: boolean;
}

function normalizeLang(lang: unknown): string {
  return typeof lang === 'string' ? lang.trim().toLowerCase().replace(/_/g, '-') : '';
}

function primaryLang(lang: string): string {
  return lang.split('-')[0] ?? '';
}

/**
 * Deterministically pick the best installed voice for a casting.
 *
 * Score = hint match (ordered weight, strongest first) + language bonus
 * (exact lang > same language family > wrong family penalty) + small
 * local/default tie-breakers. Ties keep `getVoices()` order. Never throws;
 * returns null only when there are no usable voices.
 */
export function pickVoice(
  voices: readonly VoicePort[] | null | undefined,
  casting: VoiceCasting,
): VoicePort | null {
  try {
    if (!Array.isArray(voices) || voices.length === 0) return null;
    const want = normalizeLang(casting.lang);
    const wantPrimary = primaryLang(want);
    const hints = Array.isArray(casting.voiceHints) ? casting.voiceHints : [];
    let best: VoicePort | null = null;
    let bestScore = -Infinity;
    for (const candidate of voices) {
      if (!candidate || typeof candidate !== 'object') continue;
      const voice = candidate as VoicePort;
      let score = 0;
      const lang = normalizeLang(voice.lang);
      if (lang && want) {
        if (lang === want) score += 60;
        else if (wantPrimary && primaryLang(lang) === wantPrimary) score += 30;
        else if (wantPrimary) score -= 200;
      }
      const name = typeof voice.name === 'string' ? voice.name.toLowerCase() : '';
      const uri = typeof voice.voiceURI === 'string' ? voice.voiceURI.toLowerCase() : '';
      for (let i = 0; i < hints.length; i += 1) {
        const hint = typeof hints[i] === 'string' ? hints[i].trim().toLowerCase() : '';
        if (hint && (name.includes(hint) || uri.includes(hint))) {
          score += 160 - Math.min(140, i * 20);
          break;
        }
      }
      if (voice.localService === true) score += 2;
      if (voice.default === true) score += 1;
      if (score > bestScore) {
        bestScore = score;
        best = voice;
      }
    }
    return best;
  } catch {
    return null;
  }
}

/**
 * Turn arbitrary UI/markdown text into speakable plain text: strips markup,
 * decodes the handful of entities this codebase emits, collapses whitespace,
 * drops control characters and caps the length at a sentence/word boundary.
 */
export function sanitizeVoiceText(text: unknown, maxChars: number = VOICE_LIMITS.maxChars): string {
  if (typeof text !== 'string') return '';
  const stripped = text
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const limit = Math.max(
    40,
    Math.floor(typeof maxChars === 'number' && Number.isFinite(maxChars) ? maxChars : VOICE_LIMITS.maxChars),
  );
  if (stripped.length <= limit) return stripped;
  const cut = stripped.slice(0, limit - 1);
  const boundary = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '), cut.lastIndexOf('; '));
  const safe = boundary >= Math.floor(limit * 0.5) ? cut.slice(0, boundary + 1) : cut.replace(/\s+\S*$/, '');
  return `${safe.trim()}…`;
}

/**
 * Split speakable text into browser-sized utterances, preferring sentence
 * boundaries, then word boundaries, never returning an empty or over-long
 * chunk for non-empty input.
 */
export function splitVoiceText(text: unknown, maxChars: number = VOICE_LIMITS.segmentChars): string[] {
  const clean = typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : '';
  if (!clean) return [];
  const limit = Math.max(
    8,
    Math.floor(typeof maxChars === 'number' && Number.isFinite(maxChars) ? maxChars : VOICE_LIMITS.segmentChars),
  );
  const sentences = clean.replace(/([.!?…]["'”’)\]]*)\s+/g, '$1\u0000').split('\u0000');
  const chunks: string[] = [];
  let buffer = '';
  const flush = (): void => {
    if (buffer.trim()) chunks.push(buffer.trim());
    buffer = '';
  };
  const addUnit = (unit: string): void => {
    const piece = unit.trim();
    if (!piece) return;
    if (piece.length > limit) {
      flush();
      let rest = piece;
      while (rest.length > limit) {
        let cut = rest.lastIndexOf(' ', limit);
        if (cut < Math.floor(limit * 0.4)) cut = limit;
        chunks.push(rest.slice(0, cut).trim());
        rest = rest.slice(cut).trim();
      }
      if (rest) buffer = rest;
      return;
    }
    if (!buffer) {
      buffer = piece;
    } else if (buffer.length + 1 + piece.length <= limit) {
      buffer = `${buffer} ${piece}`;
    } else {
      flush();
      buffer = piece;
    }
  };
  for (const sentence of sentences) addUnit(sentence);
  flush();
  return chunks.filter((chunk) => chunk.length > 0);
}

/** Rough spoken length of a line, used only to size the no-event watchdog. */
export function estimateSpeechMs(text: unknown, rate: unknown = 1): number {
  const source = typeof text === 'string' ? text : '';
  const safeRate =
    typeof rate === 'number' && Number.isFinite(rate) ? Math.min(2.5, Math.max(0.5, rate)) : 1;
  const ms = 600 + (source.length * 65) / safeRate;
  return Math.max(700, Math.min(30_000, Math.round(ms)));
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function clampInteger(value: unknown, min: number, max: number, fallback: number): number {
  return Math.round(clampNumber(value, min, max, fallback));
}

// ---------------------------------------------------------------------------
// Browser port types and default host (window is read lazily, never at import)
// ---------------------------------------------------------------------------

export interface UtterancePort {
  text: string;
  lang: string;
  voice: VoicePort | null;
  rate: number;
  pitch: number;
  volume: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event?: unknown) => void) | null;
}

export type UtteranceCtor = new (text: string) => UtterancePort;

export interface SpeechSynthesisPort {
  getVoices(): readonly VoicePort[];
  speak(utterance: UtterancePort): void;
  cancel(): void;
  readonly speaking?: boolean;
  readonly pending?: boolean;
  readonly paused?: boolean;
}

export interface VoiceServerRequest {
  readonly text: string;
  readonly speaker: VoiceSpeaker;
  readonly rate: number;
  readonly pitch: number;
  readonly lang: string;
}

/** A clip resolved by a caller-supplied server-TTS adapter. */
export interface VoiceServerClip {
  /** Same-origin or blob URL to a short audio clip. */
  readonly audioUrl?: string;
  /** Or raw audio bytes (mp3/wav/ogg) plus an optional MIME type. */
  readonly data?: ArrayBuffer | Uint8Array;
  readonly mimeType?: string;
}

/**
 * Optional server-TTS hook. `voiceEngine` never calls the network itself: the
 * caller registers an adapter (which may call `/api/tts` if the server gains
 * one) and the engine invokes `synthesize` only when a server path is chosen.
 */
export interface VoiceServerAdapter {
  readonly id: string;
  synthesize(request: VoiceServerRequest): Promise<VoiceServerClip | null | undefined>;
}

export interface ServerPlayback {
  /** Resolves true when the clip played to its end, false on playback failure. */
  done: Promise<boolean>;
  stop(): void;
}

/** Injectable host for tests; production uses the default browser host. */
export interface VoiceHost {
  synth(): SpeechSynthesisPort | null;
  utterance(): UtteranceCtor | null;
  setTimeout(fn: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
  playClip(clip: VoiceServerClip, volume: number): ServerPlayback | null;
}

function defaultPlayClip(clip: VoiceServerClip, volume: number): ServerPlayback | null {
  try {
    const scope = globalThis as unknown as {
      Audio?: new (src?: string) => HTMLAudioElement;
      URL?: typeof URL;
      Blob?: typeof Blob;
    };
    const AudioCtor = scope.Audio ?? (typeof window !== 'undefined' ? window.Audio : undefined);
    if (typeof AudioCtor !== 'function') return null;
    let url = typeof clip.audioUrl === 'string' ? clip.audioUrl : '';
    let revoke = false;
    if (!url && clip.data) {
      const UrlCtor = scope.URL;
      const BlobCtor = scope.Blob;
      if (!UrlCtor || typeof UrlCtor.createObjectURL !== 'function' || typeof BlobCtor !== 'function') return null;
      const bytes = clip.data instanceof Uint8Array ? clip.data : new Uint8Array(clip.data);
      const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
      url = UrlCtor.createObjectURL(new BlobCtor([buffer], { type: clip.mimeType ?? 'audio/mpeg' }));
      revoke = true;
    }
    if (!url) return null;
    const element = new AudioCtor(url);
    element.volume = clampNumber(volume, 0, 1, 1);
    let settled = false;
    let resolveDone: (ok: boolean) => void = () => {};
    const done = new Promise<boolean>((resolve) => {
      resolveDone = resolve;
    });
    const finish = (ok: boolean): void => {
      if (settled) return;
      settled = true;
      try {
        element.onended = null;
        element.onerror = null;
      } catch {
        // leaving the handlers attached is harmless
      }
      if (revoke) {
        try {
          scope.URL?.revokeObjectURL(url);
        } catch {
          // ignore
        }
      }
      resolveDone(ok);
    };
    element.onended = () => finish(true);
    element.onerror = () => finish(false);
    try {
      const played = element.play();
      if (played && typeof played.catch === 'function') played.catch(() => finish(false));
    } catch {
      finish(false);
    }
    return {
      done,
      stop: () => {
        try {
          element.pause();
        } catch {
          // ignore
        }
        finish(false);
      },
    };
  } catch {
    return null;
  }
}

function createDefaultVoiceHost(): VoiceHost {
  return {
    synth: () => {
      try {
        if (typeof window === 'undefined') return null;
        const candidate = (window as unknown as { speechSynthesis?: SpeechSynthesisPort }).speechSynthesis;
        return candidate && typeof candidate === 'object' ? candidate : null;
      } catch {
        return null;
      }
    },
    utterance: () => {
      try {
        if (typeof window === 'undefined') return null;
        const ctor = (window as unknown as { SpeechSynthesisUtterance?: UtteranceCtor }).SpeechSynthesisUtterance;
        return typeof ctor === 'function' ? ctor : null;
      } catch {
        return null;
      }
    },
    setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms),
    clearTimeout: (handle) => globalThis.clearTimeout(handle as ReturnType<typeof setTimeout>),
    playClip: defaultPlayClip,
  };
}

// ---------------------------------------------------------------------------
// Director: casting + queue + interrupt/priority + mute + diagnostics
// ---------------------------------------------------------------------------

export type VoiceCounterKey =
  | 'spoken'
  | 'completed'
  | 'interrupted'
  | 'dropped'
  | 'deduped'
  | 'unavailable'
  | 'errors'
  | 'timeouts'
  | 'serverCalls'
  | 'serverFailures';

export type VoiceCounters = Readonly<Record<VoiceCounterKey, number>>;

export interface VoiceSpeakOptions {
  /** Casting id or character alias; defaults to narrator. */
  speaker?: VoiceSpeaker | string;
  /** Queue order: low < normal < high < interrupt. Defaults to normal. */
  priority?: VoicePriority | string;
  /** Shorthand for priority 'interrupt' — cancels current speech and the queue. */
  interrupt?: boolean;
  /** Skip a line whose key is already queued or speaking (defaults to its text). */
  dedupeKey?: string;
  /** Called once when the first utterance of the line starts. */
  onStart?: () => void;
  /** Called once when the line leaves the engine; `completed` is false if cut. */
  onEnd?: (completed: boolean) => void;
  /** 0..1 multiplier on the casting volume (quiet narration, etc.). */
  volumeScale?: number;
  /** Try the registered server-TTS adapter first; browser speech is the fallback. */
  preferServer?: boolean;
  /** Override the casting's pauseAfterMs for this line (0 = next line immediately). */
  gapAfterMs?: number;
}

export interface VoiceDiagnostics {
  /** `window.speechSynthesis` and `SpeechSynthesisUtterance` are both present. */
  readonly supported: boolean;
  readonly muted: boolean;
  readonly speaking: boolean;
  readonly queueLength: number;
  readonly currentSpeaker: VoiceSpeaker | null;
  readonly currentText: string;
  readonly voiceCount: number;
  /** The voice `pickVoice` would use per speaker right now (name or null). */
  readonly selectedVoices: Readonly<Record<VoiceSpeaker, string | null>>;
  readonly serverAdapter: string | null;
  readonly preferServer: boolean;
  readonly counters: VoiceCounters;
  readonly lastError: string | null;
}

export interface VoiceDirectorConfig {
  /** Partial host override (tests); missing fields come from the browser host. */
  host?: Partial<VoiceHost>;
  maxQueue?: number;
  maxChars?: number;
  segmentChars?: number;
  /** Fixed watchdog for every segment (tests); otherwise sized per line. */
  watchdogMs?: number;
}

interface QueueItem {
  readonly id: number;
  readonly speaker: VoiceSpeaker;
  readonly segments: readonly string[];
  segmentIndex: number;
  readonly priority: number;
  readonly key: string;
  readonly gapAfterMs: number;
  readonly volumeScale: number;
  useServer: boolean;
  browserTried: boolean;
  serverTried: boolean;
  started: boolean;
  settled: boolean;
  readonly onStart?: () => void;
  readonly onEnd?: (completed: boolean) => void;
}

function freshCounters(): VoiceCounters {
  return {
    spoken: 0,
    completed: 0,
    interrupted: 0,
    dropped: 0,
    deduped: 0,
    unavailable: 0,
    errors: 0,
    timeouts: 0,
    serverCalls: 0,
    serverFailures: 0,
  };
}

export class VoiceDirector {
  private readonly host: VoiceHost;
  private readonly limits: {
    maxQueue: number;
    maxChars: number;
    segmentChars: number;
    watchdogMs: number | null;
  };
  private queue: QueueItem[] = [];
  private current: QueueItem | null = null;
  private currentUtterance: UtterancePort | null = null;
  private gapTimer: unknown = null;
  private watchdogTimer: unknown = null;
  private serverPlayback: ServerPlayback | null = null;
  private serverAdapter: VoiceServerAdapter | null = null;
  private preferServer = false;
  /** Increments on every server attempt; stale adapter promises compare against it. */
  private serverAttempt = 0;
  private seq = 0;
  private counters: {
    spoken: number;
    completed: number;
    interrupted: number;
    dropped: number;
    deduped: number;
    unavailable: number;
    errors: number;
    timeouts: number;
    serverCalls: number;
    serverFailures: number;
  } = freshCounters();
  private lastError: string | null = null;

  constructor(config: VoiceDirectorConfig = {}) {
    this.host = { ...createDefaultVoiceHost(), ...(config.host ?? {}) };
    this.limits = {
      maxQueue: clampInteger(config.maxQueue, 1, 32, VOICE_LIMITS.maxQueue),
      maxChars: clampInteger(config.maxChars, 80, 4000, VOICE_LIMITS.maxChars),
      segmentChars: clampInteger(config.segmentChars, 40, 600, VOICE_LIMITS.segmentChars),
      watchdogMs:
        typeof config.watchdogMs === 'number' && Number.isFinite(config.watchdogMs) && config.watchdogMs >= 1
          ? Math.round(config.watchdogMs)
          : null,
    };
  }

  // --- capability / state ---------------------------------------------------

  public isSupported(): boolean {
    try {
      return Boolean(this.host.synth() && this.host.utterance());
    } catch {
      return false;
    }
  }

  public isSpeaking(): boolean {
    return this.current !== null;
  }

  public isMuted(): boolean {
    return audioEngine.isMuted();
  }

  public getQueueLength(): number {
    return this.queue.length;
  }

  /** Installed voices, defensively copied for a settings/debug panel. */
  public getInstalledVoices(): VoicePort[] {
    try {
      const synth = this.host.synth();
      if (!synth) return [];
      const raw = synth.getVoices();
      if (!Array.isArray(raw)) return [];
      const out: VoicePort[] = [];
      for (const entry of raw) {
        if (!entry || typeof entry !== 'object') continue;
        const voice = entry as VoicePort;
        out.push({
          name: typeof voice.name === 'string' ? voice.name : '',
          lang: typeof voice.lang === 'string' ? voice.lang : '',
          voiceURI: typeof voice.voiceURI === 'string' ? voice.voiceURI : '',
          localService: voice.localService === true,
          default: voice.default === true,
        });
      }
      return out;
    } catch {
      return [];
    }
  }

  public getDiagnostics(): VoiceDiagnostics {
    let supported = false;
    let voices: VoicePort[] = [];
    try {
      const synth = this.host.synth();
      const Utter = this.host.utterance();
      supported = Boolean(synth && Utter);
      if (synth) {
        try {
          const raw = synth.getVoices();
          if (Array.isArray(raw)) voices = raw.filter((v): v is VoicePort => Boolean(v) && typeof v === 'object');
        } catch {
          voices = [];
        }
      }
    } catch {
      supported = false;
    }
    const selectedVoices = {} as Record<VoiceSpeaker, string | null>;
    for (const speaker of VOICE_SPEAKERS) {
      const picked = voices.length > 0 ? pickVoice(voices, VOICE_CASTINGS[speaker]) : null;
      selectedVoices[speaker] = picked ? picked.name || picked.voiceURI || 'unnamed' : null;
    }
    return {
      supported,
      muted: audioEngine.isMuted(),
      speaking: this.current !== null,
      queueLength: this.queue.length,
      currentSpeaker: this.current?.speaker ?? null,
      currentText: this.current ? this.current.segments[this.current.segmentIndex] ?? '' : '',
      voiceCount: voices.length,
      selectedVoices,
      serverAdapter: this.serverAdapter?.id ?? null,
      preferServer: this.preferServer,
      counters: { ...this.counters },
      lastError: this.lastError,
    };
  }

  // --- server adapter hook ---------------------------------------------------

  public setServerAdapter(adapter: VoiceServerAdapter | null): void {
    if (
      adapter &&
      typeof adapter === 'object' &&
      typeof adapter.synthesize === 'function' &&
      typeof adapter.id === 'string' &&
      adapter.id.length > 0
    ) {
      this.serverAdapter = adapter;
    } else {
      this.serverAdapter = null;
    }
  }

  public getServerAdapterId(): string | null {
    return this.serverAdapter?.id ?? null;
  }

  public setServerPreference(prefer: boolean): void {
    this.preferServer = prefer === true;
  }

  // --- user-gesture priming --------------------------------------------------

  /**
   * Speak a silent throw-away syllable inside a user gesture so mobile browsers
   * allow the real lines that follow. Returns false when unsupported/muted or
   * when something is already speaking. Cheap and safe to call repeatedly.
   */
  public unlock(): boolean {
    try {
      if (audioEngine.isMuted() || this.current) return false;
      const synth = this.host.synth();
      const Utter = this.host.utterance();
      if (!synth || !Utter) return false;
      const utterance = new Utter('.');
      utterance.text = '.';
      utterance.lang = VOICE_DEFAULT_LANG;
      utterance.rate = 2;
      utterance.pitch = 1;
      utterance.volume = 0.0001;
      utterance.onstart = null;
      utterance.onend = null;
      utterance.onerror = null;
      synth.speak(utterance);
      return true;
    } catch {
      return false;
    }
  }

  // --- queue API -------------------------------------------------------------

  /**
   * Queue a line. Returns true when accepted (now speaking or waiting), false
   * for empty/muted/unsupported/duplicate/rejected lines. Never throws.
   */
  public speak(text: unknown, options: VoiceSpeakOptions = {}): boolean {
    try {
      const opts: VoiceSpeakOptions = options && typeof options === 'object' ? options : {};
      if (audioEngine.isMuted()) {
        this.counters.unavailable += 1;
        return false;
      }
      const speaker = normalizeVoiceSpeaker(opts.speaker);
      const casting = VOICE_CASTINGS[speaker];
      const spokenText = sanitizeVoiceText(text, this.limits.maxChars);
      if (!spokenText) return false;
      const segments = splitVoiceText(spokenText, this.limits.segmentChars);
      if (segments.length === 0) return false;

      const priorityName: VoicePriority = opts.interrupt === true ? 'interrupt' : normalizeVoicePriority(opts.priority);
      const priority = VOICE_PRIORITY[priorityName];
      const key = (typeof opts.dedupeKey === 'string' && opts.dedupeKey.trim()) || `text:${spokenText}`;

      const browserReady = this.isSupported();
      const adapter = this.serverAdapter;
      if (!browserReady && !adapter) {
        this.counters.unavailable += 1;
        return false;
      }
      const serverFirst = Boolean(adapter) && (opts.preferServer === true || this.preferServer || !browserReady);

      if (this.hasKey(key)) {
        this.counters.deduped += 1;
        return false;
      }
      if (priorityName === 'interrupt') this.cancelActive(true);

      const item: QueueItem = {
        id: (this.seq += 1),
        speaker,
        segments,
        segmentIndex: 0,
        priority,
        key,
        gapAfterMs:
          typeof opts.gapAfterMs === 'number' && Number.isFinite(opts.gapAfterMs)
            ? Math.min(10_000, Math.max(0, opts.gapAfterMs))
            : casting.pauseAfterMs,
        volumeScale: clampNumber(opts.volumeScale, 0, 1, 1),
        useServer: serverFirst,
        browserTried: !serverFirst,
        serverTried: serverFirst,
        started: false,
        settled: false,
        onStart: typeof opts.onStart === 'function' ? opts.onStart : undefined,
        onEnd: typeof opts.onEnd === 'function' ? opts.onEnd : undefined,
      };

      const admitted = this.admit(item);
      if (!admitted) {
        this.counters.dropped += 1;
        return false;
      }
      this.pump();
      return true;
    } catch {
      this.counters.errors += 1;
      return false;
    }
  }

  /** Cancel the current line and clear the queue; never throws. */
  public stop(): void {
    try {
      this.cancelActive(true);
    } catch {
      // never throw into UI/unmount handlers
    }
  }

  // --- internals --------------------------------------------------------------

  private hasKey(key: string): boolean {
    if (this.current && this.current.key === key) return true;
    for (const item of this.queue) if (item.key === key) return true;
    return false;
  }

  private admit(item: QueueItem): boolean {
    const max = this.limits.maxQueue;
    if (this.queue.length < max) {
      this.insert(item);
      return true;
    }
    let lowestIndex = -1;
    for (let i = 0; i < this.queue.length; i += 1) {
      if (lowestIndex === -1 || this.queue[i].priority < this.queue[lowestIndex].priority) lowestIndex = i;
    }
    const lowest = this.queue[lowestIndex];
    if (lowest && item.priority > lowest.priority) {
      this.queue.splice(lowestIndex, 1);
      this.counters.dropped += 1;
      this.settle(lowest, false);
      this.insert(item);
      return true;
    }
    return false;
  }

  private insert(item: QueueItem): void {
    let index = this.queue.length;
    for (let i = 0; i < this.queue.length; i += 1) {
      if (this.queue[i].priority < item.priority) {
        index = i;
        break;
      }
    }
    this.queue.splice(index, 0, item);
  }

  private settle(item: QueueItem, completed: boolean): void {
    if (item.settled) return;
    item.settled = true;
    try {
      item.onEnd?.(completed);
    } catch {
      // a broken listener must never break the queue
    }
  }

  private clearGapTimer(): void {
    if (this.gapTimer !== null) {
      try {
        this.host.clearTimeout(this.gapTimer);
      } catch {
        // ignore
      }
      this.gapTimer = null;
    }
  }

  private clearWatchdog(): void {
    if (this.watchdogTimer !== null) {
      try {
        this.host.clearTimeout(this.watchdogTimer);
      } catch {
        // ignore
      }
      this.watchdogTimer = null;
    }
  }

  private armWatchdog(item: QueueItem, ms: number, onTimeout: () => void): void {
    this.clearWatchdog();
    const delay = Math.max(1, Math.round(Number.isFinite(ms) ? ms : VOICE_LIMITS.watchdogMinMs));
    this.watchdogTimer = this.host.setTimeout(() => {
      this.watchdogTimer = null;
      if (this.current !== item) return;
      try {
        onTimeout();
      } catch {
        // ignore
      }
    }, delay);
  }

  private watchdogFor(item: QueueItem, text: string): number {
    if (this.limits.watchdogMs !== null) return this.limits.watchdogMs;
    const casting = VOICE_CASTINGS[item.speaker];
    const estimate = estimateSpeechMs(text, casting.rate);
    return Math.min(VOICE_LIMITS.watchdogMaxMs, Math.max(VOICE_LIMITS.watchdogMinMs, estimate * 2 + VOICE_LIMITS.watchdogGraceMs));
  }

  /** Cancel what is speaking, clear the queue, settle every line. */
  private cancelActive(countInterrupted: boolean): void {
    this.clearGapTimer();
    this.clearWatchdog();
    const current = this.current;
    const queued = this.queue;
    const utterance = this.currentUtterance;
    const playback = this.serverPlayback;
    this.current = null;
    this.queue = [];
    this.currentUtterance = null;
    this.serverPlayback = null;
    if (utterance) this.detachUtterance(utterance);
    if (playback) {
      try {
        playback.stop();
      } catch {
        // ignore
      }
    }
    try {
      this.host.synth()?.cancel();
    } catch {
      // ignore
    }
    if (current) {
      if (countInterrupted) this.counters.interrupted += 1;
      this.settle(current, false);
    }
    for (const item of queued) {
      if (countInterrupted) this.counters.interrupted += 1;
      this.settle(item, false);
    }
  }

  private detachUtterance(utterance: UtterancePort): void {
    try {
      utterance.onstart = null;
      utterance.onend = null;
      utterance.onerror = null;
    } catch {
      // ignore
    }
  }

  private pump(): void {
    try {
      if (this.current || this.gapTimer !== null) return;
      if (audioEngine.isMuted()) return;
      if (this.queue.length === 0) return;
      const item = this.queue.shift();
      if (!item) return;
      this.current = item;
      item.segmentIndex = 0;
      if (item.useServer) this.startServer(item);
      else this.startBrowserSegment(item);
    } catch {
      this.counters.errors += 1;
    }
  }

  private handleStart(item: QueueItem): void {
    if (this.current !== item || item.started) return;
    item.started = true;
    try {
      item.onStart?.();
    } catch {
      // ignore
    }
  }

  private startBrowserSegment(item: QueueItem): void {
    const synth = this.host.synth();
    const Utter = this.host.utterance();
    if (!synth || !Utter) {
      this.lineUnavailable(item, 'browser speech became unavailable');
      return;
    }
    const casting = VOICE_CASTINGS[item.speaker];
    const text = item.segments[item.segmentIndex] ?? '';
    let utterance: UtterancePort;
    try {
      utterance = new Utter(text);
      utterance.text = text;
      utterance.lang = casting.lang;
      let voices: readonly VoicePort[] = [];
      try {
        const raw = synth.getVoices();
        if (Array.isArray(raw)) voices = raw;
      } catch {
        voices = [];
      }
      const voice = pickVoice(voices, casting);
      if (voice) utterance.voice = voice;
      utterance.rate = casting.rate;
      utterance.pitch = casting.pitch;
      utterance.volume = clampNumber(casting.volume * item.volumeScale, 0, 1, casting.volume);
      utterance.onstart = () => this.handleStart(item);
      utterance.onend = () => this.handleBrowserEnd(item, utterance);
      utterance.onerror = (event) => this.handleBrowserError(item, utterance, event);
    } catch {
      this.lineUnavailable(item, 'could not construct browser utterance');
      return;
    }
    this.currentUtterance = utterance;
    this.counters.spoken += 1;
    this.armWatchdog(item, this.watchdogFor(item, text), () => {
      if (this.current !== item || this.currentUtterance !== utterance) return;
      this.counters.timeouts += 1;
      this.lastError = 'watchdog: browser speech ended without an event';
      this.handleBrowserEnd(item, utterance);
    });
    try {
      synth.speak(utterance);
    } catch {
      this.clearWatchdog();
      this.currentUtterance = null;
      this.detachUtterance(utterance);
      this.tryServerFallback(item, 'browser speak threw');
    }
  }

  private handleBrowserEnd(item: QueueItem, utterance: UtterancePort): void {
    if (this.current !== item || this.currentUtterance !== utterance) return;
    this.clearWatchdog();
    this.currentUtterance = null;
    this.detachUtterance(utterance);
    if (item.segmentIndex + 1 < item.segments.length) {
      item.segmentIndex += 1;
      this.startBrowserSegment(item);
      return;
    }
    this.finishItem(item, true);
  }

  private handleBrowserError(item: QueueItem, utterance: UtterancePort, event?: unknown): void {
    if (this.current !== item || this.currentUtterance !== utterance) return;
    const code =
      event && typeof event === 'object' && typeof (event as { error?: unknown }).error === 'string'
        ? (event as { error: string }).error
        : 'synthesis-failed';
    this.clearWatchdog();
    this.currentUtterance = null;
    this.detachUtterance(utterance);
    this.counters.errors += 1;
    this.lastError = code;
    this.tryServerFallback(item, code);
  }

  private tryServerFallback(item: QueueItem, reason: string): void {
    if (this.current !== item) return;
    if (!item.serverTried && this.serverAdapter) {
      item.serverTried = true;
      item.useServer = true;
      item.segmentIndex = 0;
      this.startServer(item);
      return;
    }
    this.lastError = reason;
    this.finishItem(item, false);
  }

  private lineUnavailable(item: QueueItem, message: string): void {
    if (this.current !== item) return;
    this.counters.errors += 1;
    this.lastError = message;
    this.clearWatchdog();
    this.currentUtterance = null;
    this.tryServerFallback(item, message);
  }

  private startServer(item: QueueItem): void {
    const adapter = this.serverAdapter;
    if (!adapter) {
      this.serverFailed(item, 'no server adapter');
      return;
    }
    const casting = VOICE_CASTINGS[item.speaker];
    this.counters.serverCalls += 1;
    const attempt = (this.serverAttempt += 1);
    const request: VoiceServerRequest = {
      text: item.segments.join(' '),
      speaker: item.speaker,
      rate: casting.rate,
      pitch: casting.pitch,
      lang: casting.lang,
    };
    let pending: Promise<VoiceServerClip | null | undefined>;
    try {
      pending = Promise.resolve(adapter.synthesize(request));
    } catch {
      this.serverFailed(item, 'server adapter threw');
      return;
    }
    this.armWatchdog(item, this.watchdogFor(item, request.text), () => {
      if (this.current !== item || !item.useServer || this.serverAttempt !== attempt) return;
      this.counters.timeouts += 1;
      this.serverFailed(item, 'server watchdog: no clip resolved');
    });
    pending
      .then((clip) => {
        if (this.current !== item || !item.useServer || this.serverAttempt !== attempt) return;
        if (!clip || typeof clip !== 'object') {
          this.serverFailed(item, 'server returned no clip');
          return;
        }
        let playback: ServerPlayback | null = null;
        try {
          playback = this.host.playClip(clip, clampNumber(casting.volume * item.volumeScale, 0, 1, casting.volume));
        } catch {
          playback = null;
        }
        if (!playback) {
          this.serverFailed(item, 'server clip playback unavailable');
          return;
        }
        this.serverPlayback = playback;
        this.handleStart(item);
        playback.done
          .then((ok) => {
            if (this.current !== item || this.serverPlayback !== playback || this.serverAttempt !== attempt) return;
            this.clearWatchdog();
            this.serverPlayback = null;
            if (ok) this.finishItem(item, true);
            else this.serverFailed(item, 'server clip failed to play');
          })
          .catch(() => {
            if (this.current === item && item.useServer && this.serverAttempt === attempt) {
              this.serverFailed(item, 'server clip failed to play');
            }
          });
      })
      .catch(() => {
        if (this.current === item && item.useServer && this.serverAttempt === attempt) {
          this.serverFailed(item, 'server adapter rejected');
        }
      });
  }

  private serverFailed(item: QueueItem, message: string): void {
    if (this.current !== item) return;
    this.counters.serverFailures += 1;
    this.lastError = message;
    this.clearWatchdog();
    this.serverPlayback = null;
    if (!item.browserTried && this.isSupported()) {
      item.browserTried = true;
      item.useServer = false;
      item.segmentIndex = 0;
      this.startBrowserSegment(item);
      return;
    }
    this.finishItem(item, false);
  }

  private finishItem(item: QueueItem, completed: boolean): void {
    if (this.current !== item) return;
    this.clearWatchdog();
    this.clearGapTimer();
    this.current = null;
    this.currentUtterance = null;
    this.serverPlayback = null;
    if (completed) this.counters.completed += 1;
    if (this.queue.length > 0 && !audioEngine.isMuted()) {
      const gap = Math.max(0, Math.min(10_000, item.gapAfterMs));
      this.gapTimer = this.host.setTimeout(() => {
        this.gapTimer = null;
        this.pump();
      }, gap);
    }
    this.settle(item, completed);
  }
}

// ---------------------------------------------------------------------------
// Singleton facade, diagnostics and audioEngine mute integration
// ---------------------------------------------------------------------------

export const voiceEngine = new VoiceDirector();

/** Read-only snapshot for the lead's debug panel / tests. Never throws. */
export function getVoiceDiagnostics(): VoiceDiagnostics {
  try {
    return voiceEngine.getDiagnostics();
  } catch {
    return {
      supported: false,
      muted: false,
      speaking: false,
      queueLength: 0,
      currentSpeaker: null,
      currentText: '',
      voiceCount: 0,
      selectedVoices: {
        examinator: null,
        markus: null,
        medicus: null,
        imperator: null,
        praeco: null,
        libitinarius: null,
        veteran: null,
        narrator: null,
      },
      serverAdapter: null,
      preferServer: false,
      counters: freshCounters(),
      lastError: null,
    };
  }
}

/** Installed browser voices ([] when unsupported). For a future voice picker. */
export function getInstalledVoices(): VoicePort[] {
  try {
    return voiceEngine.getInstalledVoices();
  } catch {
    return [];
  }
}

// The global mute (M key / header button) owns the single source of truth in
// `audioEngine`; speak() also checks it directly. Cancelling here makes the
// mute immediate for a line that is already speaking.
try {
  audioEngine.onMuteChange((muted) => {
    if (muted) voiceEngine.stop();
  });
} catch {
  // audioEngine without listener support: speak() still refuses while muted.
}

export default voiceEngine;
