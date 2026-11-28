// WebAudio music and sound effects, all synthesized — no audio files.
// A soft music-box waltz in C major over a warm pad, plus gobbles, coins,
// thuds and the moonrise chime. Starts only after a user gesture.
export const AudioBus = {
  ctx: null,
  muted: false,
  musicTimer: null,
  melody: [72, 76, 79, 76, 74, 76, 79, 84, 79, 76, 74, 72, 67, 72, 76, 79],
  step: 0,

  ensure() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
    } catch (e) { this.ctx = null; }
  },

  toggleMute() {
    this.muted = !this.muted;
    if (this.ctx) this.ctx.suspend();
    if (!this.muted && this.ctx) this.ctx.resume();
    return this.muted;
  },

  tone(freq, dur, type, vol, when) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + (when || 0);
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(this.ctx.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  },

  startMusic() {
    this.ensure();
    if (!this.ctx || this.musicTimer) return;
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx) return;
      const n = this.melody[this.step % this.melody.length];
      const f = 440 * Math.pow(2, (n - 69) / 12);
      this.tone(f, 0.42, 'triangle', 0.05);
      if (this.step % 4 === 0) this.tone(f / 2, 0.9, 'sine', 0.035);
      this.step++;
    }, 340);
  },

  gobble() {
    this.ensure();
    if (!this.ctx || this.muted) return;
    [0, 0.09, 0.18, 0.3].forEach((d, i) => {
      this.tone(i === 3 ? 420 : 300, 0.12, 'square', 0.06, d);
    });
  },

  coin(gold) {
    this.tone(gold ? 1320 : 990, 0.14, 'sine', 0.09);
    this.tone(gold ? 1760 : 1320, 0.2, 'sine', 0.07, 0.05);
  },

  jump() { this.tone(520, 0.16, 'sine', 0.06); },
  slide() { this.tone(240, 0.25, 'sawtooth', 0.04); },
  hit() { this.tone(140, 0.3, 'sawtooth', 0.14); this.tone(90, 0.35, 'square', 0.1, 0.02); },
  burst() {
    this.tone(700, 0.2, 'triangle', 0.1);
    this.tone(1050, 0.3, 'triangle', 0.08, 0.06);
  },
  pardon() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.5, 'sine', 0.09, i * 0.12));
  },
  rush() {
    this.tone(392, 0.18, 'triangle', 0.1);
    this.tone(523, 0.18, 'triangle', 0.1, 0.14);
    this.tone(659, 0.3, 'triangle', 0.1, 0.28);
  },
  win() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.45, 'triangle', 0.09, i * 0.13));
  },
};
