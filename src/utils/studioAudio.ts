/**
 * Zero-dependency Web Audio API studio & gallery synthesizer (SSR-safe).
 */

class StudioAudioEngine {
  private ctx: AudioContext | null = null;
  private isPlayingVinyl = false;
  private vinylMaster: GainNode | null = null;
  private chordTimer: number | null = null;
  private chordIndex = 0;

  private readonly chords: number[][] = [
    [220.0, 261.63, 329.63, 392.0, 493.88],
    [174.61, 220.0, 261.63, 329.63, 392.0],
    [196.0, 246.94, 293.66, 349.23, 440.0],
    [164.81, 196.0, 246.94, 293.66, 392.0],
  ];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public playClick(freq = 640, gainPeak = 0.03) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + 0.045);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playOverdrivePulse(activating: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(activating ? 115 : 88, now);
    subOsc.frequency.exponentialRampToValueAtTime(36, now + 0.85);
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.linearRampToValueAtTime(0.15, now + 0.03);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
    subOsc.connect(subGain);
    subGain.connect(ctx.destination);
    subOsc.start(now);
    subOsc.stop(now + 1.2);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(activating ? 380 : 1400, now);
    filter.frequency.exponentialRampToValueAtTime(activating ? 2400 : 320, now + 0.9);
    filter.connect(ctx.destination);

    const tones = activating ? [220, 329.63, 440, 659.25] : [220, 293.66, 392];
    tones.forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(hz, now);
      osc.detune.setValueAtTime((i - 1.5) * 6, now);

      g.gain.setValueAtTime(0.0001, now + i * 0.03);
      g.gain.linearRampToValueAtTime(0.022, now + 0.14 + i * 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);

      osc.connect(g);
      g.connect(filter);
      osc.start(now + i * 0.03);
      osc.stop(now + 1.55);
    });
  }

  public setVinylPlaying(playing: boolean) {
    if (typeof window === 'undefined') return;
    if (playing === this.isPlayingVinyl) return;
    this.isPlayingVinyl = playing;

    if (!playing) {
      if (this.chordTimer) {
        window.clearInterval(this.chordTimer);
        this.chordTimer = null;
      }
      if (this.vinylMaster && this.ctx) {
        const now = this.ctx.currentTime;
        this.vinylMaster.gain.cancelScheduledValues(now);
        this.vinylMaster.gain.setTargetAtTime(0.0001, now, 0.2);
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.vinylMaster) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 980;
      const master = ctx.createGain();
      master.gain.value = 0.0001;
      master.connect(filter);
      filter.connect(ctx.destination);
      this.vinylMaster = master;
    }

    const now = ctx.currentTime;
    this.vinylMaster.gain.cancelScheduledValues(now);
    this.vinylMaster.gain.setTargetAtTime(0.11, now, 0.35);

    const triggerChord = () => {
      if (!this.ctx || !this.vinylMaster || !this.isPlayingVinyl) return;
      const t = this.ctx.currentTime;
      const notes = this.chords[this.chordIndex % this.chords.length];
      this.chordIndex += 1;

      notes.forEach((hz, idx) => {
        if (!this.ctx || !this.vinylMaster) return;
        const osc = this.ctx.createOscillator();
        const noteGain = this.ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(hz, t);
        osc.detune.setValueAtTime((idx - 2) * 3.5, t);

        const stagger = idx * 0.04;
        noteGain.gain.setValueAtTime(0.0001, t + stagger);
        noteGain.gain.linearRampToValueAtTime(0.09 / notes.length, t + stagger + 0.35);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, t + 3.4);

        osc.connect(noteGain);
        noteGain.connect(this.vinylMaster);
        osc.start(t + stagger);
        osc.stop(t + 3.5);
      });
    };

    triggerChord();
    this.chordTimer = window.setInterval(triggerChord, 3400);
  }
}

export const studioAudio = new StudioAudioEngine();
