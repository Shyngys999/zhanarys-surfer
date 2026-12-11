// Zero-dependency Web Audio API sound & music engine (iOS Safari compatible)
export class SoundEngine {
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
    if (muted) {
      this.stopMusic();
    }
  }

  _tone(freq, duration, type = 'sine', volume = 0.15, slideTo = null, delay = 0) {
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
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _noise(duration, volume = 0.12, filterFreq = 900) {
    if (this.muted || !this.ctx) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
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

  playSwipe() {
    this._tone(260, 0.09, 'triangle', 0.12, 460);
    this._noise(0.06, 0.05, 1600);
  }

  playJump() {
    this._tone(220, 0.18, 'sine', 0.16, 620);
    this._tone(330, 0.12, 'triangle', 0.08, 720, 0.03);
  }

  playRoll() {
    this._tone(360, 0.14, 'sawtooth', 0.08, 120);
    this._noise(0.11, 0.07, 700);
  }

  playCoin() {
    const now = performance.now();
    if (now - this.lastCoinTime < 420) {
      this.coinCombo = Math.min(this.coinCombo + 1, 10);
    } else {
      this.coinCombo = 0;
    }
    this.lastCoinTime = now;
    // Pentatonic climbing scale for addictive Subway Surfers coin feel
    const notes = [587.3, 659.3, 784.0, 880.0, 1046.5, 1174.7, 1318.5, 1568.0, 1760.0, 2093.0, 2349.3];
    const base = notes[this.coinCombo];
    this._tone(base, 0.11, 'sine', 0.13);
    this._tone(base * 1.5, 0.12, 'triangle', 0.07, null, 0.03);
  }

  playBoost(type = 'kumys') {
    if (type === 'kumys') {
      this._tone(330, 0.12, 'sawtooth', 0.12, 660, 0);
      this._tone(440, 0.14, 'sawtooth', 0.12, 880, 0.08);
      this._tone(660, 0.28, 'triangle', 0.16, 1320, 0.16);
    } else if (type === 'magnet') {
      this._tone(440, 0.15, 'sine', 0.14, 880, 0);
      this._tone(659, 0.2, 'sine', 0.14, 1318, 0.09);
    } else {
      // Hoverboard
      this._tone(180, 0.12, 'square', 0.1, 520, 0);
      this._tone(520, 0.18, 'triangle', 0.14, 780, 0.08);
    }
  }

  playShieldBreak() {
    this._noise(0.24, 0.22, 600);
    this._tone(520, 0.25, 'sawtooth', 0.14, 110);
    this._tone(780, 0.2, 'triangle', 0.12, 220, 0.05);
  }

  playStumble() {
    this._tone(160, 0.18, 'sawtooth', 0.18, 65);
    this._noise(0.14, 0.16, 400);
    this.playAlphardHorn();
  }

  playAlphardHorn() {
    // Classic Japanese dual-tone executive car horn
    this._tone(415, 0.14, 'sawtooth', 0.07, null, 0.02);
    this._tone(523, 0.14, 'sawtooth', 0.07, null, 0.02);
    this._tone(415, 0.18, 'sawtooth', 0.07, null, 0.2);
    this._tone(523, 0.18, 'sawtooth', 0.07, null, 0.2);
  }

  playCaught() {
    this._noise(0.22, 0.2, 350);
    this._tone(320, 0.16, 'sawtooth', 0.16, 180, 0);
    this._tone(210, 0.22, 'sawtooth', 0.16, 95, 0.14);
    this._tone(130, 0.35, 'square', 0.14, 55, 0.3);
  }

  playVictory() {
    const melody = [
      [523.25, 0.14, 0],
      [659.25, 0.14, 0.12],
      [783.99, 0.14, 0.24],
      [1046.5, 0.35, 0.36],
      [880.0, 0.14, 0.62],
      [1046.5, 0.55, 0.76]
    ];
    for (const [f, d, t] of melody) {
      this._tone(f, d, 'triangle', 0.16, null, t);
      this._tone(f * 0.5, d, 'sine', 0.09, null, t);
    }
  }

  playBuy() {
    this._tone(587.3, 0.09, 'triangle', 0.13, null, 0);
    this._tone(880.0, 0.15, 'triangle', 0.15, null, 0.08);
  }

  playClick() {
    this._tone(520, 0.05, 'triangle', 0.09, 640);
  }

  startMusic() {
    if (this.muted || this.isPlayingMusic) return;
    this.unlock();
    this.isPlayingMusic = true;
    this.musicStep = 0;

    // Energetic Kazakh-dombra-inspired pentatonic arcade groove (138 BPM, 16th steps)
    const bassLine = [
      110, 0, 110, 0, 146.8, 0, 110, 0,
      130.8, 0, 130.8, 0, 164.8, 0, 146.8, 0
    ];
    const dombraLead = [
      440, 0, 523.25, 587.3, 659.25, 0, 587.3, 523.25,
      440, 0, 392.0, 440, 523.25, 587.3, 659.25, 0
    ];

    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const step = this.musicStep % 16;
      // Kick on 0, 4, 8, 12
      if (step % 4 === 0) {
        this._tone(115, 0.09, 'sine', 0.11, 42);
      }
      // Snare / clap on 4, 12
      if (step === 4 || step === 12) {
        this._noise(0.06, 0.055, 1800);
      }
      // Hi-hat on off-beats
      if (step % 2 === 1) {
        this._noise(0.025, 0.022, 6000);
      }
      // Bass
      const b = bassLine[step];
      if (b > 0) {
        this._tone(b, 0.12, 'triangle', 0.075);
      }
      // Dombra pluck lead
      const lead = dombraLead[step];
      if (lead > 0) {
        this._tone(lead, 0.11, 'triangle', 0.052, lead * 0.995);
      }
      this.musicStep++;
    }, 115);
  }

  stopMusic() {
    this.isPlayingMusic = false;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
