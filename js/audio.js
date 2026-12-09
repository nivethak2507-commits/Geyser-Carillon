/**
 * js/audio.js
 * Procedural Web Audio API sound engine for Geyser Carillon (G0732).
 * Synthesizes eerie geothermal horror ambience, tuned metallic carillon bells,
 * steam vents, friction switches, acoustic gates, and player SFX.
 */
(function (global) {
  'use strict';

  const BELL_FREQUENCIES = {
    1: 293.66, // D4
    2: 349.23, // F4
    3: 415.30, // Ab4 (tritone/horror interval)
    4: 493.88, // B4
    5: 587.33  // D5
  };

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.enabled = true;
      this.ambientNodes = null;
      this.ambientRunning = false;
      this.noiseBuffer = null;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }

      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? 0.7 : 0;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.28;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.75;
      this.sfxGain.connect(this.masterGain);

      this.noiseBuffer = this._createNoiseBuffer(2.0);
    }

    _createNoiseBuffer(seconds) {
      const length = Math.floor(this.ctx.sampleRate * seconds);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    setEnabled(enabled) {
      this.enabled = Boolean(enabled);
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.enabled ? 0.7 : 0, this.ctx.currentTime, 0.04);
      }
      if (this.enabled && this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    toggle() {
      this.setEnabled(!this.enabled);
      return this.enabled;
    }

    startAmbient() {
      this.init();
      if (!this.ctx || this.ambientRunning) return;

      const now = this.ctx.currentTime;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(190, now);
      filter.Q.value = 3.5;

      // Subterranean drone oscillators
      const osc1 = this.ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(55, now); // A1

      const osc2 = this.ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(58.27, now); // Bb1 eerie beating

      const oscSub = this.ctx.createOscillator();
      oscSub.type = 'sine';
      oscSub.frequency.setValueAtTime(36.71, now); // D1 deep caldera rumble

      // Slow LFO modulating filter cutoff for breathing cavern horror feel
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.11, now);
      lfoGain.gain.setValueAtTime(85, now);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      const droneGain = this.ctx.createGain();
      droneGain.gain.setValueAtTime(0.0, now);
      droneGain.gain.linearRampToValueAtTime(0.45, now + 2.0);

      osc1.connect(filter);
      osc2.connect(filter);
      oscSub.connect(droneGain);
      filter.connect(droneGain);
      droneGain.connect(this.musicGain);

      osc1.start(now);
      osc2.start(now);
      oscSub.start(now);
      lfo.start(now);

      this.ambientNodes = { osc1, osc2, oscSub, lfo, droneGain };
      this.ambientRunning = true;
    }

    stopAmbient() {
      if (!this.ambientRunning || !this.ambientNodes || !this.ctx) return;
      const { osc1, osc2, oscSub, lfo } = this.ambientNodes;
      try {
        osc1.stop();
        osc2.stop();
        oscSub.stop();
        lfo.stop();
      } catch (_) {}
      this.ambientNodes = null;
      this.ambientRunning = false;
    }

    /**
     * Play a tuned metallic carillon bell (1..5).
     * @param {number} bellIndex - 1..5
     * @param {boolean} isPreview - softer volume when carillon plays its clue
     */
    playBell(bellIndex, isPreview = false) {
      this.init();
      if (!this.ctx || !this.enabled) return;

      const baseFreq = BELL_FREQUENCIES[bellIndex] || 330;
      const now = this.ctx.currentTime;
      const partials = [
        { mult: 1.0, amp: 0.45, dur: 1.8 },
        { mult: 2.0, amp: 0.25, dur: 1.2 },
        { mult: 2.756, amp: 0.18, dur: 0.9 },
        { mult: 4.07, amp: 0.1, dur: 0.55 }
      ];

      const volumeScale = isPreview ? 0.55 : 0.95;

      partials.forEach((p) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq * p.mult, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(p.amp * volumeScale, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + p.dur);

        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + p.dur + 0.05);
      });
    }

    playWrongBell() {
      this.init();
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      [146.8, 155.5, 207.6].forEach((freq) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.linearRampToValueAtTime(freq * 0.88, now + 0.45);

        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.52);
      });
    }

    playGateUnlock() {
      this.init();
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      [293.66, 369.99, 440, 587.33].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        const start = now + idx * 0.07;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.24, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.9);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(start);
        osc.stop(start + 0.95);
      });
    }

    playSteamBurst(intensity = 0.5) {
      this.init();
      if (!this.ctx || !this.enabled || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(650, now + 0.45);
      filter.Q.value = 1.6;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24 * intensity, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      src.start(now);
      src.stop(now + 0.52);
    }

    playSwitch(isZeroFriction) {
      this.init();
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(isZeroFriction ? 520 : 210, now);
      osc.frequency.exponentialRampToValueAtTime(isZeroFriction ? 880 : 120, now + 0.16);

      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.22);
    }

    playJump() {
      this.init();
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(380, now + 0.13);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.16);
    }

    playDamage() {
      this.init();
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.28);
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.32);
    }

    playEruption() {
      this.init();
      if (!this.ctx || !this.enabled || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.linearRampToValueAtTime(110, now + 1.4);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.55, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      src.start(now);
      src.stop(now + 1.55);
    }

    playVictory() {
      this.init();
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      [293.66, 349.23, 440, 587.33, 698.46].forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        const t = now + i * 0.11;
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.26, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 1.25);
      });
    }
  }

  global.GeyserAudio = new AudioEngine();
})(window);
