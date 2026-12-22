// Layered, evolving procedural ambient score (Web Audio) for Lex Atlantis: Imperium.
// A continuous director that adapts its mood to the current theater instead of
// looping a single short jingle. Guarded for non-browser environments.

import { audioEngine } from './audio';

export type MusicMood =
  | 'title'
  | 'polity'
  | 'wartable'
  | 'combat'
  | 'council'
  | 'codex'
  | 'world3d'
  | 'armory'
  | 'skills';

export interface MoodConfig {
  name: string;
  rootMidi: number; // MIDI note of the tonic (low)
  scale: number[]; // semitone offsets from the tonic
  tempoBpm: number;
  layers: {
    pad: number; // 0..1 sustained organ/strings bed
    choir: number; // 0..1 slow vocal swell
    harp: number; // 0..1 melodic arpeggio
    drums: number; // 0..1 taiko pulse
    bell: number; // 0..1 occasional bell accent
  };
  percussionPattern: number[]; // 1 = hit on that 8th-note step
  /** 0..1 hostile crowd / iron ambience bed (world and battle moods). */
  ambience?: number;
}

// Scales (semitones from tonic).
const AEOLIAN = [0, 2, 3, 5, 7, 8, 10];
const DORIAN = [0, 2, 3, 5, 7, 9, 10];
const PHRYGIAN = [0, 1, 3, 5, 7, 8, 10];

export const MUSIC_MOODS: Record<MusicMood, MoodConfig> = {
  title: {
    name: 'Exordium',
    rootMidi: 33,
    scale: PHRYGIAN,
    tempoBpm: 44,
    layers: { pad: 0.5, choir: 0.3, harp: 0.25, drums: 0.1, bell: 0.3 },
    percussionPattern: [1, 0, 0, 0, 0, 0, 0, 0],
  },
  polity: {
    name: 'Civitas',
    rootMidi: 36,
    scale: AEOLIAN,
    tempoBpm: 54,
    layers: { pad: 0.55, choir: 0.45, harp: 0.35, drums: 0.15, bell: 0.2 },
    percussionPattern: [1, 0, 0, 0, 1, 0, 0, 0],
  },
  wartable: {
    name: 'Bellum',
    rootMidi: 38,
    scale: DORIAN,
    tempoBpm: 66,
    layers: { pad: 0.5, choir: 0.25, harp: 0.2, drums: 0.55, bell: 0.1 },
    percussionPattern: [1, 0, 1, 0, 1, 0, 1, 1],
  },
  combat: {
    name: 'Cruor',
    rootMidi: 40,
    scale: PHRYGIAN,
    tempoBpm: 92,
    layers: { pad: 0.45, choir: 0.15, harp: 0.1, drums: 0.9, bell: 0.05 },
    percussionPattern: [1, 0, 1, 1, 1, 0, 1, 1],
    ambience: 0.28,
  },
  council: {
    name: 'Concilium',
    rootMidi: 41,
    scale: AEOLIAN,
    tempoBpm: 58,
    layers: { pad: 0.6, choir: 0.55, harp: 0.2, drums: 0.1, bell: 0.35 },
    percussionPattern: [1, 0, 0, 0, 0, 0, 0, 0],
  },
  codex: {
    name: 'Arcana',
    rootMidi: 43,
    scale: DORIAN,
    tempoBpm: 50,
    layers: { pad: 0.45, choir: 0.25, harp: 0.55, drums: 0.05, bell: 0.4 },
    percussionPattern: [1, 0, 0, 0, 0, 0, 0, 0],
  },
  world3d: {
    name: 'Vigil of Ash',
    rootMidi: 37,
    scale: PHRYGIAN,
    tempoBpm: 62,
    layers: { pad: 0.58, choir: 0.55, harp: 0.12, drums: 0.42, bell: 0.35 },
    percussionPattern: [1, 0, 1, 1, 0, 1, 1, 0],
    ambience: 0.34,
  },
  armory: {
    name: 'Ferraria',
    rootMidi: 38,
    scale: PHRYGIAN,
    tempoBpm: 62,
    layers: { pad: 0.45, choir: 0.2, harp: 0.2, drums: 0.4, bell: 0.15 },
    percussionPattern: [1, 0, 1, 0, 0, 0, 1, 0],
  },
  skills: {
    name: 'Discipulus',
    rootMidi: 39,
    scale: DORIAN,
    tempoBpm: 58,
    layers: { pad: 0.45, choir: 0.3, harp: 0.35, drums: 0.15, bell: 0.2 },
    percussionPattern: [1, 0, 0, 0, 0, 0, 0, 0],
  },
};

/**
 * Four-bar chord cycles for the two hostile moods. Offsets are semitones from
 * the mood root: world3d is C# Phrygian i(add ♭2) → ♭II → i → ♭vii→i; combat is
 * E Phrygian i → ♭II → ♭vii → i. Other moods keep the original root/third/fifth
 * triad from their own scale.
 */
export const MOOD_CHORD_PROGRESSIONS: Partial<Record<MusicMood, number[][]>> = {
  world3d: [
    [0, 1, 7, 12],
    [1, 5, 8, 13],
    [0, 3, 7, 12],
    [10, 13, 17, 22],
  ],
  combat: [
    [0, 3, 7],
    [1, 5, 8],
    [10, 13, 17],
    [0, 3, 7],
  ],
};

export function getMoodConfig(mood: MusicMood): MoodConfig {
  return MUSIC_MOODS[mood] ?? MUSIC_MOODS.polity;
}

/** MIDI note number → frequency in Hz. */
export function noteToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** Deterministic PRNG so patterns are reproducible in tests yet varied in play. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A deterministic melodic contour (scale indices) of the given length. */
export function buildPattern(seed: number, scaleLength: number, length: number): number[] {
  const rand = mulberry32(seed);
  const notes: number[] = [];
  for (let i = 0; i < length; i += 1) {
    notes.push(Math.floor(rand() * scaleLength));
  }
  return notes;
}

export class AmbientMusicDirector {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private padBus: GainNode | null = null;
  private muted = false;
  private started = false;
  private mood: MusicMood = 'title';
  private nextStepTime = 0;
  private stepIndex = 0;
  private timer: ReturnType<typeof setInterval> | null = null;
  private seed = 7;
  private noiseBuffer: AudioBuffer | null = null;
  private barIndex = 0;
  // Score ducking: a 0..1 multiplier on the 0.55 master, self-restored after
  // the hold. Requests arrive from audioEngine.duckMusic (battle call, verdict,
  // whisper, arena horns / crowd).
  private duckLevel = 1;
  private duckUntil = 0;
  private duckReleaseMs = 550;
  private duckTimer: ReturnType<typeof setTimeout> | null = null;

  public start(): void {
    if (typeof window === 'undefined') return;
    if (this.started) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.55;
    this.master.connect(this.ctx.destination);

    this.padBus = this.ctx.createGain();
    this.padBus.gain.value = 1.0;
    this.padBus.connect(this.master);

    // A gentle reverb-ish send via a short feedback delay.
    const delay = this.ctx.createDelay(0.6);
    delay.delayTime.value = 0.32;
    const feedback = this.ctx.createGain();
    feedback.gain.value = 0.28;
    const wet = this.ctx.createGain();
    wet.gain.value = 0.4;
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wet);
    wet.connect(this.master);
    // Route the pad bus through the Basilica feedback-delay bus as well, so the
    // documented stone-resonance tail is actually audible (dry + wet paths).
    this.padBus.connect(delay);

    this.started = true;
    this.nextStepTime = this.ctx.currentTime + 0.2;
    this.barIndex = 0;
    this.duckLevel = 1;
    this.duckUntil = 0;
    this.clearDuckTimer();
    this.timer = setInterval(() => this.scheduler(), 90);
    this.scheduler();
  }

  public stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.clearDuckTimer();
    this.duckLevel = 1;
    this.duckUntil = 0;
    this.started = false;
    this.master?.disconnect();
    this.ctx?.close().catch(() => {});
    this.ctx = null;
    this.master = null;
    this.padBus = null;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.55 * this.duckLevel, this.ctx.currentTime, 0.15);
    }
  }

  /**
   * Briefly dip the score under a signature stinger. `level` is a 0..1
   * multiplier on the 0.55 master, held for `holdMs`, then restored over
   * `releaseMs`. Overlapping requests keep the deepest level and extend the
   * hold; a pending restore is cancelled/re-armed. Safe while stopped or
   * muted; the next setMuted(false) respects the active duck.
   */
  public duck(level: number = 0.35, holdMs: number = 800, releaseMs: number = 550): void {
    if (!this.master || !this.ctx || this.muted) return;
    const safeLevel = Number.isFinite(level) ? Math.min(1, Math.max(0.05, level)) : 0.35;
    const safeHold = Number.isFinite(holdMs) ? Math.min(6000, Math.max(40, holdMs)) : 800;
    const safeRelease = Number.isFinite(releaseMs) ? Math.min(4000, Math.max(40, releaseMs)) : 550;
    this.duckLevel = Math.min(this.duckLevel, safeLevel);
    try {
      this.master.gain.setTargetAtTime(0.55 * this.duckLevel, this.ctx.currentTime, 0.06);
    } catch {
      this.master.gain.value = 0.55 * this.duckLevel;
    }
    const until = Date.now() + safeHold;
    if (until >= this.duckUntil) {
      this.duckUntil = until;
      this.duckReleaseMs = safeRelease;
      this.scheduleDuckRestore(safeHold);
    }
  }

  /**
   * Lift an active signature duck immediately and cancel its pending restore.
   * The Deed chamber calls this only when the player deliberately closes the
   * Ledger (Close button or Escape), never from effect cleanup.
   */
  public releaseDuck(): void {
    this.clearDuckTimer();
    this.duckLevel = 1;
    this.duckUntil = 0;
    this.duckReleaseMs = 550;
    if (!this.master || !this.ctx || this.muted) return;
    try {
      this.master.gain.setTargetAtTime(0.55, this.ctx.currentTime, 0.08);
    } catch {
      this.master.gain.value = 0.55;
    }
  }

  private clearDuckTimer(): void {
    if (this.duckTimer) clearTimeout(this.duckTimer);
    this.duckTimer = null;
  }

  private scheduleDuckRestore(delayMs: number): void {
    this.clearDuckTimer();
    const timer = setTimeout(() => {
      this.duckTimer = null;
      this.duckLevel = 1;
      this.duckUntil = 0;
      if (!this.master || !this.ctx || this.muted) return;
      try {
        this.master.gain.setTargetAtTime(0.55, this.ctx.currentTime, Math.max(0.03, this.duckReleaseMs / 3000));
      } catch {
        this.master.gain.value = 0.55;
      }
    }, delayMs);
    const maybeUnref = timer as unknown as { unref?: () => void };
    if (typeof maybeUnref.unref === 'function') maybeUnref.unref();
    this.duckTimer = timer;
  }

  public setMood(mood: MusicMood): void {
    if (this.mood === mood) return;
    this.mood = mood;
    // Vary the melodic seed per mood change for an evolving feel.
    this.seed = mulberry32(this.seed ^ mood.length * 1013)() * 100000;
    this.stepIndex = 0;
    this.barIndex = 0;
  }

  private scheduler(): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    // A tab stall must never schedule a pile of notes in the past.
    if (this.nextStepTime < ctx.currentTime - 0.05) {
      this.nextStepTime = ctx.currentTime + 0.06;
      this.stepIndex = 0;
      this.barIndex = 0;
    }
    const lookahead = 0.35;
    while (this.nextStepTime < ctx.currentTime + lookahead) {
      this.scheduleStep(this.stepIndex, this.nextStepTime);
      const cfg = getMoodConfig(this.mood);
      const stepDur = 60 / cfg.tempoBpm / 2; // 8th notes
      this.nextStepTime += stepDur;
      this.stepIndex = (this.stepIndex + 1) % 8;
    }
  }

  private scheduleStep(step: number, time: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const cfg = getMoodConfig(this.mood);
    const scale = cfg.scale;
    const rand = mulberry32(this.seed + Math.floor(time * 1000));

    // Pad chord every 8 steps (once per bar): world3d / combat cycle four
    // bars (Phrygian ♭2 included); the other moods keep their root/third/fifth.
    if (step === 0 && cfg.layers.pad > 0.02) {
      const progression = MOOD_CHORD_PROGRESSIONS[this.mood];
      const offsets = progression
        ? progression[this.barIndex % progression.length]
        : [0, scale[2], scale[4], 12];
      const chord = offsets.map((offset) => cfg.rootMidi + offset);
      chord.forEach((m, i) => {
        this.tone(noteToFreq(m), 6.4, 'sine', 0.05 * cfg.layers.pad, time + i * 0.02, 0.9);
      });
      this.barIndex = (this.barIndex + 1) % 4;
    }

    // Choir swell on the off-bar.
    if (step === 4 && cfg.layers.choir > 0.02) {
      const choirNote = cfg.rootMidi + scale[4] + 12;
      this.tone(noteToFreq(choirNote), 5.0, 'triangle', 0.035 * cfg.layers.choir, time, 1.4);
    }

    // Harp arpeggio: probabilistic notes on eighth steps.
    if (cfg.layers.harp > 0.02 && rand() < 0.55 + cfg.layers.harp * 0.3) {
      const degree = Math.floor(rand() * scale.length);
      const octave = rand() < 0.35 ? 24 : 12;
      this.tone(noteToFreq(cfg.rootMidi + 12 + scale[degree] + octave), 0.5, 'triangle', 0.03 * cfg.layers.harp, time, 0.5);
    }

    // Percussion from the mood's pattern.
    if (cfg.percussionPattern[step] && cfg.layers.drums > 0.02) {
      this.drum(time, cfg.layers.drums);
    }

    // Bell accent, rare.
    if (rand() < 0.06 && cfg.layers.bell > 0.02) {
      this.tone(noteToFreq(cfg.rootMidi + 24 + scale[Math.floor(rand() * scale.length)]), 1.6, 'sine', 0.03 * cfg.layers.bell, time, 0.4);
    }

    // Hostile city breath: a slow crowd swell and the occasional far-off iron clank.
    const ambience = cfg.ambience ?? 0;
    if (ambience > 0.02) {
      if (step === 0) this.crowdSwell(time, ambience);
      if (step === 5 && rand() < 0.62) this.ironClank(time, ambience);
      if (step === 2 && rand() < 0.3) this.ironClank(time + 0.11, ambience * 0.7);
    }
  }

  /** A breath of a thousand throats behind the walls (filtered noise swell). */
  private crowdSwell(when: number, amount: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.padBus) return;
    if (!this.noiseBuffer) {
      const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2), ctx.sampleRate);
      const data = buffer.getChannelData(0);
      const rand = mulberry32(0xc0ffee);
      for (let i = 0; i < data.length; i += 1) data[i] = (rand() * 2 - 1) * 0.55;
      this.noiseBuffer = buffer;
    }
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.72;
    filter.frequency.setValueAtTime(210, when);
    filter.frequency.linearRampToValueAtTime(470, when + 1.8);
    filter.frequency.exponentialRampToValueAtTime(290, when + 3.3);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(0.085 * amount, when + 0.85);
    gain.gain.linearRampToValueAtTime(0.06 * amount, when + 2.0);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 3.5);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.padBus);
    source.start(when);
    source.stop(when + 3.7);
  }

  /** Distant chains and iron gates — the sound of the arena's teeth. */
  private ironClank(when: number, amount: number): void {
    this.tone(1320, 0.22, 'square', 0.011 * amount, when, 0.005);
    this.tone(1890, 0.18, 'triangle', 0.009 * amount, when + 0.055, 0.008);
    this.tone(690, 0.26, 'sawtooth', 0.008 * amount, when + 0.1, 0.012);
  }

  private tone(freq: number, dur: number, type: OscillatorType, peak: number, when: number, attack = 0.02): void {
    const ctx = this.ctx;
    if (!ctx || !this.padBus) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(Math.max(0.0001, peak * 2.0), when + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(gain);
    gain.connect(this.padBus);
    osc.start(when);
    osc.stop(when + dur + 0.05);
  }

  private drum(when: number, intensity: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.padBus) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(120, when);
    osc.frequency.exponentialRampToValueAtTime(42, when + 0.18);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(0.12 * intensity, when + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.22);
    osc.connect(gain);
    gain.connect(this.padBus);
    osc.start(when);
    osc.stop(when + 0.26);
  }
}

export const musicEngine = new AmbientMusicDirector();

// The shared SFX engine broadcasts duck requests; the director owns the gain
// ramp and self-restores. One listener; a stopped/muted score no-ops safely.
audioEngine.onMusicDuck((level, holdMs, releaseMs) => {
  musicEngine.duck(level, holdMs, releaseMs);
});
