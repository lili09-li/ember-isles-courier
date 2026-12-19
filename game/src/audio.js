// Synthesised engine hum and event sounds; no audio files, starts on a gesture.
export class FlightAudio {
  constructor() { this.ctx = null; this.muted = false; }
  ensure() {
    if (this.ctx || this.muted) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.ctx = ctx;
      this.engineGain = ctx.createGain(); this.engineGain.gain.value = 0;
      const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
      this.osc = ctx.createOscillator(); this.osc.type = 'sawtooth'; this.osc.frequency.value = 62;
      this.osc2 = ctx.createOscillator(); this.osc2.type = 'square'; this.osc2.frequency.value = 31;
      this.osc.connect(filter); this.osc2.connect(filter);
      filter.connect(this.engineGain); this.engineGain.connect(ctx.destination);
      this.osc.start(); this.osc2.start();
    } catch { this.ctx = null; }
  }
  engine(throttle, speed, flying) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const level = flying && !this.muted ? 0.018 + throttle * 0.05 : 0;
    this.engineGain.gain.setTargetAtTime(level, t, 0.12);
    this.osc.frequency.setTargetAtTime(48 + throttle * 74 + speed * 0.08, t, 0.1);
    this.osc2.frequency.setTargetAtTime(24 + throttle * 37, t, 0.1);
  }
  tone(freq, dur = 0.16, type = 'sine', gain = 0.12, when = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.ctx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  ring() { this.tone(880, 0.22, 'sine', 0.14); this.tone(1318, 0.3, 'sine', 0.1, 0.09); }
  miss() { this.tone(196, 0.28, 'triangle', 0.12); }
  thud() { this.tone(64, 0.4, 'sine', 0.3); this.tone(98, 0.25, 'triangle', 0.18, 0.03); }
  drop() { this.tone(660, 0.35, 'sine', 0.08); }
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.13, i * 0.13)); }
  toggleMute() { this.muted = !this.muted; if (this.engineGain) this.engineGain.gain.value = 0; return this.muted; }
}
