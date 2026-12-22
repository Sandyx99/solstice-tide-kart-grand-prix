// All sound is synthesized with WebAudio — no audio files.
// Audio starts only after a user gesture; screenshot/autotest modes stay silent.

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.settings = { music: true, sfx: true, volume: 0.8 };
    this.engineOsc = null;
    this.engineGain = null;
    this.driftGain = null;
    this.musicTimer = 0;
    this.noteIndex = 0;
    this.enabled = true;
  }

  configure(settings) {
    this.settings = settings;
    if (this.master) this.master.gain.value = settings.volume * 0.9;
  }

  unlock() {
    if (!this.enabled || this.ctx) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.settings.volume * 0.9;
      this.master.connect(this.ctx.destination);
      this.startEngine();
    } catch (e) {
      this.ctx = null;
    }
  }

  startEngine() {
    const ctx = this.ctx;
    this.engineOsc = ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 60;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineOsc.connect(filter).connect(this.engineGain).connect(this.master);
    this.engineOsc.start();

    // Looping noise for drift screech, gain driven by gameplay.
    const len = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buffer;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1400;
    bp.Q.value = 2.5;
    this.driftGain = ctx.createGain();
    this.driftGain.gain.value = 0;
    noise.connect(bp).connect(this.driftGain).connect(this.master);
    noise.start();
  }

  // Called every frame while racing.
  updateEngine(speedPercent, drifting, boosting) {
    if (!this.ctx || !this.engineOsc) return;
    const t = this.ctx.currentTime;
    const on = this.settings.sfx;
    this.engineOsc.frequency.setTargetAtTime(55 + speedPercent * 165 + (boosting ? 40 : 0), t, 0.05);
    this.engineGain.gain.setTargetAtTime(on ? 0.028 + speedPercent * 0.05 : 0, t, 0.08);
    this.driftGain.gain.setTargetAtTime(on && drifting ? 0.055 : 0, t, 0.05);
  }

  stopEngine() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (this.engineGain) this.engineGain.gain.setTargetAtTime(0, t, 0.1);
    if (this.driftGain) this.driftGain.gain.setTargetAtTime(0, t, 0.1);
  }

  tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
    if (!this.ctx || !this.settings.sfx) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noiseBurst(dur, vol, freq) {
    if (!this.ctx || !this.settings.sfx || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
    src.stop(ctx.currentTime + dur + 0.02);
  }

  pickup() { this.tone(880, 0.12, 'triangle', 0.18, 1320); this.tone(1320, 0.16, 'triangle', 0.12, null, 0.07); }
  coin() { this.tone(1560, 0.09, 'square', 0.05, 2090); }
  useItem() { this.tone(520, 0.14, 'triangle', 0.16, 780); }
  boost() { this.noiseBurst(0.45, 0.16, 900); this.tone(220, 0.4, 'sawtooth', 0.06, 660); }
  driftBoost(tier) { this.tone(440 + tier * 220, 0.25, 'triangle', 0.18, 880 + tier * 330); this.noiseBurst(0.3, 0.1, 1600); }
  hit() { this.noiseBurst(0.25, 0.2, 300); this.tone(180, 0.3, 'square', 0.12, 70); }
  shieldPop() { this.tone(1180, 0.2, 'sine', 0.18, 420); }
  bump() { this.noiseBurst(0.12, 0.1, 500); }
  countBeep(final) { this.tone(final ? 1046 : 523, final ? 0.5 : 0.18, 'square', 0.14); }
  lap() { this.tone(784, 0.14, 'triangle', 0.16); this.tone(1046, 0.2, 'triangle', 0.16, null, 0.12); }
  warning() { this.tone(1175, 0.11, 'square', 0.08); this.tone(1175, 0.11, 'square', 0.08, null, 0.16); }
  click() { this.tone(660, 0.06, 'triangle', 0.1); }

  fanfare() {
    if (!this.ctx || !this.settings.sfx) return;
    const notes = [523, 659, 784, 1046, 784, 1046];
    notes.forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.17, null, i * 0.16));
    this.noiseBurst(0.7, 0.05, 3000);
  }

  // Gentle sunset synth loop: pentatonic plucks over a soft bass.
  updateMusic(dt, racing) {
    if (!this.ctx || !this.settings.music) return;
    this.musicTimer -= dt;
    if (this.musicTimer > 0) return;
    const scale = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3];
    const melody = [4, 5, 7, 5, 4, 2, 3, 2, 4, 5, 4, 3, 2, 1, 2, 0];
    const step = racing ? 0.34 : 0.46;
    this.musicTimer = step;
    const idx = melody[this.noteIndex % melody.length];
    this.noteIndex++;
    // Bypass the sfx gate for music by toggling through tone's check manually.
    const sfxWas = this.settings.sfx;
    this.settings.sfx = true;
    this.tone(scale[idx], 0.5, 'triangle', 0.055);
    if (this.noteIndex % 4 === 0) this.tone(scale[0] / 2, 1.4, 'sine', 0.07);
    if (this.noteIndex % 8 === 4) this.tone(scale[3] / 2, 1.4, 'sine', 0.05);
    this.settings.sfx = sfxWas;
  }
}

export const audio = new AudioEngine();
