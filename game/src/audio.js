// audio.js — every sound is synthesised in code with WebAudio.
// No audio files, no network: short oscillator/noise bursts for hits,
// blocks, jumps, specials and the round bell. Silent until the first key
// press (browser autoplay rules), and guarded so a missing AudioContext
// never breaks the game.

export class Audio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this._unlocked = false;
  }

  unlock() {
    if (this._unlocked) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this._unlocked = true;
    } catch { /* no audio, game still plays */ }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch { /* ignore */ }
  }

  _noise(dur, vol, lowpass) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = this.ctx.createGain();
      gain.gain.value = vol;
      src.connect(filter).connect(gain).connect(this.ctx.destination);
      src.start(t);
    } catch { /* ignore */ }
  }

  jab() { this._noise(0.06, 0.25, 1800); this._tone(220, 0.06, 'square', 0.10, 140); }
  heavy() { this._noise(0.12, 0.4, 900); this._tone(140, 0.14, 'sawtooth', 0.16, 60); }
  block() { this._tone(520, 0.07, 'triangle', 0.18, 380); this._noise(0.04, 0.12, 3200); }
  jump() { this._tone(300, 0.12, 'sine', 0.10, 520); }
  special() { this._tone(180, 0.25, 'sawtooth', 0.18, 720); this._noise(0.2, 0.25, 1400); }
  ko() { this._tone(90, 0.6, 'sawtooth', 0.25, 40); this._noise(0.4, 0.4, 500); }
  bell() { this._tone(880, 0.5, 'sine', 0.22, 880); this._tone(1320, 0.4, 'sine', 0.10, 1320); }
  roundWin() { [523, 659, 784].forEach((f, i) => setTimeout(() => this._tone(f, 0.22, 'triangle', 0.16), i * 110)); }
}
