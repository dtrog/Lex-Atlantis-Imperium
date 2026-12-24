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
    bass: number; // 0..1 bowed low strings under the harmony
    counter: number; // 0..1 slow counter-melody, only in the answering phrases
    brass: number; // 0..1 short calls that close a phrase
    metal: number; // 0..1 struck anvil accents
  };
  percussionPattern: number[]; // 1 = hit on that 8th-note step
  /** Bass attacks per 8th-note step; a single held note per bar when omitted. */
  bassPattern?: number[];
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
    layers: { pad: 0.5, choir: 0.3, harp: 0.25, drums: 0.1, bell: 0.3, bass: 0.35, counter: 0.2, brass: 0, metal: 0 },
    percussionPattern: [1, 0, 0, 0, 0, 0, 0, 0],
  },
  polity: {
    name: 'Civitas',
    rootMidi: 36,
    scale: AEOLIAN,
    tempoBpm: 54,
    layers: { pad: 0.55, choir: 0.45, harp: 0.35, drums: 0.15, bell: 0.2, bass: 0.35, counter: 0.3, brass: 0, metal: 0 },
    percussionPattern: [1, 0, 0, 0, 1, 0, 0, 0],
  },
  wartable: {
    name: 'Bellum',
    rootMidi: 38,
    scale: DORIAN,
    tempoBpm: 66,
    layers: { pad: 0.5, choir: 0.25, harp: 0.2, drums: 0.55, bell: 0.1, bass: 0.5, counter: 0.2, brass: 0.3, metal: 0.2 },
    percussionPattern: [1, 0, 1, 0, 1, 0, 1, 1],
    bassPattern: [1, 0, 0, 0, 1, 0, 0, 0],
  },
  combat: {
    name: 'Cruor',
    rootMidi: 40,
    scale: PHRYGIAN,
    tempoBpm: 92,
    layers: { pad: 0.45, choir: 0.15, harp: 0.1, drums: 0.9, bell: 0.05, bass: 0.6, counter: 0.22, brass: 0.35, metal: 0.35 },
    percussionPattern: [1, 0, 1, 1, 1, 0, 1, 1],
    bassPattern: [1, 0, 0, 1, 0, 0, 1, 0],
    ambience: 0.28,
  },
  council: {
    name: 'Concilium',
    rootMidi: 41,
    scale: AEOLIAN,
    tempoBpm: 58,
    layers: { pad: 0.6, choir: 0.55, harp: 0.2, drums: 0.1, bell: 0.35, bass: 0.35, counter: 0.25, brass: 0, metal: 0 },
    percussionPattern: [1, 0, 0, 0, 0, 0, 0, 0],
  },
  codex: {
    name: 'Arcana',
    rootMidi: 43,
    scale: DORIAN,
    tempoBpm: 50,
    layers: { pad: 0.45, choir: 0.25, harp: 0.55, drums: 0.05, bell: 0.4, bass: 0.25, counter: 0.3, brass: 0, metal: 0 },
    percussionPattern: [1, 0, 0, 0, 0, 0, 0, 0],
  },
  world3d: {
    name: 'Vigil of Ash',
    rootMidi: 37,
    scale: PHRYGIAN,
    tempoBpm: 62,
    layers: { pad: 0.58, choir: 0.55, harp: 0.12, drums: 0.42, bell: 0.35, bass: 0.5, counter: 0.14, brass: 0, metal: 0 },
    percussionPattern: [1, 0, 1, 1, 0, 1, 1, 0],
    ambience: 0.34,
  },
  armory: {
    name: 'Ferraria',
    rootMidi: 38,
    scale: PHRYGIAN,
    tempoBpm: 62,
    layers: { pad: 0.45, choir: 0.2, harp: 0.2, drums: 0.4, bell: 0.15, bass: 0.4, counter: 0.15, brass: 0, metal: 0.45 },
    percussionPattern: [1, 0, 1, 0, 0, 0, 1, 0],
  },
  skills: {
    name: 'Discipulus',
    rootMidi: 39,
    scale: DORIAN,
    tempoBpm: 58,
    layers: { pad: 0.45, choir: 0.3, harp: 0.35, drums: 0.15, bell: 0.2, bass: 0.3, counter: 0.3, brass: 0, metal: 0 },
    percussionPattern: [1, 0, 0, 0, 0, 0, 0, 0],
  },
};

/**
 * Four-bar chord cycles. Offsets are semitones from
 * the mood root: world3d is C# Phrygian i(add ♭2) → ♭II → i → ♭vii→i; combat is
 * E Phrygian i → ♭II → ♭vii → i. The calmer moods move through gentler
 * four-bar turns inside their own scale.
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
  title: [[0, 3, 7, 12], [1, 5, 8, 13], [0, 3, 7, 12], [-2, 1, 5, 10]],
  polity: [[0, 3, 7, 12], [-4, 0, 3, 8], [3, 7, 10, 15], [-2, 2, 5, 10]],
  wartable: [[0, 3, 7, 12], [0, 5, 9, 12], [-2, 2, 5, 10], [0, 3, 7, 12]],
  council: [[0, 3, 7, 12], [0, 5, 8, 12], [-4, 0, 3, 8], [-2, 2, 5, 10]],
  codex: [[0, 3, 7, 12], [0, 5, 9, 12], [3, 7, 10, 15], [0, 3, 7, 10]],
  armory: [[0, 3, 7, 12], [0, 3, 7, 12], [1, 5, 8, 13], [0, 3, 7, 12]],
  skills: [[0, 3, 7, 12], [0, 5, 9, 12], [-2, 2, 5, 10], [0, 3, 7, 12]],
};

/** Drum accents per 8th-note step: a strong one, a lesser four, soft ghosts. */
const DRUM_ACCENTS = [1, 0.4, 0.62, 0.45, 0.82, 0.4, 0.6, 0.5];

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
  // Each mood plays into its own pair of buses, so a mood change crossfades
  // instead of leaving old chords ringing in the new key. Drums stay dry.
  private moodBus: GainNode | null = null;
  private drumBus: GainNode | null = null;
  private busTimers = new Set<ReturnType<typeof setTimeout>>();
  private muted = false;
  private started = false;
  private mood: MusicMood = 'title';
  private nextStepTime = 0;
  private stepIndex = 0;
  private timer: ReturnType<typeof setInterval> | null = null;
  private seed = 7;
  private noiseBuffer: AudioBuffer | null = null;
  private barIndex = 0;
  private phraseIndex = 0;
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
    // Each echo loses its top, like stone, so repeats never mask the plucks.
    const damp = this.ctx.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = 1800;
    delay.connect(damp);
    damp.connect(feedback);
    feedback.connect(delay);
    delay.connect(wet);
    wet.connect(this.master);
    // Route the pad bus through the Basilica feedback-delay bus as well, so the
    // documented stone-resonance tail is actually audible (dry + wet paths).
    this.padBus.connect(delay);
    this.openMoodBuses(0.05);

    this.started = true;
    this.nextStepTime = this.ctx.currentTime + 0.2;
    this.barIndex = 0;
    this.phraseIndex = 0;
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
    this.moodBus = null;
    this.drumBus = null;
    for (const timer of this.busTimers) clearTimeout(timer);
    this.busTimers.clear();
    this.noiseBuffer = null;
  }

  /** Fade the current mood's buses out and open a fresh pair that fades in. */
  private openMoodBuses(fadeSeconds: number): void {
    const { ctx, master, padBus } = this;
    if (!ctx || !master || !padBus) return;
    const now = ctx.currentTime;
    const old = [this.moodBus, this.drumBus].filter((bus): bus is GainNode => bus !== null);
    if (old.length > 0) {
      for (const bus of old) bus.gain.setTargetAtTime(0, now, fadeSeconds);
      const timer = setTimeout(() => {
        this.busTimers.delete(timer);
        for (const bus of old) bus.disconnect();
      }, fadeSeconds * 8000);
      (timer as unknown as { unref?: () => void }).unref?.();
      this.busTimers.add(timer);
    }
    const open = (target: AudioNode): GainNode => {
      const bus = ctx.createGain();
      bus.gain.value = 0.0001;
      bus.gain.setValueAtTime(0.0001, now);
      bus.gain.setTargetAtTime(1, now, fadeSeconds);
      bus.connect(target);
      return bus;
    };
    this.moodBus = open(padBus);
    this.drumBus = open(master);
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
    this.phraseIndex = 0;
    // Battle cuts in quickly; every other room dissolves.
    if (this.started) this.openMoodBuses(mood === 'combat' ? 0.18 : 0.5);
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
    const { scale, layers, rootMidi } = cfg;
    const rand = mulberry32(this.seed + Math.floor(time * 1000));
    const stepDur = 60 / cfg.tempoBpm / 2;
    const barDur = stepDur * 8;
    const bar = this.barIndex;
    // Four-phrase form: statement, answer (counter-melody), lull, full return.
    const phrase = this.phraseIndex % 4;
    const answering = phrase === 1 || phrase === 3;
    const lull = phrase === 2;
    const progression = MOOD_CHORD_PROGRESSIONS[this.mood];
    const chord = progression
      ? progression[bar % progression.length]
      : [0, scale[2], scale[4], 12];

    // Bowed pad, one chord per bar; it lets go as the next one enters.
    if (step === 0 && layers.pad > 0.02) {
      this.strings(chord.map((offset) => rootMidi + offset), barDur * 1.3, 0.042 * layers.pad, time, 520 + (answering ? 260 : 0));
    }

    // Low strings on the chord's own bass, folded to stay near the tonic.
    const bassHit = cfg.bassPattern ? cfg.bassPattern[step] : step === 0 ? 1 : 0;
    if (bassHit && layers.bass > 0.02 && !(lull && step !== 0)) {
      const bassMidi = rootMidi + (chord[0] > 5 ? chord[0] - 12 : chord[0]);
      const hits = cfg.bassPattern?.filter(Boolean).length ?? 1;
      this.bass(bassMidi, (barDur / hits) * 0.95, 0.11 * layers.bass * (step === 0 ? 1 : 0.75), time);
    }

    // Choir swell on the off-bar, always on a chord tone.
    if (step === 4 && layers.choir > 0.02) {
      const vowel = bar % 2 === 0 ? 640 : 480;
      this.choir(rootMidi + 12 + (chord[2] % 12), Math.min(5, barDur * 1.2), 0.12 * layers.choir, time, vowel);
    }

    // Plucked line: one motif, answered backwards in the even bars and
    // replaced every four phrases. Strong steps land on the chord.
    const motif = buildPattern(this.seed + Math.floor(this.phraseIndex / 4) * 97, scale.length, 8);
    const degree = motif[bar % 2 === 0 ? step : 7 - step];
    if (layers.harp > 0.02 && rand() < (lull ? 0.3 : 0.45) + layers.harp * 0.35) {
      const offset = step % 4 === 0 ? (chord[degree % chord.length] + 12) % 12 : scale[degree];
      this.pluck(rootMidi + 24 + offset + (degree > 4 ? 12 : 0), 0.05 * layers.harp * (step % 2 === 0 ? 1 : 0.7), time + rand() * 0.012);
    }

    // Counter-melody: long notes that move against the bass, half a bar apart.
    if (answering && (step === 2 || step === 6) && layers.counter > 0.02) {
      const voice = chord[(chord.length - 1 - bar + (step === 6 ? 1 : 0) + chord.length * 4) % chord.length];
      this.tone(noteToFreq(rootMidi + 24 + ((voice + 12) % 12)), stepDur * 4.4, 'triangle', 0.045 * layers.counter, time, stepDur * 0.8);
    }

    // Short brass call closing the answering phrases: fifth, fifth, root.
    if (answering && bar === 3 && step >= 4 && step <= 6 && layers.brass > 0.02) {
      this.brass(rootMidi + (step === 6 ? 24 : 19), step === 6 ? stepDur * 1.8 : stepDur * 0.7, 0.075 * layers.brass, time);
    }

    // Percussion: accents, a thinned lull and a rising fill into each new phrase.
    if (layers.drums > 0.02) {
      const fill = bar === 3 && step >= 5 && !lull && layers.drums >= 0.4;
      if ((cfg.percussionPattern[step] && !(lull && step % 4 !== 0)) || fill) {
        const accent = fill ? 0.45 + (step - 5) * 0.15 : DRUM_ACCENTS[step];
        this.drum(time + rand() * 0.006, layers.drums * accent, fill ? 1.5 - (step - 5) * 0.12 : step % 4 === 0 ? 1 : 1.25);
      }
    }
    if (layers.metal > 0.02 && !lull && ((bar % 2 === 1 && step === 4) || (bar === 2 && step === 6))) {
      this.anvil(time, layers.metal);
    }

    // Bell accent, rare: struck bronze with inharmonic partials.
    if (rand() < 0.06 && layers.bell > 0.02) {
      const bell = noteToFreq(rootMidi + 24 + ((chord[Math.floor(rand() * chord.length)] + 12) % 12));
      this.tone(bell, 2.4, 'sine', 0.03 * layers.bell, time, 0.006);
      this.tone(bell * 2.76, 1.1, 'sine', 0.012 * layers.bell, time, 0.004);
      this.tone(bell * 5.4, 0.4, 'sine', 0.006 * layers.bell, time, 0.003);
    }

    // Hostile city breath: a slow crowd swell and the occasional far-off iron clank.
    const ambience = cfg.ambience ?? 0;
    if (ambience > 0.02) {
      if (step === 0) this.crowdSwell(time, ambience);
      if (step === 5 && rand() < 0.62) this.ironClank(time, ambience);
      if (step === 2 && rand() < 0.3) this.ironClank(time + 0.11, ambience * 0.7);
    }

    if (step === 7) {
      this.barIndex = (this.barIndex + 1) % 4;
      if (this.barIndex === 0) this.phraseIndex += 1;
    }
  }

  /** One seeded noise loop shared by the crowd breath and the drum skins. */
  private noise(ctx: AudioContext): AudioBuffer {
    if (!this.noiseBuffer) {
      const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2), ctx.sampleRate);
      const data = buffer.getChannelData(0);
      const rand = mulberry32(0xc0ffee);
      for (let i = 0; i < data.length; i += 1) data[i] = (rand() * 2 - 1) * 0.55;
      this.noiseBuffer = buffer;
    }
    return this.noiseBuffer;
  }

  /** A breath of a thousand throats behind the walls (filtered noise swell). */
  private crowdSwell(when: number, amount: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.moodBus) return;
    const source = ctx.createBufferSource();
    source.buffer = this.noise(ctx);
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.72;
    filter.frequency.setValueAtTime(210, when);
    filter.frequency.linearRampToValueAtTime(470, when + 1.8);
    filter.frequency.exponentialRampToValueAtTime(290, when + 3.3);
    const gain = ctx.createGain();
    gain.gain.value = 0.0001;
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(0.085 * amount, when + 0.85);
    gain.gain.linearRampToValueAtTime(0.06 * amount, when + 2.0);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 3.5);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.moodBus);
    source.start(when);
    source.stop(when + 3.7);
  }

  /** Distant chains and iron gates — the sound of the arena's teeth. */
  private ironClank(when: number, amount: number): void {
    this.tone(1320, 0.22, 'square', 0.011 * amount, when, 0.005);
    this.tone(1890, 0.18, 'triangle', 0.009 * amount, when + 0.055, 0.008);
    this.tone(690, 0.26, 'sawtooth', 0.008 * amount, when + 0.1, 0.012);
  }

  /**
   * One enveloped voice: detuned oscillators through a shared filter. Every
   * pitched instrument below is a setting of this.
   */
  private voice(
    midis: number[],
    dur: number,
    peak: number,
    when: number,
    opts: {
      waves: OscillatorType[];
      detune: number;
      attack: number;
      filter: BiquadFilterType;
      from: number;
      to: number;
      q?: number;
      hold?: number;
    },
  ): void {
    const ctx = this.ctx;
    if (!ctx || !this.moodBus) return;
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    filter.type = opts.filter;
    filter.Q.value = opts.q ?? 0.7;
    filter.frequency.setValueAtTime(opts.from, when);
    filter.frequency.linearRampToValueAtTime(opts.to, when + dur * 0.45);
    gain.gain.value = 0.0001;
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(Math.max(0.0002, peak), when + opts.attack);
    if (opts.hold) gain.gain.linearRampToValueAtTime(Math.max(0.0002, peak * 0.8), when + dur * opts.hold);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    filter.connect(gain);
    gain.connect(this.moodBus);
    for (const midi of midis) {
      opts.waves.forEach((wave, i) => {
        const osc = ctx.createOscillator();
        osc.type = wave;
        osc.frequency.setValueAtTime(noteToFreq(midi), when);
        osc.detune.value = opts.detune * (i - (opts.waves.length - 1) / 2);
        osc.connect(filter);
        osc.start(when);
        osc.stop(when + dur + 0.05);
      });
    }
  }

  private strings(midis: number[], dur: number, peak: number, when: number, bright: number): void {
    this.voice(midis, dur, peak, when, {
      waves: ['sawtooth', 'triangle'], detune: 11, attack: dur * 0.22, filter: 'lowpass', from: 260, to: bright, hold: 0.7,
    });
  }

  private bass(midi: number, dur: number, peak: number, when: number): void {
    this.voice([midi], dur, peak, when, {
      waves: ['sawtooth', 'sine'], detune: 5, attack: 0.05, filter: 'lowpass', from: 420, to: 220, hold: 0.6,
    });
  }

  private choir(midi: number, dur: number, peak: number, when: number, vowel: number): void {
    this.voice([midi], dur, peak, when, {
      waves: ['sawtooth', 'sawtooth', 'sawtooth'], detune: 9, attack: dur * 0.35, filter: 'bandpass', from: vowel * 0.85, to: vowel, q: 2.6, hold: 0.65,
    });
  }

  private brass(midi: number, dur: number, peak: number, when: number): void {
    this.voice([midi], dur, peak, when, {
      waves: ['sawtooth', 'sawtooth'], detune: 7, attack: 0.03, filter: 'lowpass', from: 500, to: 1500, hold: 0.6,
    });
  }

  private pluck(midi: number, peak: number, when: number): void {
    this.voice([midi], 0.9, peak, when, {
      waves: ['triangle', 'sawtooth'], detune: 4, attack: 0.006, filter: 'lowpass', from: 2400, to: 700,
    });
  }

  private tone(freq: number, dur: number, type: OscillatorType, peak: number, when: number, attack = 0.02): void {
    const ctx = this.ctx;
    if (!ctx || !this.moodBus) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);
    gain.gain.value = 0.0001;
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(Math.max(0.0001, peak * 2.0), when + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(gain);
    gain.connect(this.moodBus);
    osc.start(when);
    osc.stop(when + dur + 0.05);
  }

  /** Skin drum: a pitched body plus a short noise slap. `pitch` raises the tom. */
  private drum(when: number, intensity: number, pitch = 1): void {
    const ctx = this.ctx;
    if (!ctx || !this.drumBus) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const dur = 0.34 / pitch;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(120 * pitch, when);
    osc.frequency.exponentialRampToValueAtTime(46 * pitch, when + 0.16);
    gain.gain.value = 0.0001;
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(0.15 * intensity, when + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(gain);
    gain.connect(this.drumBus);
    osc.start(when);
    osc.stop(when + dur + 0.04);

    const skin = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const slap = ctx.createGain();
    skin.buffer = this.noise(ctx);
    skin.loop = true;
    filter.type = 'bandpass';
    filter.Q.value = 0.8;
    filter.frequency.setValueAtTime(700 * pitch, when);
    slap.gain.value = 0.0001;
    slap.gain.setValueAtTime(0.0001, when);
    slap.gain.linearRampToValueAtTime(0.09 * intensity * intensity, when + 0.003);
    slap.gain.exponentialRampToValueAtTime(0.0001, when + 0.07);
    skin.connect(filter);
    filter.connect(slap);
    slap.connect(this.drumBus);
    skin.start(when, (when * 0.37) % 1.8);
    skin.stop(when + 0.1);
  }

  /** Hammer on the anvil: three inharmonic partials, bright and short. */
  private anvil(when: number, amount: number): void {
    this.tone(1046, 0.32, 'triangle', 0.02 * amount, when, 0.003);
    this.tone(2637, 0.22, 'sine', 0.013 * amount, when, 0.002);
    this.tone(4310, 0.1, 'sine', 0.008 * amount, when, 0.002);
  }
}

export const musicEngine = new AmbientMusicDirector();

// The shared SFX engine broadcasts duck requests; the director owns the gain
// ramp and self-restores. One listener; a stopped/muted score no-ops safely.
audioEngine.onMusicDuck((level, holdMs, releaseMs) => {
  musicEngine.duck(level, holdMs, releaseMs);
});
