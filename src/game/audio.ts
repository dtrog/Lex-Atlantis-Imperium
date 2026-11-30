// Procedural Web Audio API synthesizer for gothic brass, ink clicks, weapon strikes, and elemental combos.

class GothicAudioEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(val: boolean): void {
    this.muted = val;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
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
