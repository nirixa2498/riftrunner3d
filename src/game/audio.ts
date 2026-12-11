/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Procedural Web Audio API Sound Engine (Zero external audio file dependencies)

class GameAudioEngine {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private sfxPanner: StereoPannerNode | null = null;
  private bgmPanner: StereoPannerNode | null = null;
  private masterGain: GainNode | null = null;
  private isMuted: boolean = false;
  private spatial8dEnabled: boolean = true;
  private spatialPhase: number = 0;
  private sfxVol: number = 0.8;
  private bgmVol: number = 0.45;

  private isBgmPlaying: boolean = false;
  private bgmTimer: number | null = null;
  private bgmStep: number = 0;
  private comboEscalationMultiplier: number = 1.0;

  constructor() {
    // Initialized lazily on first user interaction to comply with browser autoplay policies
  }

  private initCtx() {
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 1, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.setValueAtTime(this.sfxVol, this.ctx.currentTime);

        this.bgmGain = this.ctx.createGain();
        this.bgmGain.gain.setValueAtTime(this.bgmVol, this.ctx.currentTime);

        if (typeof this.ctx.createStereoPanner === 'function') {
          this.sfxPanner = this.ctx.createStereoPanner();
          this.sfxPanner.pan.setValueAtTime(0, this.ctx.currentTime);
          this.sfxGain.connect(this.sfxPanner);
          this.sfxPanner.connect(this.masterGain);

          this.bgmPanner = this.ctx.createStereoPanner();
          this.bgmPanner.pan.setValueAtTime(0, this.ctx.currentTime);
          this.bgmGain.connect(this.bgmPanner);
          this.bgmPanner.connect(this.masterGain);
        } else {
          this.sfxGain.connect(this.masterGain);
          this.bgmGain.connect(this.masterGain);
        }
      }

      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    } catch {
      this.ctx = null;
      this.masterGain = null;
      this.sfxGain = null;
      this.bgmGain = null;
      this.sfxPanner = null;
      this.bgmPanner = null;
    }
  }

  public setSpatial8DAudio(enabled: boolean) {
    this.spatial8dEnabled = enabled;
    if (!enabled && this.ctx) {
      const t = this.ctx.currentTime;
      this.sfxPanner?.pan.setTargetAtTime(0, t, 0.05);
      this.bgmPanner?.pan.setTargetAtTime(0, t, 0.05);
    }
  }

  public setSpatialPanByLaneX(worldX: number, isAirborne: boolean = false) {
    if (!this.ctx || !this.sfxPanner) return;
    if (!this.spatial8dEnabled) {
      this.sfxPanner.pan.setTargetAtTime(0, this.ctx.currentTime, 0.04);
      return;
    }
    // Looking toward +Z places +X on screen-left (negative stereo pan) and -X on screen-right
    const rawPan = -worldX / 3.4;
    const widthBoost = isAirborne ? 1.12 : 1.0;
    const clampedPan = Math.max(-0.82, Math.min(0.82, rawPan * widthBoost));
    this.sfxPanner.pan.setTargetAtTime(clampedPan, this.ctx.currentTime, 0.035);
  }

  public setMute(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.05);
    }
  }

  public setSfxVolume(vol: number) {
    this.sfxVol = Math.max(0, Math.min(1, vol));
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.sfxVol, this.ctx.currentTime, 0.05);
    }
  }

  public setBgmVolume(vol: number) {
    this.bgmVol = Math.max(0, Math.min(1, vol));
    if (this.bgmGain && this.ctx) {
      this.bgmGain.gain.setTargetAtTime(this.bgmVol, this.ctx.currentTime, 0.05);
    }
  }

  // --- Countdown & Lane Shift FX ---
  public playCountdownBeep(isGo: boolean = false) {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    if (isGo) {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, t); // C5
      osc.frequency.setValueAtTime(1046.5, t + 0.08); // C6
      gain.gain.setValueAtTime(0.4, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(659.25, t); // E5 crisp chime
      gain.gain.setValueAtTime(0.3, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    }

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + (isGo ? 0.48 : 0.2));
  }

  public setComboMultiplier(multiplier: number) {
    this.comboEscalationMultiplier = Math.max(1.0, Math.min(5.0, multiplier));
  }

  public playComboEscalation(multiplier: number) {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const clamped = Math.max(1.0, Math.min(5.0, multiplier));
    const tierIndex = Math.max(0, Math.round((clamped - 1.0) * 2)); // 1.0x..5.0x -> 0..8
    const baseFreq = 440 * Math.pow(2, tierIndex / 12);
    const t = this.ctx.currentTime;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(baseFreq, t);
    osc1.frequency.exponentialRampToValueAtTime(baseFreq * 1.25, t + 0.14);

    osc2.frequency.setValueAtTime(baseFreq * 1.5, t + 0.04);
    osc2.frequency.exponentialRampToValueAtTime(baseFreq * 2.0, t + 0.2);

    gain.gain.setValueAtTime(0.24, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.sfxGain);

    osc1.start(t);
    osc2.start(t + 0.04);
    osc1.stop(t + 0.25);
    osc2.stop(t + 0.25);
  }

  public playLaneShift() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, t);
    osc.frequency.exponentialRampToValueAtTime(580, t + 0.08);

    gain.gain.setValueAtTime(0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  // --- Sound Effects ---

  public playFootstep() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const t = this.ctx.currentTime;

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(110 + Math.random() * 20, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.07);

    gain.gain.setValueAtTime(0.12 * this.sfxVol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.08);
  }

  public playJump() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const t = this.ctx.currentTime;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(620, t + 0.18);

    gain.gain.setValueAtTime(0.28, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.22);
  }

  public playDoubleJump() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const t = this.ctx.currentTime;

    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(440, t);
    osc1.frequency.exponentialRampToValueAtTime(980, t + 0.22);
    osc2.frequency.setValueAtTime(660, t);
    osc2.frequency.exponentialRampToValueAtTime(1320, t + 0.22);

    gain.gain.setValueAtTime(0.32, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.sfxGain);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + 0.25);
    osc2.stop(t + 0.25);
  }

  public playSlide() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const bufferSize = this.ctx.sampleRate * 0.25;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.5;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(800, this.ctx.currentTime);
    filter.Q.setValueAtTime(3, this.ctx.currentTime);

    const gain = this.ctx.createGain();
    const t = this.ctx.currentTime;
    gain.gain.setValueAtTime(0.35, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    noise.start(t);
    noise.stop(t + 0.26);
  }

  public playRiftDash() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;

    // Sub bass drop
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(320, t);
    sub.frequency.exponentialRampToValueAtTime(55, t + 0.35);

    subGain.gain.setValueAtTime(0.45, t);
    subGain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

    sub.connect(subGain);
    subGain.connect(this.sfxGain);
    sub.start(t);
    sub.stop(t + 0.36);

    // Laser whoosh
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1200, t);
    osc.frequency.exponentialRampToValueAtTime(180, t + 0.3);

    gain.gain.setValueAtTime(0.4, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.32);
  }

  public playSlash() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(750, t);
    osc.frequency.exponentialRampToValueAtTime(120, t + 0.16);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3000, t);
    filter.frequency.exponentialRampToValueAtTime(400, t + 0.16);

    gain.gain.setValueAtTime(0.38, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.18);
  }

  public playCoin() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(987.77, t); // B5
    osc1.frequency.setValueAtTime(1318.51, t + 0.07); // E6
    osc2.frequency.setValueAtTime(1975.53, t + 0.07); // B6

    gain.gain.setValueAtTime(0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.sfxGain);

    osc1.start(t);
    osc2.start(t + 0.07);
    osc1.stop(t + 0.3);
    osc2.stop(t + 0.3);
  }

  public playCrystal() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51]; // C major celestial arpeggio
    notes.forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      const t = this.ctx!.currentTime + idx * 0.035;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

      osc.connect(gain);
      gain.connect(this.sfxGain!);

      osc.start(t);
      osc.stop(t + 0.4);
    });
  }

  public playHit() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.exponentialRampToValueAtTime(35, t + 0.2);

    gain.gain.setValueAtTime(0.48, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.23);
  }

  public playBossRoar() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const gain = this.ctx.createGain();

    lfo.frequency.setValueAtTime(25, t);
    lfoGain.gain.setValueAtTime(40, t);
    lfo.connect(lfoGain);

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, t);
    osc.frequency.exponentialRampToValueAtTime(45, t + 0.8);
    lfoGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.5, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.85);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    lfo.start(t);
    osc.start(t);
    lfo.stop(t + 0.9);
    osc.stop(t + 0.9);
  }

  public playVictory() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const chord = [
      { f: 261.63, delay: 0.0 },  // C4
      { f: 329.63, delay: 0.1 },  // E4
      { f: 392.00, delay: 0.2 },  // G4
      { f: 523.25, delay: 0.3 },  // C5
      { f: 659.25, delay: 0.45 }, // E5
      { f: 783.99, delay: 0.6 },  // G5
      { f: 1046.5, delay: 0.75 }, // High C6 triumphant
    ];

    chord.forEach(({ f, delay }) => {
      const t = this.ctx!.currentTime + delay;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);

      gain.gain.setValueAtTime(0.28, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.8);

      osc.connect(gain);
      gain.connect(this.sfxGain!);

      osc.start(t);
      osc.stop(t + 0.85);
    });
  }

  public playDefeat() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const notes = [392.0, 349.23, 311.13, 261.63]; // G - F - Eb - C sad cadence
    notes.forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      const noteTime = t + idx * 0.22;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, noteTime);

      gain.gain.setValueAtTime(0.3, noteTime);
      gain.gain.exponentialRampToValueAtTime(0.001, noteTime + 0.35);

      osc.connect(gain);
      gain.connect(this.sfxGain!);

      osc.start(noteTime);
      osc.stop(noteTime + 0.36);
    });
  }

  // --- Procedural Sky Synth BGM ---
  public startMusic() {
    if (this.isBgmPlaying) return;
    this.initCtx();
    this.isBgmPlaying = true;
    this.bgmStep = 0;

    const bpm = 126;
    const stepInterval = (60 / bpm) / 4; // 16th notes

    // Dynamic synth arpeggio progression in D Dorian (D, F, G, A, C)
    const arpeggioNotes = [
      293.66, 349.23, 440.0, 523.25, // D4, F4, A4, C5
      349.23, 440.0, 523.25, 587.33, // F4, A4, C5, D5
      392.00, 440.0, 523.25, 659.25, // G4, A4, C5, E5
      440.00, 523.25, 587.33, 698.46, // A4, C5, D5, F5
    ];

    const bassNotes = [
      73.42, 73.42, 87.31, 87.31, 98.0, 98.0, 110.0, 110.0 // D2, F2, G2, A2
    ];

    const playStep = () => {
      if (!this.isBgmPlaying) return;
      if (!this.ctx || !this.bgmGain) {
        this.bgmTimer = window.setTimeout(playStep, stepInterval * 1000);
        return;
      }
      if (this.isMuted || this.ctx.state === 'suspended') {
        this.bgmTimer = window.setTimeout(playStep, stepInterval * 1000);
        return;
      }

      try {
        const t = this.ctx.currentTime;
        const step = this.bgmStep % 64;
        if (this.bgmPanner) {
          if (this.spatial8dEnabled) {
            this.spatialPhase += 0.14;
            const orbitPan = Math.sin(this.spatialPhase) * 0.65;
            this.bgmPanner.pan.setTargetAtTime(orbitPan, t, 0.09);
          } else {
            this.bgmPanner.pan.setTargetAtTime(0, t, 0.06);
          }
        }
        const comboBoost = Math.max(0, this.comboEscalationMultiplier - 1.0); // 0..4 across 1x..5x
        const semitoneLift = Math.min(7, Math.round(comboBoost * 1.75));
        const pitchRatio = Math.pow(2, semitoneLift / 12);

        // Arpeggio lead (pitch shifts higher smoothly with combo escalation)
        const noteIdx = step % arpeggioNotes.length;
        const freq = arpeggioNotes[noteIdx] * pitchRatio;
        const leadOsc = this.ctx.createOscillator();
        const leadGain = this.ctx.createGain();

        leadOsc.type = step % 2 === 0 || this.comboEscalationMultiplier >= 3.5 ? 'triangle' : 'sine';
        leadOsc.frequency.setValueAtTime(freq, t);

        leadGain.gain.setValueAtTime(Math.max(0.001, (0.12 + comboBoost * 0.015) * this.bgmVol), t);
        leadGain.gain.exponentialRampToValueAtTime(0.001, t + stepInterval * 1.5);

        leadOsc.connect(leadGain);
        leadGain.connect(this.bgmGain);
        leadOsc.start(t);
        leadOsc.stop(t + stepInterval * 1.6);

        // Bass on 8th notes (filter opens brighter as combo grows)
        if (step % 2 === 0) {
          const bassIdx = Math.floor((step % 32) / 4) % bassNotes.length;
          const bFreq = bassNotes[bassIdx] * (this.comboEscalationMultiplier >= 4.0 ? 1.122 : 1.0);
          const bassOsc = this.ctx.createOscillator();
          const bassGain = this.ctx.createGain();

          bassOsc.type = 'sawtooth';
          bassOsc.frequency.setValueAtTime(bFreq, t);

          const filter = this.ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(260 + comboBoost * 170, t);

          bassGain.gain.setValueAtTime(Math.max(0.001, 0.18 * this.bgmVol), t);
          bassGain.gain.exponentialRampToValueAtTime(0.001, t + stepInterval * 2.8);

          bassOsc.connect(filter);
          filter.connect(bassGain);
          bassGain.connect(this.bgmGain);

          bassOsc.start(t);
          bassOsc.stop(t + stepInterval * 3.0);
        }

        // Crisp offbeat hi-hat pulse once player reaches >= 2.0x combo
        if (this.comboEscalationMultiplier >= 2.0 && step % 2 === 1) {
          const hatOsc = this.ctx.createOscillator();
          const hatGain = this.ctx.createGain();
          hatOsc.type = 'square';
          hatOsc.frequency.setValueAtTime(2600 + comboBoost * 320, t);
          hatGain.gain.setValueAtTime(Math.max(0.001, (0.025 + comboBoost * 0.006) * this.bgmVol), t);
          hatGain.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
          hatOsc.connect(hatGain);
          hatGain.connect(this.bgmGain);
          hatOsc.start(t);
          hatOsc.stop(t + 0.04);
        }

        // Rhythmic digital kick on beats 0, 4, 8, 12...
        if (step % 4 === 0) {
          const kickOsc = this.ctx.createOscillator();
          const kickGain = this.ctx.createGain();
          kickOsc.type = 'sine';
          kickOsc.frequency.setValueAtTime(140, t);
          kickOsc.frequency.exponentialRampToValueAtTime(38, t + 0.1);

          kickGain.gain.setValueAtTime(Math.max(0.001, 0.25 * this.bgmVol), t);
          kickGain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

          kickOsc.connect(kickGain);
          kickGain.connect(this.bgmGain);
          kickOsc.start(t);
          kickOsc.stop(t + 0.13);
        }

        // Snare on beats 4, 12...
        if (step % 8 === 4) {
          const snareGain = this.ctx.createGain();
          const bufferSize = Math.max(128, Math.floor(this.ctx.sampleRate * 0.1));
          const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
          const data = buffer.getChannelData(0);
          for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * 0.3;
          }

          const snareSource = this.ctx.createBufferSource();
          snareSource.buffer = buffer;

          const filter = this.ctx.createBiquadFilter();
          filter.type = 'highpass';
          filter.frequency.setValueAtTime(1000, t);

          snareGain.gain.setValueAtTime(Math.max(0.001, 0.18 * this.bgmVol), t);
          snareGain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);

          snareSource.connect(filter);
          filter.connect(snareGain);
          snareGain.connect(this.bgmGain);

          snareSource.start(t);
          snareSource.stop(t + 0.11);
        }

        this.bgmStep++;
      } catch {
        // Ignore transient audio scheduling hiccups
      }
      this.bgmTimer = window.setTimeout(playStep, stepInterval * 1000);
    };

    playStep();
  }

  public stopMusic() {
    this.isBgmPlaying = false;
    if (this.bgmTimer) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const soundManager = new GameAudioEngine();
