// Procedural Web Audio API synthesizer for gothic brass, ink clicks, weapon strikes, and elemental combos.

export type AudioMuteListener = (muted: boolean) => void;
export type MusicDuckListener = (level: number, holdMs: number, releaseMs: number) => void;
export type WorldCueKind = 'ground_click' | 'footstep' | 'landmark' | 'zone' | 'examinator';

class GothicAudioEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private muteListeners = new Set<AudioMuteListener>();
  private duckListeners = new Set<MusicDuckListener>();
  private lastWorldCueAt = new Map<string, number>();
  private lastWhisperAt = -1;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(val: boolean): void {
    const next = Boolean(val);
    if (next === this.muted) return;
    this.muted = next;
    this.emitMuteChange();
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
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
    return this.ctx;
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
      this.playTone(95, 0.06, 'sine', 0.024, 60);
      this.playNoise(0.05, 0.02, 420, 1.0);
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

  public playClick() {
    const jitter = 0.94 + Math.random() * 0.12;
    this.playTone(340 * jitter, 0.06, 'triangle', 0.05, 190);
  }

  public playStep() {
    const jitter = 0.92 + Math.random() * 0.16;
    this.playTone(130 * jitter, 0.08, 'sine', 0.06, 75);
  }

  public playAttack(heavy = false) {
    if (heavy) {
      this.playTone(210, 0.22, 'sawtooth', 0.09, 55);
      this.playTone(95, 0.26, 'triangle', 0.11, 40, 0.02);
    } else {
      this.playTone(320, 0.14, 'sawtooth', 0.07, 110);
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
}

export const audioEngine = new GothicAudioEngine();
