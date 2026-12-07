// Procedural Web Audio API Soundscape & SFX Engine
class AudioManager {
  constructor() {
    this.ctx = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.muted = false;
    this.musicVolume = 0.65;
    this.sfxVolume = 0.8;
    this.currentLevel = 0;
    this.ambientTimer = null;
    this.ambientNodes = [];
    this.initialized = false;
  }

  init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      this.ctx = new AudioCtx();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
      this.applyVolumes();
      this.initialized = true;
    } catch (e) {
      // Audio unavailable in restricted context
    }
  }

  applyVolumes() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const m = this.muted ? 0 : this.musicVolume * 0.22;
    const s = this.muted ? 0 : this.sfxVolume * 0.45;
    this.musicGain.gain.setTargetAtTime(m, now, 0.05);
    this.sfxGain.gain.setTargetAtTime(s, now, 0.03);
  }

  setMusicVolume(v) {
    this.musicVolume = Math.max(0, Math.min(1, v));
    this.applyVolumes();
  }

  setSfxVolume(v) {
    this.sfxVolume = Math.max(0, Math.min(1, v));
    this.applyVolumes();
  }

  toggleMute() {
    this.muted = !this.muted;
    this.applyVolumes();
    return this.muted;
  }

  stopAmbience() {
    if (this.ambientTimer) {
      clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
    for (const node of this.ambientNodes) {
      try {
        node.stop();
      } catch (e) {}
      try {
        node.disconnect();
      } catch (e) {}
    }
    this.ambientNodes = [];
  }

  startAmbience(levelNum) {
    this.currentLevel = levelNum;
    this.init();
    this.stopAmbience();
    if (!this.ctx) return;

    // Pad frequencies per level atmosphere
    const scales = {
      1: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25], // C major pentatonic (Golden Garden)
      2: [220.0, 246.94, 293.66, 329.63, 392.0, 493.88], // A minor / Dorian mystical forest
      3: [196.0, 246.94, 293.66, 349.23, 392.0, 440.0],  // G mixolydian tidal observatory
      4: [146.83, 174.61, 207.65, 220.0, 261.63, 311.13] // D harmonic eclipse tension
    };

    const baseFreqs = { 1: 130.81, 2: 110.0, 3: 98.0, 4: 73.42 };
    const padFreq = baseFreqs[levelNum] || 130.81;

    // Gentle warm pad oscillator
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const padGain = this.ctx.createGain();

    osc1.type = levelNum === 4 ? 'sawtooth' : 'sine';
    osc2.type = 'triangle';
    osc1.frequency.value = padFreq;
    osc2.frequency.value = padFreq * 1.5;

    filter.type = 'lowpass';
    filter.frequency.value = levelNum === 4 ? 320 : 480;
    padGain.gain.value = 0.25;

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(padGain);
    padGain.connect(this.musicGain);

    osc1.start();
    osc2.start();
    this.ambientNodes.push(osc1, osc2);

    // Filtered noise for waterfall (L1), forest wind (L2), ocean tide (L3), solar storm (L4)
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = levelNum === 1 ? 950 : levelNum === 3 ? 340 : 520;
    noiseFilter.Q.value = levelNum === 3 ? 1.8 : 2.5;

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.value = levelNum === 3 ? 0.14 : 0.06;

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.musicGain);
    noise.start();
    this.ambientNodes.push(noise);

    // Periodic melodic chimes / bird-like notes / eclipse pulses
    const scale = scales[levelNum] || scales[1];
    let step = 0;
    this.ambientTimer = setInterval(() => {
      if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
      const note = scale[(step + Math.floor(Math.random() * 2)) % scale.length];
      step++;
      this._playTone(note, levelNum === 4 ? 'triangle' : 'sine', 0.14, 0.9, this.musicGain);
      // Occasional bird chirp in Level 1
      if (levelNum === 1 && Math.random() < 0.35) {
        setTimeout(() => {
          this._playTone(note * 2, 'sine', 0.06, 0.18, this.musicGain, note * 2.3);
        }, 120);
      }
    }, levelNum === 4 ? 1150 : 1550);
  }

  _playTone(freq, type, vol, dur, dest = this.sfxGain, endFreq = null) {
    if (!this.ctx || this.muted) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(gain);
    gain.connect(dest || this.sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playJump() {
    this.init();
    this._playTone(260, 'sine', 0.25, 0.16, this.sfxGain, 520);
  }

  playMirrorSelect() {
    this.init();
    this._playTone(540, 'triangle', 0.18, 0.09, this.sfxGain, 680);
  }

  playMirrorRotate() {
    this.init();
    this._playTone(420, 'triangle', 0.22, 0.1, this.sfxGain, 620);
  }

  playCollectorActivate(combo = 1) {
    this.init();
    const base = 440 * Math.pow(1.06, Math.min(combo, 6));
    this._playTone(base, 'sine', 0.28, 0.35);
    setTimeout(() => this._playTone(base * 1.25, 'sine', 0.26, 0.4), 70);
    setTimeout(() => this._playTone(base * 1.5, 'triangle', 0.24, 0.5), 140);
  }

  playCollect(type = 'crystal') {
    this.init();
    if (type === 'rainbow') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        setTimeout(() => this._playTone(f, 'sine', 0.22, 0.32), i * 55);
      });
    } else if (type === 'orb') {
      this._playTone(392, 'sine', 0.24, 0.24, this.sfxGain, 784);
    } else {
      this._playTone(660, 'sine', 0.22, 0.18, this.sfxGain, 880);
    }
  }

  playAbility(name) {
    this.init();
    if (name === 'pulse') {
      this._playTone(330, 'sine', 0.3, 0.45, this.sfxGain, 880);
    } else if (name === 'dash') {
      this._playTone(580, 'sawtooth', 0.16, 0.18, this.sfxGain, 220);
    } else if (name === 'vision') {
      this._playTone(740, 'triangle', 0.2, 0.35, this.sfxGain, 987);
    } else if (name === 'shield') {
      this._playTone(293.66, 'triangle', 0.28, 0.45, this.sfxGain, 440);
    }
  }

  playDamage() {
    this.init();
    this._playTone(180, 'sawtooth', 0.3, 0.28, this.sfxGain, 75);
  }

  playBossHit() {
    this.init();
    this._playTone(220, 'square', 0.25, 0.35, this.sfxGain, 110);
    setTimeout(() => this._playTone(660, 'sine', 0.28, 0.4), 90);
  }

  playGateOpen() {
    this.init();
    [392, 493.88, 587.33, 783.99].forEach((f, i) => {
      setTimeout(() => this._playTone(f, 'triangle', 0.25, 0.5), i * 95);
    });
  }

  playVictory() {
    this.init();
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      setTimeout(() => this._playTone(f, 'sine', 0.28, 0.55), i * 110);
    });
  }
}

if (typeof window !== 'undefined') {
  window.AudioManager = AudioManager;
}
if (typeof module !== 'undefined') {
  module.exports = { AudioManager };
}
