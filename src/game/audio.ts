// Procedural Web Audio API synthesizer for gothic brass, ink clicks, weapon strikes, and elemental combos.

import type { JungenCue, JungenDarknessDrone } from './jungenAudio';
import {
  JUNGEN_MURMUR_BREATH,
  JUNGEN_MURMUR_HELD_BREATH,
  jungenMurmurGapMs,
  jungenMurmurSyllable,
} from './jungenMurmur';

export type AudioMuteListener = (muted: boolean) => void;
export type MusicDuckListener = (level: number, holdMs: number, releaseMs: number) => void;
export type WorldCueKind = 'ground_click' | 'footstep' | 'landmark' | 'zone' | 'examinator' | 'madchen_yard';
export type DomusCueKind = 'office' | 'dose' | 'adultery' | 'discipline';
export type DomusCueBeat = 'one' | 'two' | 'three' | 'done';
export type EugenicsBeat = 'charge' | 'fallen' | 'born';
export type DeedCueBeat = 'one' | 'two' | 'three' | 'done';

/**
 * Wave-14 rite sound spine. Each beat re-arms a short score duck so the long
 * 6.6 s / 7.6 s rites stay under the music without needing a >6 s hold (the
 * duck clamp is 6 s). A missed beat only shortens the dip; the score restores
 * itself. The four roots give each Domus rite a distinct bronze voice.
 */
const DOMUS_CUE_ROOT: Record<DomusCueKind, number> = {
  office: 196,
  dose: 174.61,
  adultery: 155.56,
  discipline: 130.81,
};
const DOMUS_CUE_DUCK: Record<DomusCueBeat, number> = { one: 2500, two: 2500, three: 2000, done: 700 };
const EUGENICS_CUE_DUCK: Record<EugenicsBeat, number> = { charge: 2700, fallen: 2700, born: 2600 };
/**
 * Wave-21 Censor's Ledger sound spine. A virtue brand strikes in a bright
 * major; a vice brand leans on a low minor/tritone root. Each beat re-arms
 * the score duck for the gap to the next beat, and the chamber lifts it early
 * via musicEngine.releaseDuck() when the Ledger is deliberately closed.
 */
const DEED_CUE_DUCK: Record<DeedCueBeat, number> = { one: 2600, two: 2600, three: 2600, done: 2500 };

class GothicAudioEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private muteListeners = new Set<AudioMuteListener>();
  private duckListeners = new Set<MusicDuckListener>();
  private lastWorldCueAt = new Map<string, number>();
  private lastWhisperAt = -1;
  private lastJungenCueAt = new Map<string, number>();
  private jungenDroneTarget: JungenDarknessDrone | null = null;
  private jungenDroneTier: number | null = null;
  private jungenDroneOscs: OscillatorNode[] = [];
  private jungenDroneGain: GainNode | null = null;
  private jungenMurmurWanted = false;
  private jungenMurmurOscs: OscillatorNode[] = [];
  private jungenMurmurSources: AudioBufferSourceNode[] = [];
  private jungenMurmurBreath: AudioBufferSourceNode | null = null;
  private jungenMurmurGain: GainNode | null = null;
  private jungenMurmurTimer: ReturnType<typeof setTimeout> | null = null;
  private jungenMurmurSyllables = 0;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(val: boolean): void {
    const next = Boolean(val);
    if (next === this.muted) return;
    this.muted = next;
    this.syncJungenDarknessDrone();
    this.syncJungenMurmur();
    this.emitMuteChange();
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    this.syncJungenDarknessDrone();
    this.syncJungenMurmur();
    this.emitMuteChange();
    return this.muted;
  }

  /**
   * Subscribe to mute changes (used by the arena audio facade to silence its
   * own looping ambience and FX). Returns an unsubscribe function.
   * Never throws into callers/listeners.
   */
  public onMuteChange(listener: AudioMuteListener): () => void {
    if (typeof listener !== 'function') return () => {};
    this.muteListeners.add(listener);
    return () => {
      this.muteListeners.delete(listener);
    };
  }

  private emitMuteChange(): void {
    for (const listener of Array.from(this.muteListeners)) {
      try {
        listener(this.muted);
      } catch {
        // A broken listener must never break the audio engine.
      }
    }
  }

  /**
   * Subscribe to score-duck requests. musicEngine owns the score's master gain
   * and registers here once; other engines/UI only ask for a duck. Returns an
   * unsubscribe function and never throws into callers.
   */
  public onMusicDuck(listener: MusicDuckListener): () => void {
    if (typeof listener !== 'function') return () => {};
    this.duckListeners.add(listener);
    return () => {
      this.duckListeners.delete(listener);
    };
  }

  /**
   * Lower the score under a signature stinger (battle call, verdict, whisper,
   * arena horns / crowd). `level` is a 0..1 multiplier on the score master;
   * the score restores itself after `holdMs`. No-op while muted and safe when
   * no score is listening (title screen, headless, tests).
   */
  public duckMusic(level: number = 0.35, holdMs: number = 900, releaseMs: number = 600): void {
    if (this.muted) return;
    const safeLevel = Number.isFinite(level) ? Math.min(1, Math.max(0.05, level)) : 0.35;
    const safeHold = Number.isFinite(holdMs) ? Math.min(6000, Math.max(40, holdMs)) : 900;
    const safeRelease = Number.isFinite(releaseMs) ? Math.min(4000, Math.max(40, releaseMs)) : 600;
    for (const listener of Array.from(this.duckListeners)) {
      try {
        listener(safeLevel, safeHold, safeRelease);
      } catch {
        // A broken listener must never break the audio engine.
      }
    }
  }

  /**
   * Shared, lazily-created AudioContext. Returns null when muted, when there is
   * no DOM, or when the browser refuses/does not support Web Audio.
   */
  public getAudioContext(): AudioContext | null {
    return this.getContext();
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (this.ctx && this.ctx.state === 'closed') {
      this.ctx = null;
      this.jungenDroneTier = null;
      this.jungenDroneOscs = [];
      this.jungenDroneGain = null;
      // Wave 133 — a closed context takes the murmur graph and its timer too.
      if (this.jungenMurmurTimer !== null) clearTimeout(this.jungenMurmurTimer);
      this.jungenMurmurTimer = null;
      this.jungenMurmurOscs = [];
      this.jungenMurmurSources = [];
      this.jungenMurmurBreath = null;
      this.jungenMurmurGain = null;
    }
    if (!this.ctx) {
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      } catch {
        // AudioContext can be unavailable/blocked (headless browsers, quotas).
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      try {
        const resumed = this.ctx.resume();
        if (resumed && typeof resumed.catch === 'function') resumed.catch(() => {});
      } catch {
        // Autoplay policy may reject resume until the next user gesture.
      }
    }
    if (this.ctx) {
      this.syncJungenDarknessDrone();
      this.syncJungenMurmur();
    }
    return this.ctx;
  }

  /**
   * Wave 132 — the darkness you can hear (W2-JUNGEN-AUDIO-125-01).
   *
   * The Wave 115 audio brief's continuous meter drone: while the Jungen panel
   * is on screen the caller hands over the tier object for the darkest enrolled
   * son (darknessDroneFor). Nothing is created here before a context already
   * exists — the drone never unlocks audio on its own and never becomes a
   * second permanent ambience: pass null to stop it (panel closed).
   * Mute-safe, same tier = no rebuild, 250 ms ramps.
   */
  public setJungenDarknessDrone(drone: JungenDarknessDrone | null): void {
    this.jungenDroneTarget = drone ?? null;
    this.syncJungenDarknessDrone();
  }

  /** Stop the Jungen darkness drone and forget its target (panel closed / unmount). */
  public stopJungenAudio(): void {
    this.jungenDroneTarget = null;
    this.stopJungenDarknessDrone();
    this.jungenMurmurWanted = false;
    this.stopJungenMurmur();
  }

  /** Build, keep or tear the one continuous drone graph for the current target. */
  private syncJungenDarknessDrone(): void {
    if (this.muted || !this.ctx || !this.jungenDroneTarget) {
      this.stopJungenDarknessDrone();
      return;
    }
    if (this.jungenDroneTier === this.jungenDroneTarget.tier) return;
    this.stopJungenDarknessDrone();
    this.buildJungenDarknessDrone(this.jungenDroneTarget);
  }

  private buildJungenDarknessDrone(drone: JungenDarknessDrone): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const rampEnd = now + 0.25; // JUNGEN_AUDIO_LIMITS.rampMs
    try {
      const bus = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(drone.lowpassHz, now);
      filter.Q.setValueAtTime(0.7, now);
      filter.connect(bus);

      const oscs: OscillatorNode[] = [];
      const layer = (hz: number): void => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(hz, now);
        osc.connect(filter);
        osc.start(now);
        oscs.push(osc);
      };
      layer(drone.rootHz);
      if (typeof drone.companionHz === 'number' && drone.companionHz > 0) layer(drone.companionHz);
      if (typeof drone.subHz === 'number' && drone.subHz > 0) layer(drone.subHz);

      // Tremolo: an LFO adds ±30 % of the layer gain to the bus, so the
      // meter's beat slowly speeds up while its root falls (tier 0 → 4).
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(drone.tremoloHz, now);
      const depth = ctx.createGain();
      depth.gain.setValueAtTime(Math.max(0.0001, drone.gain * 0.3), now);
      lfo.connect(depth);
      depth.connect(bus.gain);
      lfo.start(now);
      oscs.push(lfo);

      bus.gain.setValueAtTime(0.0001, now);
      bus.gain.linearRampToValueAtTime(drone.gain, rampEnd);
      bus.connect(ctx.destination);

      this.jungenDroneTier = drone.tier;
      this.jungenDroneOscs = oscs;
      this.jungenDroneGain = bus;
    } catch {
      // A partial graph is not a drone: drop what was built and try later.
      this.jungenDroneTier = null;
      this.jungenDroneOscs = [];
      this.jungenDroneGain = null;
    }
  }

  private stopJungenDarknessDrone(): void {
    if (this.jungenDroneTier === null && this.jungenDroneOscs.length === 0 && !this.jungenDroneGain) return;
    const ctx = this.ctx;
    const now = ctx ? ctx.currentTime : 0;
    try {
      if (this.jungenDroneGain) {
        this.jungenDroneGain.gain.linearRampToValueAtTime(0.0001, now + 0.25);
      }
      for (const osc of this.jungenDroneOscs) {
        try {
          osc.stop(now + 0.3);
        } catch {
          // The oscillator has already stopped.
        }
      }
    } catch {
      // The graph may already be torn down with its context.
    }
    this.jungenDroneTier = null;
    this.jungenDroneOscs = [];
    this.jungenDroneGain = null;
  }

  /**
   * Wave 133 — the Concilium murmur (W2-JUNGEN-AUDIO-132-01).
   *
   * "A room of men not quite speaking": room breath (band-passed noise at
   * 420 Hz, its amplitude drifting ±30 % on a 0.07–0.13 Hz LFO), a held breath
   * (58 Hz + 61.7 Hz, a 3.7 Hz beat) and a voice that never forms (a
   * band-passed syllable every 4–9 s, never two at once). Callers pass true
   * while the player stands at the Umbra post; no context is created here.
   */
  public setJungenMurmur(active: boolean): void {
    this.jungenMurmurWanted = Boolean(active);
    this.syncJungenMurmur();
  }

  /** Build, keep or tear the one murmur graph for the wanted state. */
  private syncJungenMurmur(): void {
    if (!this.jungenMurmurWanted || this.muted || !this.ctx) {
      this.stopJungenMurmur();
      return;
    }
    if (this.jungenMurmurGain) return;
    this.buildJungenMurmur();
  }

  private buildJungenMurmur(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    try {
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.gain.linearRampToValueAtTime(1, now + JUNGEN_MURMUR_HELD_BREATH.fadeInMs / 1000);
      master.connect(ctx.destination);

      // (a) room breath — looping band-passed noise, amplitude drifting ±30 %.
      const breathGain = ctx.createGain();
      breathGain.gain.setValueAtTime(JUNGEN_MURMUR_BREATH.gain, now);
      breathGain.connect(master);
      const breathFilter = ctx.createBiquadFilter();
      breathFilter.type = 'bandpass';
      breathFilter.frequency.setValueAtTime(JUNGEN_MURMUR_BREATH.hz, now);
      breathFilter.Q.setValueAtTime(JUNGEN_MURMUR_BREATH.q, now);
      breathFilter.connect(breathGain);

      const breathFrames = Math.max(1, Math.floor(ctx.sampleRate * 2.5));
      const breathBuffer = ctx.createBuffer(1, breathFrames, ctx.sampleRate);
      const breathData = breathBuffer.getChannelData(0);
      for (let i = 0; i < breathFrames; i += 1) breathData[i] = (Math.random() * 2 - 1) * 0.6;
      const breath = ctx.createBufferSource();
      breath.buffer = breathBuffer;
      breath.loop = true;
      breath.connect(breathFilter);
      breath.start(now);
      this.jungenMurmurBreath = breath;

      const lfoHz =
        JUNGEN_MURMUR_BREATH.lfoHzMin +
        Math.random() * (JUNGEN_MURMUR_BREATH.lfoHzMax - JUNGEN_MURMUR_BREATH.lfoHzMin);
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(lfoHz, now);
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.setValueAtTime(JUNGEN_MURMUR_BREATH.gain * JUNGEN_MURMUR_BREATH.lfoDepth, now);
      lfo.connect(lfoDepth);
      lfoDepth.connect(breathGain.gain);
      lfo.start(now);
      this.jungenMurmurOscs.push(lfo);

      // (b) held breath — two sines a 3.7 Hz beat apart.
      const heldGain = ctx.createGain();
      heldGain.gain.setValueAtTime(JUNGEN_MURMUR_HELD_BREATH.gain, now);
      heldGain.connect(master);
      for (const hz of [JUNGEN_MURMUR_HELD_BREATH.lowHz, JUNGEN_MURMUR_HELD_BREATH.highHz]) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(hz, now);
        osc.connect(heldGain);
        osc.start(now);
        this.jungenMurmurOscs.push(osc);
      }

      this.jungenMurmurGain = master;
      this.jungenMurmurSyllables = 0;
      // (c) the voice that never forms — the first syllable waits 4–9 s.
      this.scheduleJungenMurmurSyllable(jungenMurmurGapMs());
    } catch {
      // A partial murmur is not a murmur: drop what was built and try later.
      this.stopJungenMurmur();
    }
  }

  private scheduleJungenMurmurSyllable(delayMs: number): void {
    if (this.jungenMurmurTimer !== null) clearTimeout(this.jungenMurmurTimer);
    this.jungenMurmurTimer = setTimeout(() => {
      this.jungenMurmurTimer = null;
      if (!this.jungenMurmurGain || !this.ctx || this.muted || !this.jungenMurmurWanted) return;
      this.playJungenMurmurSyllable(this.jungenMurmurSyllables);
      this.jungenMurmurSyllables += 1;
      this.scheduleJungenMurmurSyllable(jungenMurmurGapMs());
    }, Math.max(0, delayMs));
  }

  private playJungenMurmurSyllable(index: number): void {
    const ctx = this.ctx;
    const master = this.jungenMurmurGain;
    if (!ctx || !master) return;
    const syllable = jungenMurmurSyllable(index);
    const now = ctx.currentTime;
    const duration = syllable.durationMs / 1000;
    const frames = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * 0.6;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(syllable.hz, now);
    filter.Q.setValueAtTime(5.5, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(syllable.gain, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
    source.stop(now + duration + 0.02);
    this.jungenMurmurSources.push(source);
    if (this.jungenMurmurSources.length > 6) {
      this.jungenMurmurSources.splice(0, this.jungenMurmurSources.length - 6);
    }
  }

  /** Fade the murmur out over 1.2 s, stop its sources and clear the timer. */
  private stopJungenMurmur(): void {
    if (this.jungenMurmurTimer !== null) {
      clearTimeout(this.jungenMurmurTimer);
      this.jungenMurmurTimer = null;
    }
    const hasGraph = Boolean(this.jungenMurmurGain) || this.jungenMurmurOscs.length > 0 || this.jungenMurmurSources.length > 0 || this.jungenMurmurBreath !== null;
    if (!hasGraph) return;
    const ctx = this.ctx;
    const now = ctx ? ctx.currentTime : 0;
    const fade = JUNGEN_MURMUR_HELD_BREATH.fadeOutMs / 1000;
    try {
      if (this.jungenMurmurGain) this.jungenMurmurGain.gain.linearRampToValueAtTime(0.0001, now + fade);
      for (const osc of this.jungenMurmurOscs) {
        try {
          osc.stop(now + fade + 0.05);
        } catch {
          // The oscillator has already stopped.
        }
      }
      for (const source of [...this.jungenMurmurSources, ...(this.jungenMurmurBreath ? [this.jungenMurmurBreath] : [])]) {
        try {
          source.stop(now + fade + 0.05);
        } catch {
          // The source has already stopped.
        }
      }
    } catch {
      // The graph may already be torn down with its context.
    }
    this.jungenMurmurGain = null;
    this.jungenMurmurOscs = [];
    this.jungenMurmurSources = [];
    this.jungenMurmurBreath = null;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak: number = 0.08,
    endFreq?: number,
    delay: number = 0
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.value = 0.0001;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** A low, filtered voice (osc → lowpass → gain) used by the whisper cue. */
  private playFilteredTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    filterHz: number,
    delay: number = 0
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterHz, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(120, filterHz * 0.55), now + duration);
    gain.gain.value = 0.0001;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** Short filtered noise burst for footsteps, clicks and zone breath. */
  private playNoise(
    duration: number,
    gainPeak: number,
    frequency: number,
    q = 1.2,
    delay = 0,
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const frames = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * 0.6;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(frequency, now);
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = 0.0001;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);
    source.stop(now + duration + 0.02);
  }

  /**
   * The walkable city's interaction bus: ground click, footstep, landmark,
   * district-zone breath and Examinator attention. Rate-limited per cue so a
   * held key or fast click never becomes a machine gun; muted with everything
   * else. Uses no assets and no network.
   */
  public playWorldCue(
    kind: WorldCueKind,
    opts: { zone?: string; pan?: number } = {},
  ): void {
    const ctx = this.getContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const key = kind === 'zone' ? `zone:${opts.zone ?? 'forum'}` : kind;
    const minGap = kind === 'footstep' ? 0.32 : kind === 'ground_click' ? 0.06 : 0.28;
    if (now - (this.lastWorldCueAt.get(key) ?? -99) < minGap) return;
    this.lastWorldCueAt.set(key, now);
    void opts.pan;

    if (kind === 'ground_click') {
      this.playNoise(0.04, 0.03, 1200, 1.6);
      this.playTone(180, 0.06, 'sine', 0.028, 90);
      return;
    }
    if (kind === 'footstep') {
      // Heel, then a softer scuff of grit; never the same step twice.
      const jitter = 0.88 + Math.random() * 0.24;
      this.playTone(95 * jitter, 0.06, 'sine', 0.024, 60);
      this.playNoise(0.05, 0.02, 420 * jitter, 1.0);
      this.playNoise(0.07, 0.011, 1900 * jitter, 0.8, 0.045);
      return;
    }
    if (kind === 'landmark') {
      this.playTone(180, 0.4, 'sawtooth', 0.045, 60);
      this.playTone(277.18, 0.6, 'sine', 0.032, 280, 0.04);
      this.playTone(660, 0.42, 'triangle', 0.018, 663, 0.08);
      this.playNoise(0.45, 0.03, 720, 0.9);
      return;
    }
    if (kind === 'examinator') {
      this.playTone(73.4, 0.5, 'sawtooth', 0.045, 72);
      this.playTone(77.8, 0.5, 'sawtooth', 0.03, 76, 0.02);
      this.playTone(554.37, 0.5, 'sine', 0.032);
      return;
    }
    if (kind === 'madchen_yard') {
      // A bright, disciplined triad with a low marching drum underneath.
      [392, 587.33, 880].forEach((f, i) => {
        this.playTone(f, 0.55, 'triangle', 0.026, f, i * 0.05);
      });
      this.playTone(196, 0.55, 'sawtooth', 0.03, 98);
      this.playNoise(0.34, 0.02, 1600, 1.2);
      return;
    }
    switch (opts.zone) {
      case 'civic_quarter':
        [277.18, 329.63, 415.3].forEach((f, i) => {
          this.playTone(f, 1.1, 'triangle', 0.03, f, i * 0.05);
        });
        break;
      case 'asylum_isle':
        this.playTone(233.08, 1.3, 'sine', 0.028, 231);
        this.playTone(466.16, 0.6, 'triangle', 0.012, 468, 0.08);
        this.playNoise(1.0, 0.016, 1400, 6);
        break;
      case 'amphitheatrum':
        this.playTone(72, 0.5, 'sine', 0.07, 42);
        this.playTone(110, 0.6, 'sawtooth', 0.03, 108, 0.04);
        break;
      case 'palace':
        this.playTone(146.83, 0.8, 'sine', 0.036, 146);
        this.playTone(220, 0.5, 'triangle', 0.022, 220, 0.06);
        break;
      case 'gate':
        this.playTone(277.18, 0.5, 'triangle', 0.028, 278);
        this.playTone(73.42, 0.5, 'sine', 0.026, 73);
        break;
      default:
        this.playTone(110, 1.1, 'sine', 0.045, 109);
        this.playTone(264, 0.7, 'sine', 0.022, 263, 0.02);
        this.playNoise(0.6, 0.02, 520, 0.9);
        break;
    }
  }

  /**
   * One procedural beat of a Domus rite (office / dose / adultery / discipline).
   * Fired once per phase by DomusCeremony3D; the score dips for the gap to the
   * next beat, so the bed returns on its own after the chamber closes.
   */
  public playDomusCue(kind: DomusCueKind, beat: DomusCueBeat): void {
    const ctx = this.getContext();
    if (!ctx || this.muted) return;
    this.duckMusic(0.45, DOMUS_CUE_DUCK[beat], 600);
    const root = DOMUS_CUE_ROOT[kind];
    if (beat === 'one') {
      this.playNoise(0.16, 0.018, 720, 0.9);
      this.playTone(root / 2, 0.52, 'triangle', 0.055, root / 2);
      this.playTone(root, 0.36, 'sine', 0.025, root * 1.005, 0.05);
      return;
    }
    if (beat === 'two') {
      this.playTone(root, 0.24, 'triangle', 0.05, root * 0.78);
      this.playTone(root * 1.5, 0.2, 'sine', 0.026, root * 1.5, 0.05);
      this.playNoise(0.08, 0.012, 1100, 1.2, 0.02);
      return;
    }
    if (beat === 'three') {
      this.playFilteredTone(root * 0.9, root * 0.62, 0.38, 'sawtooth', 0.05, 600, 0);
      this.playTone(root * 0.5, 0.6, 'sine', 0.042, root * 0.5, 0.02);
      return;
    }
    this.playTone(root * 1.5, 0.2, 'triangle', 0.038, root * 2);
    this.playTone(root * 2, 0.26, 'sine', 0.022, root * 2.005, 0.04);
    this.playNoise(0.07, 0.012, 1800, 1.4);
  }

  /**
   * One procedural beat of the Eugenecist's operating theatre. `prep` is
   * silent; charge rises, fallen drops, and born resolves bright. Each beat
   * re-arms the duck for the gap to the next stage.
   */
  public playEugenicsBeat(beat: EugenicsBeat): void {
    const ctx = this.getContext();
    if (!ctx || this.muted) return;
    this.duckMusic(0.4, EUGENICS_CUE_DUCK[beat], 600);
    if (beat === 'charge') {
      this.playFilteredTone(110, 330, 0.5, 'sawtooth', 0.05, 520, 0);
      this.playNoise(0.5, 0.028, 900, 1.2);
      this.playTone(440, 0.45, 'triangle', 0.03, 880, 0.05);
      return;
    }
    if (beat === 'fallen') {
      this.playTone(220, 0.72, 'sawtooth', 0.065, 55);
      this.playTone(110, 0.95, 'sine', 0.045, 55, 0.03);
      this.playNoise(0.8, 0.024, 300, 0.8);
      return;
    }
    [329.63, 440, 554.37].forEach((freq, index) => {
      this.playTone(freq, 0.7, 'triangle', 0.04, freq * 1.5, index * 0.06);
    });
    this.playNoise(0.35, 0.018, 1500, 1.3, 0.1);
  }

  /**
   * One procedural beat of the Censor's Ledger chamber. The brand is set on
   * `one`, twists on `two`, is pressed home on `three`, and resolves on `done`.
   * Virtue uses a bright major voice; vice drops to a low minor/tritone root.
   */
  public playDeedCue(virtue: boolean, beat: DeedCueBeat): void {
    const ctx = this.getContext();
    if (!ctx || this.muted) return;
    this.duckMusic(0.4, DEED_CUE_DUCK[beat], 600);
    const root = virtue ? 261.63 : 146.83;
    const third = virtue ? 1.25 : 1.2;
    const edge = virtue ? 1.5 : 1.4142;
    if (beat === 'one') {
      this.playNoise(0.2, 0.02, 620, 1.0);
      this.playFilteredTone(root, root * 0.72, 0.55, 'sawtooth', 0.045, 520, 0);
      this.playTone(root * 0.5, 0.6, 'sine', 0.04, root * 0.5);
      return;
    }
    if (beat === 'two') {
      this.playTone(root, 0.26, 'triangle', 0.045, root * 0.82);
      this.playTone(root * third, 0.22, 'sine', 0.026, root * third, 0.05);
      this.playNoise(0.09, 0.012, 920, 1.1, 0.02);
      return;
    }
    if (beat === 'three') {
      this.playFilteredTone(root * 0.9, root * 0.55, 0.5, 'sawtooth', 0.05, 550, 0);
      this.playTone(root * 0.5, 0.8, 'sine', 0.042, root * 0.5, 0.02);
      this.playTone(root * edge, 0.3, 'triangle', 0.026, root * edge, 0.04);
      return;
    }
    this.playTone(root * 1.5, 0.26, 'triangle', 0.04, root * 2);
    this.playTone(root * 2, 0.32, 'sine', 0.026, root * 2.005, 0.04);
    this.playTone(root * 0.5, 0.5, 'sine', 0.04, root * 0.5);
    this.playNoise(0.08, 0.012, 1650, 1.2);
  }

  public playClick() {
    const jitter = 0.94 + Math.random() * 0.12;
    this.playTone(340 * jitter, 0.06, 'triangle', 0.05, 190);
  }

  public playStep() {
    const jitter = 0.92 + Math.random() * 0.16;
    this.playTone(130 * jitter, 0.08, 'sine', 0.06, 75);
    this.playNoise(0.06, 0.035, 520 * jitter, 0.9);
    this.playNoise(0.08, 0.018, 2000 * jitter, 0.8, 0.05);
  }

  public playAttack(heavy = false) {
    const jitter = 0.93 + Math.random() * 0.14;
    if (heavy) {
      this.playNoise(0.2, 0.08, 480 * jitter, 0.8);
      this.playTone(210 * jitter, 0.22, 'sawtooth', 0.08, 55);
      this.playTone(95 * jitter, 0.26, 'triangle', 0.11, 40, 0.02);
    } else {
      this.playNoise(0.12, 0.07, 1500 * jitter, 1);
      this.playTone(320 * jitter, 0.14, 'sawtooth', 0.055, 110);
    }
  }

  public playComboDetonation() {
    // Layered gothic brass + resonant shockwave
    this.playTone(110, 0.45, 'sawtooth', 0.11, 42);
    this.playTone(220, 0.35, 'triangle', 0.09, 330, 0.03);
    this.playTone(440, 0.32, 'sine', 0.07, 660, 0.07);
    this.playTone(554.37, 0.38, 'triangle', 0.06, 277, 0.1);
  }

  /** FF7-style battle call: a brass plunge and an aether whoosh. */
  public playBattleCall() {
    this.duckMusic(0.35, 1000, 700);
    this.playTone(92, 0.72, 'sawtooth', 0.095, 44);
    this.playTone(138.5, 0.58, 'triangle', 0.07, 69, 0.05);
    this.playTone(277, 0.42, 'sawtooth', 0.045, 554, 0.1);
    this.playTone(1108, 0.32, 'sine', 0.032, 277, 0.2);
  }

  /** The Gate's verdict: a bright two-note seal or a low, dissonant refusal. */
  public playVettingVerdict(accepted: boolean) {
    this.duckMusic(0.5, 550, 500);
    if (accepted) {
      this.playTone(554.37, 0.26, 'sine', 0.055, 622.25);
      this.playTone(739.99, 0.34, 'triangle', 0.045, 880, 0.08);
    } else {
      this.playTone(146.83, 0.36, 'sawtooth', 0.075, 110);
      this.playTone(155.56, 0.3, 'square', 0.035, 103.83, 0.03);
    }
  }

  /**
   * The Three Dark Verbs: two short, low, filtered syllables — a dry whisper
   * under the score. Mute-safe, context-safe and rate-limited so a rapid
   * panel click cannot stack the two voices.
   */
  public playWhisper() {
    const ctx = this.getContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const since = now - this.lastWhisperAt;
    if (since >= 0 && since < 0.16) return;
    this.lastWhisperAt = now;
    this.playFilteredTone(196, 146.83, 0.2, 'sawtooth', 0.055, 560, 0);
    this.playFilteredTone(155.56, 110, 0.24, 'triangle', 0.045, 430, 0.13);
    this.duckMusic(0.55, 520, 480);
  }

  public playSealStamp() {
    // Wax seal / Decree enacted resonant bell
    this.playTone(185, 0.3, 'triangle', 0.09, 92);
    this.playTone(370, 0.42, 'sine', 0.06, 366, 0.04);
  }

  public playCoins() {
    this.playTone(880, 0.09, 'sine', 0.05, 1120);
    this.playTone(1174, 0.12, 'sine', 0.04, 1320, 0.07);
  }

  public playVictory() {
    const notes = [220, 277.18, 329.63, 440];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.4, 'triangle', 0.07, n * 1.01, idx * 0.11);
    });
  }

  public playDefeat() {
    const notes = [220, 207.65, 185, 146.83];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.45, 'sawtooth', 0.06, n * 0.96, idx * 0.14);
    });
  }
  /**
   * Wave 125 — the Jungen's wordless voice: dry, private, never a fanfare.
   *
   * Eight one-shot cues from the Wave 115 audio brief, built only on the
   * existing tone / filtered tone / noise primitives and rate-limited like a
   * world cue. The one-shot strike takes `slip: true` for a bloodless miss (a
   * slack low tick, no duck); the landed strike is a thread pulled and
   * released. Mute-safe and context-safe, like every cue here.
   *
   * Wave 132 wires the three board cues (App plays them from the board panel's
   * events) and the continuous darkness drone (setJungenDarknessDrone).
   * Wave 133 adds the Concilium murmur at the Umbra post (setJungenMurmur) —
   * the last contract-only Jungen sound.
   */
  public playJungenCue(cue: JungenCue, opts: { slip?: boolean } = {}): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const since = now - (this.lastJungenCueAt.get(cue) ?? -99);
    if (since >= 0 && since < 0.05) return;
    this.lastJungenCueAt.set(cue, now);

    if (cue === 'jungen_post') {
      // Selecting the Umbra post on the citadel: one 1.9 s exhale — the room
      // breathing, a low body under it, then a thread of air above.
      this.playNoise(1.6, 0.018, 420, 0.9);
      this.playTone(110, 1.25, 'sine', 0.012, 92, 0.02);
      this.playNoise(0.55, 0.012, 2300, 1.4, 0.22);
      return;
    }
    if (cue === 'jungen_ledge') {
      // The darkness die crossed 85 upward: two thin ticks at the ledge.
      this.playTone(1760, 0.012, 'triangle', 0.03, 1760);
      this.playTone(1760, 0.012, 'triangle', 0.03, 1760, 0.09);
      this.duckMusic(0.8, 300, 250);
      return;
    }
    if (cue === 'jungen_seizure') {
      // The shadow takes him — once, 2.45 s: sub swell, thread snap, the fall,
      // and the shadow answering in a beating minor second.
      this.playFilteredTone(55, 55, 0.9, 'sine', 0.05, 180);
      this.playNoise(0.09, 0.03, 1800, 8);
      this.playFilteredTone(196, 73.42, 0.85, 'sawtooth', 0.045, 900, 0.28);
      this.playTone(146.83, 1.5, 'sine', 0.022, 146.83, 0.95);
      this.playTone(155.56, 1.5, 'sine', 0.022, 155.56, 0.95);
      this.duckMusic(0.22, 2400, 1400);
      return;
    }
    if (cue === 'jungen_strike') {
      if (opts.slip) {
        // A bloodless miss: the thread goes slack, a low tick, no duck.
        this.playTone(98, 0.14, 'sine', 0.02, 84);
        this.playNoise(0.05, 0.008, 700, 1.2, 0.03);
        return;
      }
      this.playTone(196, 0.22, 'triangle', 0.03, 146.83);
      this.playNoise(0.07, 0.018, 1400, 6, 0.12);
      this.duckMusic(0.78, 420, 350);
      return;
    }
    if (cue === 'jungen_roll') {
      // The darkness die: a small bone tick and a falling pair.
      this.playNoise(0.04, 0.02, 900, 1.4);
      this.playTone(174.61, 0.1, 'triangle', 0.022, 164);
      this.playTone(131, 0.14, 'triangle', 0.018, 123, 0.09);
      return;
    }
    if (cue === 'jungen_board_open') {
      // Contract-only board cue: wax-sealed paper laid on the shadow ledger.
      this.playNoise(0.35, 0.018, 520, 1.1);
      this.playTone(98, 0.4, 'sine', 0.012, 92, 0.05);
      return;
    }
    if (cue === 'jungen_petition_select') {
      this.playNoise(0.06, 0.012, 900, 1.5);
      this.playTone(233.08, 0.08, 'triangle', 0.012, 228);
      return;
    }
    // jungen_petition_seal — the wax stamp closes the petition.
    this.playTone(130.81, 0.18, 'sine', 0.03, 110);
    this.playNoise(0.12, 0.012, 600, 1.0, 0.02);
  }

}

export const audioEngine = new GothicAudioEngine();
