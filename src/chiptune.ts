import type { FamicomFxSettings } from './settings';

export class ChiptuneSynth {
  private getSettings: () => FamicomFxSettings;
  private ctx: AudioContext | null = null;

  constructor(getSettings: () => FamicomFxSettings) {
    this.getSettings = getSettings;
  }

  public destroy(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }

  private ensure(): AudioContext | null {
    const s = this.getSettings();
    if (!s.enableSound) return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private gainScale(): number {
    return this.getSettings().soundVolume;
  }

  private tone(
    freq: number,
    dur: number,
    type: OscillatorType = 'square',
    vol = 0.08,
    delay = 0,
    slideTo?: number
  ): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    }
    const scaled = Math.max(0.002, vol * this.gainScale());
    g.gain.setValueAtTime(scaled, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.015);
  }

  private noise(dur: number, vol = 0.09, delay = 0): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    const scaled = Math.max(0.002, vol * this.gainScale());
    g.gain.setValueAtTime(scaled, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(g);
    g.connect(ctx.destination);
    src.start(now);
  }

  public coin(): void {
    this.tone(988, 0.08, 'square', 0.09, 0);
    this.tone(1319, 0.24, 'square', 0.09, 0.08);
  }

  public oneUp(): void {
    [330, 392, 659, 523, 587, 784].forEach((f, i) =>
      this.tone(f, 0.09, 'square', 0.08, i * 0.085)
    );
  }

  public jump(): void {
    this.tone(240, 0.12, 'square', 0.07, 0, 580);
  }

  public step(): void {
    this.tone(190 + Math.random() * 45, 0.028, 'square', 0.035, 0);
  }

  public waka(): void {
    this.tone(420, 0.055, 'triangle', 0.11, 0, 175);
    this.tone(185, 0.055, 'triangle', 0.11, 0.055, 440);
  }

  public gulp(): void {
    this.tone(220, 0.14, 'square', 0.09, 0, 720);
  }

  public fruit(): void {
    this.tone(587, 0.06, 'square', 0.08, 0);
    this.tone(880, 0.1, 'square', 0.08, 0.06);
  }

  public laser(): void {
    this.tone(1180, 0.14, 'sawtooth', 0.06, 0, 340);
    this.tone(880, 0.12, 'square', 0.055, 0.03, 1420);
  }

  public pipe(): void {
    [440, 349, 262].forEach((f, i) => this.tone(f, 0.08, 'square', 0.08, i * 0.09, f * 0.72));
  }

  public contraS(): void {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.06, 'square', 0.08, i * 0.055));
  }

  public bomb(): void {
    this.noise(0.3, 0.12, 0);
    this.tone(110, 0.26, 'triangle', 0.12, 0, 38);
  }

  public ice(): void {
    this.tone(880, 0.05, 'square', 0.07, 0, 320);
    this.noise(0.06, 0.07, 0.02);
  }

  public rpgBeep(): void {
    this.tone(660, 0.026, 'square', 0.04, 0);
  }

  public stage(): void {
    [262, 330, 392, 262, 330, 392, 523].forEach((f, i) =>
      this.tone(f, 0.11, 'square', 0.08, i * 0.1)
    );
  }

  public pause(): void {
    [659, 523, 659, 523].forEach((f, i) => this.tone(f, 0.07, 'square', 0.075, i * 0.08));
  }

  public duck(): void {
    [480, 380, 480, 380, 480, 380].forEach((f, i) =>
      this.tone(f, 0.06, 'square', 0.065, i * 0.08)
    );
  }

  public blow(): void {
    this.noise(0.36, 0.1, 0);
  }

  public flagClear(): void {
    [392, 523, 659, 784, 659, 784].forEach((f, i) =>
      this.tone(f, 0.11, 'square', 0.085, i * 0.1)
    );
  }

  public konami(): void {
    [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) =>
      this.tone(f, 0.1, 'square', 0.09, i * 0.09)
    );
  }
}
