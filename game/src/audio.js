// Stillwater Days — all sound is synthesised live with WebAudio. No audio
// files, no network: a plip, a splash, a reel tick, a catch chime and coins.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambientOn = false;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  _noise(dur, vol, lowpass) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t0);
  }

  plip() { this._tone(620, 0.09, 'sine', 0.12, 320); }
  cast() { this._noise(0.28, 0.10, 2400); this._tone(300, 0.22, 'sine', 0.05, 520); }
  splash() { this._noise(0.35, 0.22, 900); this._tone(180, 0.18, 'sine', 0.10, 60); }
  bite() { this._tone(880, 0.12, 'square', 0.10, 880); this._tone(1174, 0.14, 'square', 0.09, 1174); }
  reelTick() { this._tone(1400 + Math.random() * 300, 0.03, 'square', 0.045); }
  snap() { this._noise(0.18, 0.25, 3000); this._tone(220, 0.25, 'sawtooth', 0.12, 50); }
  catchChime() {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => this._tone(f, 0.35, 'triangle', 0.12), i * 90);
    });
  }
  coin() { this._tone(988, 0.08, 'triangle', 0.10); setTimeout(() => this._tone(1318, 0.16, 'triangle', 0.10), 70); }
  buy() { this._tone(392, 0.12, 'triangle', 0.10); setTimeout(() => this._tone(523, 0.2, 'triangle', 0.10), 90); }
  error() { this._tone(160, 0.18, 'sawtooth', 0.08, 110); }

  // A slow two-note pad for the lake. Started once, on first user gesture.
  startAmbient() {
    if (!this.ctx || this.muted || this.ambientOn) return;
    this.ambientOn = true;
    const notes = [196.0, 246.9, 293.7];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const gain = this.ctx.createGain();
      gain.gain.value = 0.0;
      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = 0.05 + i * 0.02;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 0.012;
      lfo.connect(lfoGain).connect(gain.gain);
      osc.connect(gain).connect(this.ctx.destination);
      gain.gain.linearRampToValueAtTime(0.02, this.ctx.currentTime + 3 + i);
      osc.start();
      lfo.start();
    });
  }
}
