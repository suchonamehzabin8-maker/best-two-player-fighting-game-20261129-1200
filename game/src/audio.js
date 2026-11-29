// Ember Clash — all sound is synthesised with WebAudio, no audio files.
// One job: turn game events into short oscillator / noise blips.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.unlocked = false;
  }

  // Browsers only let audio start after a user gesture; call from any key/click.
  unlock() {
    if (this.unlocked) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.32;
      this.master.connect(this.ctx.destination);
      this.unlocked = true;
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.32;
    return this.muted;
  }

  _tone(freqStart, freqEnd, seconds, type, volume) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  _noise(seconds, volume, lowpass) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
  }

  ui() { this._tone(660, 880, 0.08, 'square', 0.12); }
  select() { this._tone(440, 660, 0.1, 'square', 0.16); this._tone(660, 990, 0.14, 'square', 0.12); }
  bell() { this._tone(1180, 1150, 0.5, 'sine', 0.25); this._tone(1760, 1740, 0.4, 'sine', 0.12); }
  punch() { this._noise(0.09, 0.5, 900); this._tone(180, 70, 0.09, 'sine', 0.4); }
  kick() { this._noise(0.14, 0.55, 600); this._tone(140, 50, 0.14, 'sine', 0.45); }
  sweep() { this._noise(0.12, 0.4, 1200); }
  block() { this._tone(1400, 900, 0.06, 'square', 0.14); this._noise(0.05, 0.2, 3000); }
  whiff() { this._noise(0.07, 0.16, 1800); }
  jump() { this._tone(280, 520, 0.12, 'sine', 0.12); }
  special() { this._noise(0.35, 0.4, 2400); this._tone(220, 880, 0.3, 'sawtooth', 0.16); }
  fireball() { this._noise(0.3, 0.35, 1500); this._tone(180, 60, 0.3, 'sawtooth', 0.2); }
  ko() {
    this._noise(0.5, 0.7, 400);
    this._tone(90, 30, 0.5, 'sine', 0.6);
    this._tone(1180, 1150, 0.7, 'sine', 0.2);
  }
  roundWin() { this._tone(523, 523, 0.12, 'square', 0.16); this._tone(659, 659, 0.12, 'square', 0.16); this._tone(784, 784, 0.3, 'square', 0.18); }
}
