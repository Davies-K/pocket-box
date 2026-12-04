import type { PadId } from "./pads";

/**
 * All nine kit sounds are synthesised live with the Web Audio API, so there are
 * no sample files to load or license and every hit is sample-accurate.
 */
export class DrumEngine {
  readonly ctx: AudioContext;
  readonly master: GainNode;
  readonly recordDest: MediaStreamAudioDestinationNode;
  private noise: AudioBuffer;
  private openHatGain: GainNode | null = null;
  private drive: WaveShaperNode;

  constructor() {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new Ctx({ latencyHint: "interactive" });
    // Soft-clip limiter. A WaveShaper adds no delay, unlike DynamicsCompressor's ~6 ms look-ahead.
    const limiter = this.ctx.createWaveShaper();
    const lim = new Float32Array(2048);
    for (let i = 0; i < 2048; i++) {
      const x = (i / 2047) * 2 - 1;
      lim[i] = Math.tanh(x * 1.2) / Math.tanh(1.2);
    }
    limiter.curve = lim;
    limiter.oversample = "none";
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.85;
    this.master.connect(limiter);
    limiter.connect(this.ctx.destination);
    this.recordDest = this.ctx.createMediaStreamDestination();
    limiter.connect(this.recordDest);

    // white noise, 2 s
    const len = this.ctx.sampleRate * 2;
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    // soft saturation for the 808
    this.drive = this.ctx.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) {
      const x = (i / 1023) * 2 - 1;
      curve[i] = Math.tanh(x * 2.2);
    }
    this.drive.curve = curve;
    this.drive.connect(this.master);
  }

  get now() {
    return this.ctx.currentTime;
  }

  /** Seconds between scheduling a sound and it reaching your ears (device + processing). */
  get latency() {
    return (this.ctx.outputLatency || 0) + (this.ctx.baseLatency || 0);
  }

  resume() {
    if (this.ctx.state !== "running") return this.ctx.resume();
    return Promise.resolve();
  }

  setMuted(muted: boolean) {
    this.master.gain.setTargetAtTime(muted ? 0 : 0.85, this.ctx.currentTime, 0.02);
  }

  play(id: PadId, time = this.ctx.currentTime, velocity = 1) {
    const t = Math.max(time, this.ctx.currentTime);
    switch (id) {
      case "kick":
        return this.kick(t, velocity);
      case "bass808":
        return this.bass808(t, velocity);
      case "snare":
        return this.snare(t, velocity);
      case "clap":
        return this.clap(t, velocity);
      case "hat":
        return this.hat(t, velocity, false);
      case "openhat":
        return this.hat(t, velocity, true);
      case "crash":
        return this.crash(t, velocity);
      case "rim":
        return this.rim(t, velocity);
      case "shaker":
        return this.shaker(t, velocity);
    }
  }

  click(time: number, accent: boolean) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = "sine";
    o.frequency.value = accent ? 2200 : 1500;
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(accent ? 0.5 : 0.3, time + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.04);
    o.connect(g).connect(this.master);
    o.start(time);
    o.stop(time + 0.05);
  }

  // ---------- voices ----------

  private env(time: number, peak: number, decay: number, attack = 0.001) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(peak, time + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, time + attack + decay);
    return g;
  }

  private noiseSrc(time: number, dur: number) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    s.start(time, Math.random() * 1.5);
    s.stop(time + dur);
    return s;
  }

  private filter(type: BiquadFilterType, freq: number, q = 0.7) {
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    return f;
  }

  private kick(t: number, v: number) {
    const o = this.ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(160, t);
    o.frequency.exponentialRampToValueAtTime(52, t + 0.09);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.4);
    const g = this.env(t, 1.0 * v, 0.45);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 0.5);
    // beater click
    const n = this.noiseSrc(t, 0.02);
    const hp = this.filter("highpass", 3000);
    n.connect(hp).connect(this.env(t, 0.25 * v, 0.012)).connect(this.master);
  }

  private bass808(t: number, v: number) {
    const o = this.ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(110, t);
    o.frequency.exponentialRampToValueAtTime(49, t + 0.07);
    o.frequency.linearRampToValueAtTime(46, t + 1.2);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.75 * v, t + 0.004);
    g.gain.setValueAtTime(0.75 * v, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
    o.connect(g).connect(this.drive);
    o.start(t);
    o.stop(t + 1.35);
  }

  private snare(t: number, v: number) {
    const n = this.noiseSrc(t, 0.3);
    const hp = this.filter("highpass", 1200);
    const bp = this.filter("peaking", 5000, 1);
    bp.gain.value = 6;
    n.connect(hp).connect(bp).connect(this.env(t, 0.6 * v, 0.2)).connect(this.master);
    for (const [f, a] of [
      [185, 0.45],
      [330, 0.25],
    ]) {
      const o = this.ctx.createOscillator();
      o.type = "triangle";
      o.frequency.setValueAtTime(f * 1.4, t);
      o.frequency.exponentialRampToValueAtTime(f, t + 0.03);
      o.connect(this.env(t, a * v, 0.1)).connect(this.master);
      o.start(t);
      o.stop(t + 0.15);
    }
  }

  private clap(t: number, v: number) {
    const n = this.noiseSrc(t, 0.4);
    const bp = this.filter("bandpass", 1300, 1.2);
    const hp = this.filter("highpass", 700);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    // three fast slaps, then the room tail
    for (const off of [0, 0.011, 0.022]) {
      g.gain.setValueAtTime(0.9 * v, t + off);
      g.gain.exponentialRampToValueAtTime(0.08, t + off + 0.009);
    }
    g.gain.setValueAtTime(0.7 * v, t + 0.032);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    n.connect(hp).connect(bp).connect(g).connect(this.master);
  }

  private metal(t: number, dur: number) {
    // classic 808-style metallic source: six detuned squares
    const sum = this.ctx.createGain();
    sum.gain.value = 0.18;
    const base = 40;
    for (const r of [2, 3, 4.16, 5.43, 6.79, 8.21]) {
      const o = this.ctx.createOscillator();
      o.type = "square";
      o.frequency.value = base * r;
      o.connect(sum);
      o.start(t);
      o.stop(t + dur);
    }
    return sum;
  }

  private hat(t: number, v: number, open: boolean) {
    // a closed hat chokes the ringing open hat
    if (this.openHatGain) {
      const g = this.openHatGain.gain;
      g.cancelScheduledValues(t);
      g.setTargetAtTime(0.0001, t, 0.01);
      this.openHatGain = null;
    }
    const dur = open ? 0.45 : 0.06;
    const src = this.metal(t, dur + 0.05);
    const bp = this.filter("bandpass", 10000, 0.8);
    const hp = this.filter("highpass", 7000);
    const g = this.env(t, (open ? 0.55 : 0.45) * v, dur);
    src.connect(bp).connect(hp).connect(g).connect(this.master);
    const n = this.noiseSrc(t, dur + 0.05);
    const nhp = this.filter("highpass", 8000);
    n.connect(nhp).connect(this.env(t, 0.12 * v, dur)).connect(this.master);
    if (open) this.openHatGain = g;
  }

  private crash(t: number, v: number) {
    const dur = 1.8;
    const src = this.metal(t, dur);
    const hp = this.filter("highpass", 5000);
    src.connect(hp).connect(this.env(t, 0.35 * v, dur)).connect(this.master);
    const n = this.noiseSrc(t, dur);
    const nhp = this.filter("highpass", 4000);
    const peak = this.filter("peaking", 8000, 0.8);
    peak.gain.value = 5;
    n.connect(nhp).connect(peak).connect(this.env(t, 0.45 * v, dur, 0.004)).connect(this.master);
  }

  private rim(t: number, v: number) {
    for (const [f, a, type] of [
      [1700, 0.4, "square"],
      [820, 0.35, "triangle"],
    ] as const) {
      const o = this.ctx.createOscillator();
      o.type = type;
      o.frequency.value = f;
      const bp = this.filter("bandpass", f, 3);
      o.connect(bp).connect(this.env(t, a * v, 0.035)).connect(this.master);
      o.start(t);
      o.stop(t + 0.06);
    }
    const n = this.noiseSrc(t, 0.03);
    n.connect(this.filter("highpass", 2500)).connect(this.env(t, 0.3 * v, 0.015)).connect(this.master);
  }

  private shaker(t: number, v: number) {
    const n = this.noiseSrc(t, 0.15);
    const bp = this.filter("bandpass", 6500, 1.5);
    const hp = this.filter("highpass", 4000);
    n.connect(bp).connect(hp).connect(this.env(t, 0.5 * v, 0.1, 0.006)).connect(this.master);
  }
}
