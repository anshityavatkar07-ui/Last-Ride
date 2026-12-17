import { saveSystem } from './SaveSystem.js';

class AudioSystem {
  constructor() {
    this.ctx = null;
    this.engineOsc = null;
    this.engineSubOsc = null;
    this.engineGain = null;
    this.engineFilter = null;
    this.engineRunning = false;
    this.musicTimer = null;
    this.musicChapter = 1;
    this.musicPlaying = false;
    this.stepIndex = 0;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  getSfxVol() {
    const s = saveSystem.getData().settings;
    if (s.muted) return 0;
    return s.sfxVolume ?? 0.85;
  }

  getMusicVol() {
    const s = saveSystem.getData().settings;
    if (s.muted) return 0;
    return s.musicVolume ?? 0.65;
  }

  playClick() {
    this.playTone(620, 420, 0.06, 'triangle', 0.14);
  }

  playHover() {
    this.playTone(520, 580, 0.035, 'sine', 0.06);
  }

  playCoin() {
    const ctx = this.ensureContext();
    const vol = this.getSfxVol();
    if (!ctx || vol <= 0.01) return;
    const now = ctx.currentTime;
    this._scheduleBeep(now, 987.77, 0.07, 'sine', 0.16 * vol);
    this._scheduleBeep(now + 0.06, 1318.51, 0.14, 'sine', 0.18 * vol);
  }

  playPickup(type = 'fuel') {
    const ctx = this.ensureContext();
    const vol = this.getSfxVol();
    if (!ctx || vol <= 0.01) return;
    const now = ctx.currentTime;
    if (type === 'key' || type === 'photo') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this._scheduleBeep(now + i * 0.06, f, 0.18, 'triangle', 0.16 * vol);
      });
    } else if (type === 'nitro') {
      this.playTone(440, 1180, 0.22, 'sawtooth', 0.16 * vol);
    } else {
      this.playTone(280, 560, 0.18, 'triangle', 0.18 * vol);
    }
  }

  playJump() {
    this.playTone(170, 390, 0.18, 'sine', 0.18);
  }

  playLanding(impact = 0.5) {
    const strength = Math.min(1, Math.max(0.2, impact));
    this.playTone(125 * strength + 50, 42, 0.16, 'triangle', 0.25 * strength);
    this.playNoise(0.1, 400, 0.14 * strength);
  }

  playStuntFlip(combo = 1) {
    const ctx = this.ensureContext();
    const vol = this.getSfxVol();
    if (!ctx || vol <= 0.01) return;
    const now = ctx.currentTime;
    const pitchBoost = Math.min(1.5, 1 + (combo - 1) * 0.12);
    this._scheduleBeep(now, 440 * pitchBoost, 0.08, 'triangle', 0.16 * vol);
    this._scheduleBeep(now + 0.07, 659.25 * pitchBoost, 0.11, 'triangle', 0.18 * vol);
    this._scheduleBeep(now + 0.14, 880 * pitchBoost, 0.18, 'sine', 0.18 * vol);
  }

  playPerfectLanding(combo = 1) {
    const ctx = this.ensureContext();
    const vol = this.getSfxVol();
    if (!ctx || vol <= 0.01) return;
    const now = ctx.currentTime;
    const mult = Math.min(1.4, 1 + (combo - 1) * 0.08);
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this._scheduleBeep(now + i * 0.045, f * mult, 0.2, 'sine', 0.15 * vol);
    });
  }

  playComboCashIn() {
    this.playTone(580, 1160, 0.22, 'triangle', 0.17);
  }

  playNearMiss() {
    this.playTone(900, 340, 0.14, 'sawtooth', 0.11);
    this.playNoise(0.08, 2200, 0.08);
  }

  playThunder() {
    this.playNoise(0.75, 220, 0.34);
    this.playTone(92, 34, 0.7, 'sawtooth', 0.22);
  }

  playBrake() {
    this.playNoise(0.08, 1800, 0.06);
  }

  playNitroBurst() {
    this.playNoise(0.24, 950, 0.18);
    this.playTone(140, 320, 0.24, 'sawtooth', 0.14);
  }

  playCheckpoint() {
    const ctx = this.ensureContext();
    const vol = this.getSfxVol();
    if (!ctx || vol <= 0.01) return;
    const now = ctx.currentTime;
    this._scheduleBeep(now, 587.33, 0.1, 'triangle', 0.16 * vol);
    this._scheduleBeep(now + 0.09, 880, 0.22, 'triangle', 0.18 * vol);
  }

  playCrash() {
    this.playNoise(0.45, 550, 0.36);
    this.playTone(140, 36, 0.4, 'sawtooth', 0.28);
  }

  playUpgrade() {
    const ctx = this.ensureContext();
    const vol = this.getSfxVol();
    if (!ctx || vol <= 0.01) return;
    const now = ctx.currentTime;
    [440, 554.37, 659.25].forEach((f, i) => {
      this._scheduleBeep(now + i * 0.055, f, 0.15, 'triangle', 0.16 * vol);
    });
  }

  playVictory() {
    const ctx = this.ensureContext();
    const vol = this.getSfxVol();
    if (!ctx || vol <= 0.01) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this._scheduleBeep(now + i * 0.1, f, 0.32, 'triangle', 0.18 * vol);
    });
  }

  startEngine() {
    const ctx = this.ensureContext();
    if (!ctx || this.engineRunning) return;
    this.engineOsc = ctx.createOscillator();
    this.engineSubOsc = ctx.createOscillator();
    this.engineFilter = ctx.createBiquadFilter();
    this.engineGain = ctx.createGain();

    this.engineOsc.type = 'sawtooth';
    this.engineSubOsc.type = 'triangle';
    this.engineOsc.frequency.value = 58;
    this.engineSubOsc.frequency.value = 29;

    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 280;
    this.engineFilter.Q.value = 2.5;

    this.engineGain.gain.value = 0;

    this.engineOsc.connect(this.engineFilter);
    this.engineSubOsc.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(ctx.destination);

    this.engineOsc.start();
    this.engineSubOsc.start();
    this.engineRunning = true;
  }

  updateEngine(speedRatio = 0, throttle = false, nitro = false, paused = false) {
    if (!this.engineRunning || !this.ctx) return;
    const vol = this.getSfxVol();
    const now = this.ctx.currentTime;
    if (paused || vol <= 0.01) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.05);
      return;
    }
    const baseFreq = 46 + speedRatio * 95 + (throttle ? 16 : 0) + (nitro ? 34 : 0);
    const cutoff = 220 + speedRatio * 680 + (nitro ? 450 : 0);
    const targetGain = (0.045 + speedRatio * 0.055 + (throttle ? 0.02 : 0) + (nitro ? 0.03 : 0)) * vol;

    this.engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.05);
    this.engineSubOsc.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.05);
    this.engineFilter.frequency.setTargetAtTime(cutoff, now, 0.06);
    this.engineGain.gain.setTargetAtTime(targetGain, now, 0.06);
  }

  stopEngine() {
    if (!this.engineRunning) return;
    try {
      this.engineOsc.stop();
      this.engineSubOsc.stop();
      this.engineOsc.disconnect();
      this.engineSubOsc.disconnect();
      this.engineGain.disconnect();
    } catch {
      // Ignore cleanup errors
    }
    this.engineRunning = false;
  }

  startMusic(chapter = 1) {
    if (this.musicPlaying && this.musicChapter === chapter) return;
    this.stopMusic();
    this.musicChapter = chapter;
    this.musicPlaying = true;
    this.stepIndex = 0;

    const scales = {
      1: [220, 261.63, 293.66, 329.63, 392.0, 440],
      2: [196, 233.08, 261.63, 293.66, 349.23, 392],
      3: [246.94, 293.66, 329.63, 369.99, 440, 493.88],
      4: [207.65, 246.94, 277.18, 311.13, 369.99, 415.3],
      5: [261.63, 329.63, 392.0, 440, 523.25, 587.33]
    };

    const tick = () => {
      if (!this.musicPlaying) return;
      const vol = this.getMusicVol();
      const ctx = this.ensureContext();
      if (ctx && vol > 0.01) {
        const scale = scales[this.musicChapter] || scales[1];
        const pattern = [0, 2, 4, 3, 1, 4, 5, 2];
        const note = scale[pattern[this.stepIndex % pattern.length]];
        const bass = scale[0] * 0.5;
        const now = ctx.currentTime;
        if (this.stepIndex % 2 === 0) {
          this._scheduleBeep(now, bass, 0.55, 'triangle', 0.055 * vol);
        }
        this._scheduleBeep(now, note, 0.36, this.musicChapter === 3 ? 'sawtooth' : 'sine', 0.045 * vol);
        this.stepIndex += 1;
      }
      this.musicTimer = window.setTimeout(tick, this.musicChapter === 3 ? 340 : 450);
    };
    tick();
  }

  stopMusic() {
    this.musicPlaying = false;
    if (this.musicTimer) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  playTone(startFreq, endFreq, duration, type = 'sine', volume = 0.16) {
    const ctx = this.ensureContext();
    const vol = this.getSfxVol();
    if (!ctx || vol <= 0.01) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    gain.gain.setValueAtTime(volume * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  playNoise(duration, cutoff = 800, volume = 0.15) {
    const ctx = this.ensureContext();
    const vol = this.getSfxVol();
    if (!ctx || vol <= 0.01) return;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(volume * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  _scheduleBeep(time, freq, duration, type, volume) {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(time);
    osc.stop(time + duration + 0.02);
  }
}

export const audioSystem = new AudioSystem();
