// Emberfin Cove sound: every noise is synthesised with WebAudio, no audio files.
// Gentle waves under everything, a plucked cast, splashes, a bite alarm and a
// small harp figure when a fish lands in the creel.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambientStarted = false;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.9;
    this.master.connect(this.ctx.destination);
    return true;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.9;
  }

  tone(freq, dur, { type = 'sine', gain = 0.16, slideTo = null, delay = 0 } = {}) {
    if (!this.ensure()) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, { gain = 0.18, from = 1200, to = 300, delay = 0, q = 0.8 } = {}) {
    if (!this.ensure()) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, to), t0 + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t0);
  }

  startAmbient() {
    if (this.ambientStarted || !this.ensure()) return;
    this.ambientStarted = true;
    // Looping filtered noise, breathing slowly like water against the dock.
    const len = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    const g = this.ctx.createGain();
    g.gain.value = 0.055;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.11;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.028;
    lfo.connect(lfoGain).connect(g.gain);
    src.connect(filter).connect(g).connect(this.master);
    src.start();
    lfo.start();
  }

  cast() { this.noise(0.45, { gain: 0.1, from: 500, to: 2400 }); this.tone(320, 0.3, { type: 'triangle', gain: 0.05, slideTo: 720 }); }
  splash(big = false) { this.noise(big ? 0.5 : 0.3, { gain: big ? 0.26 : 0.15, from: 1600, to: 380 }); }
  nibble() { this.tone(880, 0.09, { type: 'sine', gain: 0.07 }); this.noise(0.12, { gain: 0.05, from: 2000, to: 900 }); }
  bite() { this.tone(1175, 0.16, { type: 'square', gain: 0.07 }); this.tone(1568, 0.22, { type: 'square', gain: 0.07, delay: 0.1 }); this.splash(true); }
  hook() { this.tone(520, 0.18, { type: 'triangle', gain: 0.14, slideTo: 980 }); }
  reelClick() { this.noise(0.04, { gain: 0.045, from: 3200, to: 2600, q: 4 }); }
  strain() { this.tone(140, 0.2, { type: 'sawtooth', gain: 0.035, slideTo: 110 }); }
  snap() { this.noise(0.18, { gain: 0.3, from: 4000, to: 500 }); this.tone(220, 0.4, { type: 'sawtooth', gain: 0.08, slideTo: 70 }); }
  escape() { this.splash(true); this.tone(660, 0.35, { type: 'sine', gain: 0.08, slideTo: 330 }); }
  coin() { this.tone(1568, 0.1, { type: 'square', gain: 0.05 }); this.tone(2093, 0.18, { type: 'square', gain: 0.05, delay: 0.07 }); }
  buy() { this.coin(); this.tone(1047, 0.16, { type: 'triangle', gain: 0.09, delay: 0.05 }); }
  denied() { this.tone(196, 0.18, { type: 'square', gain: 0.06 }); }
  gull() { this.tone(1450, 0.22, { type: 'sine', gain: 0.028, slideTo: 980 }); this.tone(1380, 0.18, { type: 'sine', gain: 0.02, slideTo: 920, delay: 0.26 }); }
  catchFanfare(rarity = 1) {
    const base = [523, 659, 784, 1047, 1319];
    const notes = rarity >= 4 ? base.concat([1568, 2093]) : base.slice(0, 3 + Math.min(2, rarity));
    notes.forEach((f, i) => this.tone(f, 0.42, { type: 'triangle', gain: 0.13, delay: i * 0.09 }));
    this.splash(true);
  }
  dayEnd() { [784, 659, 523, 392].forEach((f, i) => this.tone(f, 0.55, { type: 'triangle', gain: 0.1, delay: i * 0.16 })); }
}
