// Zero-dependency Web Audio API engine (iOS Safari compatible, Subway Surfers punchy SFX + Kazakh runner groove)
export class AudioManager {
  constructor(muted = false) {
    this.ctx = null;
    this.muted = muted;
    this.coinCombo = 0;
    this.lastCoinTime = 0;
    this.musicTimer = null;
    this.musicStep = 0;
    this.isPlayingMusic = false;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (muted) this.stopMusic();
  }

  _tone(freq, duration, type = 'sine', volume = 0.14, slideTo = null, delay = 0) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _noise(duration, volume = 0.11, filterFreq = 900) {
    if (this.muted || !this.ctx) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
  }

  playWhistleStart() {
    // Classic Subway Surfers inspector whistle at launch!
    this._tone(1950, 0.14, 'sine', 0.12, 2350, 0);
    this._tone(2350, 0.22, 'sine', 0.12, 1850, 0.14);
  }

  playSwipe() {
    this._tone(280, 0.08, 'triangle', 0.11, 540);
    this._noise(0.055, 0.055, 1900);
  }

  playJump(superJump = false) {
    const start = superJump ? 280 : 210;
    const end = superJump ? 860 : 620;
    this._tone(start, 0.17, 'sine', 0.16, end);
    this._tone(start * 1.5, 0.12, 'triangle', 0.08, end * 1.1, 0.025);
  }

  playLand() {
    this._tone(110, 0.07, 'sine', 0.09, 55);
  }

  playRoll() {
    this._tone(380, 0.13, 'sawtooth', 0.075, 115);
    this._noise(0.11, 0.07, 750);
  }

  playCoin() {
    const now = performance.now();
    this.coinCombo = now - this.lastCoinTime < 420 ? Math.min(this.coinCombo + 1, 11) : 0;
    this.lastCoinTime = now;
    const notes = [587.3, 659.3, 784.0, 880.0, 1046.5, 1174.7, 1318.5, 1568.0, 1760.0, 2093.0, 2349.3, 2637.0];
    const base = notes[this.coinCombo];
    this._tone(base, 0.1, 'sine', 0.13);
    this._tone(base * 1.5, 0.11, 'triangle', 0.065, null, 0.025);
  }

  playBoost(type = 'kumys') {
    if (type === 'kumys') {
      this._tone(330, 0.11, 'sawtooth', 0.12, 660, 0);
      this._tone(440, 0.13, 'sawtooth', 0.12, 880, 0.07);
      this._tone(660, 0.3, 'triangle', 0.16, 1320, 0.14);
    } else if (type === 'magnet') {
      this._tone(440, 0.14, 'sine', 0.14, 880, 0);
      this._tone(659, 0.2, 'sine', 0.14, 1318, 0.08);
    } else {
      this._tone(200, 0.11, 'square', 0.1, 560, 0);
      this._tone(560, 0.18, 'triangle', 0.14, 840, 0.07);
    }
  }

  playShieldBreak() {
    this._noise(0.26, 0.24, 650);
    this._tone(540, 0.25, 'sawtooth', 0.15, 110);
    this._tone(820, 0.2, 'triangle', 0.12, 220, 0.04);
  }

  playStumble() {
    this._tone(175, 0.18, 'sawtooth', 0.18, 60);
    this._noise(0.14, 0.16, 420);
    this.playAlphardHorn();
  }

  playAlphardHorn() {
    this._tone(415, 0.13, 'sawtooth', 0.065, null, 0.02);
    this._tone(523, 0.13, 'sawtooth', 0.065, null, 0.02);
    this._tone(415, 0.17, 'sawtooth', 0.065, null, 0.19);
    this._tone(523, 0.17, 'sawtooth', 0.065, null, 0.19);
  }

  playCaught() {
    this._noise(0.22, 0.2, 350);
    this._tone(320, 0.15, 'sawtooth', 0.16, 175, 0);
    this._tone(210, 0.22, 'sawtooth', 0.16, 95, 0.13);
    this._tone(130, 0.35, 'square', 0.14, 55, 0.28);
  }

  playVictory() {
    const melody = [
      [523.25, 0.13, 0],
      [659.25, 0.13, 0.11],
      [783.99, 0.13, 0.22],
      [1046.5, 0.34, 0.33],
      [880.0, 0.14, 0.58],
      [1046.5, 0.55, 0.72]
    ];
    for (const [f, d, t] of melody) {
      this._tone(f, d, 'triangle', 0.16, null, t);
      this._tone(f * 0.5, d, 'sine', 0.09, null, t);
    }
  }

  playBuy() {
    this._tone(587.3, 0.08, 'triangle', 0.13, null, 0);
    this._tone(880.0, 0.15, 'triangle', 0.15, null, 0.07);
  }

  playClick() {
    this._tone(520, 0.045, 'triangle', 0.085, 660);
  }

  startMusic() {
    if (this.muted || this.isPlayingMusic) return;
    this.unlock();
    this.isPlayingMusic = true;
    this.musicStep = 0;

    const bassLine = [110, 0, 110, 0, 146.8, 0, 110, 0, 130.8, 0, 130.8, 0, 164.8, 0, 146.8, 0];
    const leadLine = [440, 0, 523.25, 587.3, 659.25, 0, 587.3, 523.25, 440, 0, 392.0, 440, 523.25, 587.3, 659.25, 0];

    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const step = this.musicStep % 16;
      if (step % 4 === 0) this._tone(118, 0.085, 'sine', 0.11, 40);
      if (step === 4 || step === 12) this._noise(0.055, 0.055, 1850);
      if (step % 2 === 1) this._noise(0.02, 0.02, 6200);
      if (bassLine[step] > 0) this._tone(bassLine[step], 0.11, 'triangle', 0.072);
      if (leadLine[step] > 0) this._tone(leadLine[step], 0.1, 'triangle', 0.048, leadLine[step] * 0.995);
      this.musicStep++;
    }, 110);
  }

  stopMusic() {
    this.isPlayingMusic = false;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
