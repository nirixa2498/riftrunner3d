/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AudioEqualizerSettings } from '../types/game';

// Procedural Web Audio API Sound Engine (Zero external audio file dependencies)

const DEFAULT_EQ: AudioEqualizerSettings = {
  preset: 'balanced',
  bassDb: 0,
  lowMidDb: 0,
  highMidDb: 0,
  trebleDb: 0,
  reverbDepth: 0.25,
};

class GameAudioEngine {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private sfxPanner: StereoPannerNode | null = null;
  private bgmPanner: StereoPannerNode | null = null;
  private preEqBus: GainNode | null = null;
  private eqBassFilter: BiquadFilterNode | null = null;
  private eqLowMidFilter: BiquadFilterNode | null = null;
  private eqHighMidFilter: BiquadFilterNode | null = null;
  private eqTrebleFilter: BiquadFilterNode | null = null;
  private reverbSendGain: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private isMuted: boolean = false;
  private coinSfxEnabled: boolean = true;
  private jumpSfxEnabled: boolean = true;
  private spatial8dEnabled: boolean = true;
  private spatialPhase: number = 0;
  private sfxVol: number = 0.8;
  private bgmVol: number = 0.45;
  private eqSettings: AudioEqualizerSettings = { ...DEFAULT_EQ };

  private isBgmPlaying: boolean = false;
  private bgmTimer: number | null = null;
  private bgmStep: number = 0;
  private comboEscalationMultiplier: number = 1.0;
  private runSpeedRatio: number = 1.0;
  private musicBossActive: boolean = false;
  private musicPursuitActive: boolean = false;
  private musicBonusRealmActive: boolean = false;
  private musicFeverActive: boolean = false;
  private musicZipliningActive: boolean = false;
  private musicUltimateActive: boolean = false;
  private musicActiveLayerLabel: 'Cruise' | 'Momentum' | 'Overdrive' | 'Boss Combat' | 'Sky Realm' = 'Cruise';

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

        this.preEqBus = this.ctx.createGain();
        this.preEqBus.gain.setValueAtTime(1, this.ctx.currentTime);

        let eqConfigured = false;
        try {
          if (typeof this.ctx.createBiquadFilter === 'function') {
            const t = this.ctx.currentTime;
            this.eqBassFilter = this.ctx.createBiquadFilter();
            this.eqBassFilter.type = 'lowshelf';
            this.eqBassFilter.frequency.setValueAtTime(110, t);
            this.eqBassFilter.gain.setValueAtTime(this.eqSettings.bassDb, t);

            this.eqLowMidFilter = this.ctx.createBiquadFilter();
            this.eqLowMidFilter.type = 'peaking';
            this.eqLowMidFilter.frequency.setValueAtTime(500, t);
            this.eqLowMidFilter.Q.setValueAtTime(1.0, t);
            this.eqLowMidFilter.gain.setValueAtTime(this.eqSettings.lowMidDb, t);

            this.eqHighMidFilter = this.ctx.createBiquadFilter();
            this.eqHighMidFilter.type = 'peaking';
            this.eqHighMidFilter.frequency.setValueAtTime(2500, t);
            this.eqHighMidFilter.Q.setValueAtTime(1.0, t);
            this.eqHighMidFilter.gain.setValueAtTime(this.eqSettings.highMidDb, t);

            this.eqTrebleFilter = this.ctx.createBiquadFilter();
            this.eqTrebleFilter.type = 'highshelf';
            this.eqTrebleFilter.frequency.setValueAtTime(7500, t);
            this.eqTrebleFilter.gain.setValueAtTime(this.eqSettings.trebleDb, t);

            this.preEqBus.connect(this.eqBassFilter);
            this.eqBassFilter.connect(this.eqLowMidFilter);
            this.eqLowMidFilter.connect(this.eqHighMidFilter);
            this.eqHighMidFilter.connect(this.eqTrebleFilter);

            // Dry path directly to master
            this.eqTrebleFilter.connect(this.masterGain);

            // Spatial stereo delay-reverb send bus (warm dampened reflections)
            if (typeof this.ctx.createDelay === 'function') {
              this.reverbSendGain = this.ctx.createGain();
              this.reverbSendGain.gain.setValueAtTime(this.eqSettings.reverbDepth * 0.45, t);

              const delayLeft = this.ctx.createDelay(0.5);
              delayLeft.delayTime.setValueAtTime(0.037, t);
              const delayRight = this.ctx.createDelay(0.5);
              delayRight.delayTime.setValueAtTime(0.061, t);

              const dampFilter = this.ctx.createBiquadFilter();
              dampFilter.type = 'lowpass';
              dampFilter.frequency.setValueAtTime(2200, t);

              const feedbackGain = this.ctx.createGain();
              feedbackGain.gain.setValueAtTime(0.34, t);

              const wetGain = this.ctx.createGain();
              wetGain.gain.setValueAtTime(0.7, t);

              this.eqTrebleFilter.connect(this.reverbSendGain);
              this.reverbSendGain.connect(delayLeft);
              this.reverbSendGain.connect(delayRight);

              delayLeft.connect(dampFilter);
              delayRight.connect(dampFilter);
              dampFilter.connect(feedbackGain);
              feedbackGain.connect(delayLeft);

              dampFilter.connect(wetGain);
              wetGain.connect(this.masterGain);
            }
            eqConfigured = true;
          }
        } catch {
          eqConfigured = false;
        }

        if (!eqConfigured) {
          this.eqBassFilter = null;
          this.eqLowMidFilter = null;
          this.eqHighMidFilter = null;
          this.eqTrebleFilter = null;
          this.reverbSendGain = null;
          this.preEqBus.connect(this.masterGain);
        }

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.setValueAtTime(this.sfxVol, this.ctx.currentTime);

        this.bgmGain = this.ctx.createGain();
        this.bgmGain.gain.setValueAtTime(this.bgmVol, this.ctx.currentTime);

        if (typeof this.ctx.createStereoPanner === 'function') {
          this.sfxPanner = this.ctx.createStereoPanner();
          this.sfxPanner.pan.setValueAtTime(0, this.ctx.currentTime);
          this.sfxGain.connect(this.sfxPanner);
          this.sfxPanner.connect(this.preEqBus);

          this.bgmPanner = this.ctx.createStereoPanner();
          this.bgmPanner.pan.setValueAtTime(0, this.ctx.currentTime);
          this.bgmGain.connect(this.bgmPanner);
          this.bgmPanner.connect(this.preEqBus);
        } else {
          this.sfxGain.connect(this.preEqBus);
          this.bgmGain.connect(this.preEqBus);
        }
      }

      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    } catch {
      this.ctx = null;
      this.masterGain = null;
      this.preEqBus = null;
      this.eqBassFilter = null;
      this.eqLowMidFilter = null;
      this.eqHighMidFilter = null;
      this.eqTrebleFilter = null;
      this.reverbSendGain = null;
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

  public setCoinSfxEnabled(enabled: boolean) {
    this.coinSfxEnabled = enabled;
  }

  public isCoinSfxEnabled(): boolean {
    return this.coinSfxEnabled;
  }

  public setJumpSfxEnabled(enabled: boolean) {
    this.jumpSfxEnabled = enabled;
  }

  public isJumpSfxEnabled(): boolean {
    return this.jumpSfxEnabled;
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

  public setEqualizerSettings(eq?: AudioEqualizerSettings) {
    const safe = eq ?? DEFAULT_EQ;
    const clampDb = (v: number) =>
      Number.isFinite(v) ? Math.max(-12, Math.min(12, v)) : 0;
    const clampedReverb = Number.isFinite(safe.reverbDepth)
      ? Math.max(0, Math.min(1, safe.reverbDepth))
      : DEFAULT_EQ.reverbDepth;

    this.eqSettings = {
      preset: safe.preset || 'balanced',
      bassDb: clampDb(safe.bassDb),
      lowMidDb: clampDb(safe.lowMidDb),
      highMidDb: clampDb(safe.highMidDb),
      trebleDb: clampDb(safe.trebleDb),
      reverbDepth: clampedReverb,
    };

    if (this.ctx) {
      const t = this.ctx.currentTime;
      this.eqBassFilter?.gain.setTargetAtTime(this.eqSettings.bassDb, t, 0.04);
      this.eqLowMidFilter?.gain.setTargetAtTime(this.eqSettings.lowMidDb, t, 0.04);
      this.eqHighMidFilter?.gain.setTargetAtTime(this.eqSettings.highMidDb, t, 0.04);
      this.eqTrebleFilter?.gain.setTargetAtTime(this.eqSettings.trebleDb, t, 0.04);
      this.reverbSendGain?.gain.setTargetAtTime(this.eqSettings.reverbDepth * 0.45, t, 0.04);
    }
  }

  public playEqualizerPreview() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;

    // Warm sub bass pulse (tests 110Hz low shelf)
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(110, t);
    subOsc.frequency.exponentialRampToValueAtTime(65, t + 0.35);
    subGain.gain.setValueAtTime(0.32, t);
    subGain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    subOsc.connect(subGain);
    subGain.connect(this.sfxGain);
    subOsc.start(t);
    subOsc.stop(t + 0.4);

    // Mid-to-high crystalline chord arpeggio (tests 500Hz, 2.5kHz, 7.5kHz + Spatial Reverb tail)
    const notes = [293.66, 440.0, 587.33, 880.0, 1318.51];
    notes.forEach((freq, idx) => {
      const start = t + idx * 0.055;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.18, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(start);
      osc.stop(start + 0.45);
    });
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

  public setRunSpeedRatio(ratio: number) {
    this.runSpeedRatio = Number.isFinite(ratio)
      ? Math.max(0.85, Math.min(1.65, ratio))
      : 1.0;
  }

  public setMusicIntensityState(opts: {
    bossActive?: boolean;
    pursuitActive?: boolean;
    bonusRealmActive?: boolean;
    feverActive?: boolean;
    zipliningActive?: boolean;
    ultimateActive?: boolean;
  }): 'Cruise' | 'Momentum' | 'Overdrive' | 'Boss Combat' | 'Sky Realm' {
    this.musicBossActive = Boolean(opts.bossActive);
    this.musicPursuitActive = Boolean(opts.pursuitActive);
    this.musicBonusRealmActive = Boolean(opts.bonusRealmActive);
    this.musicFeverActive = Boolean(opts.feverActive);
    this.musicZipliningActive = Boolean(opts.zipliningActive);
    this.musicUltimateActive = Boolean(opts.ultimateActive);

    if (this.musicBossActive || this.musicPursuitActive) {
      this.musicActiveLayerLabel = 'Boss Combat';
    } else if (this.musicBonusRealmActive) {
      this.musicActiveLayerLabel = 'Sky Realm';
    } else if (this.musicUltimateActive || this.musicFeverActive || this.runSpeedRatio >= 1.38) {
      this.musicActiveLayerLabel = 'Overdrive';
    } else if (this.comboEscalationMultiplier >= 2.0 || this.musicZipliningActive) {
      this.musicActiveLayerLabel = 'Momentum';
    } else {
      this.musicActiveLayerLabel = 'Cruise';
    }
    return this.musicActiveLayerLabel;
  }

  public getMusicLayerLabel(): 'Cruise' | 'Momentum' | 'Overdrive' | 'Boss Combat' | 'Sky Realm' {
    return this.musicActiveLayerLabel;
  }

  public playUltimateActivate(kind: 'chrono_freeze' | 'meteor_rain' | 'phantom_surge' | 'solar_nova') {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;

    if (kind === 'chrono_freeze') {
      const notes = [1046.5, 880, 659.25, 523.25, 392.0];
      notes.forEach((f, idx) => {
        const osc = this.ctx!.createOscillator();
        const g = this.ctx!.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t + idx * 0.045);
        osc.frequency.exponentialRampToValueAtTime(f * 0.55, t + idx * 0.045 + 0.4);
        g.gain.setValueAtTime(0.26, t + idx * 0.045);
        g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.045 + 0.45);
        osc.connect(g);
        g.connect(this.sfxGain!);
        osc.start(t + idx * 0.045);
        osc.stop(t + idx * 0.045 + 0.48);
      });
    } else if (kind === 'meteor_rain') {
      for (let i = 0; i < 4; i++) {
        const s = t + i * 0.09;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(480 - i * 45, s);
        osc.frequency.exponentialRampToValueAtTime(52, s + 0.34);
        g.gain.setValueAtTime(0.32, s);
        g.gain.exponentialRampToValueAtTime(0.001, s + 0.36);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(s);
        osc.stop(s + 0.38);
      }
    } else if (kind === 'phantom_surge') {
      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc2.type = 'sine';
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.exponentialRampToValueAtTime(1180, t + 0.38);
      osc2.frequency.setValueAtTime(330, t);
      osc2.frequency.exponentialRampToValueAtTime(1760, t + 0.38);
      g.gain.setValueAtTime(0.3, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      osc.connect(g);
      osc2.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc2.start(t);
      osc.stop(t + 0.52);
      osc2.stop(t + 0.52);
    } else {
      const chord = [261.63, 392.0, 523.25, 783.99, 1046.5];
      chord.forEach((f, idx) => {
        const osc = this.ctx!.createOscillator();
        const g = this.ctx!.createGain();
        osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(f * 0.5, t);
        osc.frequency.exponentialRampToValueAtTime(f, t + 0.14);
        g.gain.setValueAtTime(0.22, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
        osc.connect(g);
        g.connect(this.sfxGain!);
        osc.start(t);
        osc.stop(t + 0.68);
      });
    }
  }

  public playPetHatch(rarity: 'common' | 'rare' | 'epic' | 'legendary') {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const notes =
      rarity === 'legendary'
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
        : rarity === 'epic'
        ? [440, 554.37, 659.25, 880, 1108.73]
        : rarity === 'rare'
        ? [392, 493.88, 587.33, 783.99]
        : [392, 523.25, 659.25];
    notes.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = rarity === 'legendary' || rarity === 'epic' ? 'triangle' : 'sine';
      const s = t + idx * 0.065;
      osc.frequency.setValueAtTime(f, s);
      g.gain.setValueAtTime(0.24, s);
      g.gain.exponentialRampToValueAtTime(0.001, s + 0.36);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(s);
      osc.stop(s + 0.38);
    });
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
    if (this.isMuted || !this.jumpSfxEnabled) return;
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
    if (this.isMuted || !this.jumpSfxEnabled) return;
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
    if (this.isMuted || !this.coinSfxEnabled) return;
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

  public playGlassShatter() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(2400, t);
    osc1.frequency.exponentialRampToValueAtTime(340, t + 0.26);

    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(1550, t);
    osc2.frequency.exponentialRampToValueAtTime(140, t + 0.24);

    gain.gain.setValueAtTime(0.45, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.sfxGain);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + 0.29);
    osc2.stop(t + 0.29);
  }

  public playEnergyOrb() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const harm = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    harm.type = 'triangle';
    osc.frequency.setValueAtTime(587.33, t); // D5
    osc.frequency.exponentialRampToValueAtTime(1174.66, t + 0.14); // D6
    harm.frequency.setValueAtTime(880, t + 0.03);
    harm.frequency.exponentialRampToValueAtTime(1760, t + 0.16);

    gain.gain.setValueAtTime(0.24, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);

    osc.connect(gain);
    harm.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    harm.start(t + 0.03);
    osc.stop(t + 0.22);
    harm.stop(t + 0.22);
  }

  public playPowerupMagnet() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(330, t);
    osc.frequency.exponentialRampToValueAtTime(990, t + 0.34);

    lfo.frequency.setValueAtTime(18, t);
    lfoGain.gain.setValueAtTime(35, t);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.28, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    lfo.start(t);
    osc.start(t);
    lfo.stop(t + 0.38);
    osc.stop(t + 0.38);
  }

  public playPowerupShield() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const notes = [293.66, 440.0, 587.33]; // Warm resonant D5 power chord
    notes.forEach((freq, idx) => {
      const t = this.ctx!.currentTime + idx * 0.04;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.04, t + 0.28);
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playPowerupMultiplier(mult: number = 2) {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const pitchScale = 1 + Math.max(0, Math.min(3, mult - 2)) * 0.12;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((f, idx) => {
      const t = this.ctx!.currentTime + idx * 0.045;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f * pitchScale, t);
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.28);
    });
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

  public playBossSpawn() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    const horn = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(92.5, t);
    sub.frequency.exponentialRampToValueAtTime(46.25, t + 0.55);

    horn.type = 'triangle';
    horn.frequency.setValueAtTime(220, t + 0.08);
    horn.frequency.exponentialRampToValueAtTime(146.83, t + 0.52);

    gain.gain.setValueAtTime(0.38, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.62);

    sub.connect(gain);
    horn.connect(gain);
    gain.connect(this.sfxGain);
    sub.start(t);
    horn.start(t + 0.08);
    sub.stop(t + 0.64);
    horn.stop(t + 0.64);
  }

  public playBossPhaseShift(phase: number = 2) {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const startFreq = phase >= 3 ? 330 : 240;

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(startFreq, t);
    osc.frequency.exponentialRampToValueAtTime(startFreq * 2.2, t + 0.25);
    osc.frequency.exponentialRampToValueAtTime(startFreq * 0.85, t + 0.45);

    gain.gain.setValueAtTime(0.32, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.5);
  }

  public playBossAttack() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(175, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.24);

    gain.gain.setValueAtTime(0.36, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.28);
  }

  public playSwordParry() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const freqs = [880, 1318.5, 1760];
    freqs.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      const startAt = t + idx * 0.025;
      osc.frequency.setValueAtTime(f, startAt);
      osc.frequency.exponentialRampToValueAtTime(f * 1.45, startAt + 0.16);
      gain.gain.setValueAtTime(idx === 0 ? 0.28 : 0.22, startAt);
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.24);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(startAt);
      osc.stop(startAt + 0.26);
    });
  }

  public playShieldBreak() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const notes = [587.33, 880, 1174.66, 1760];
    notes.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
      const startAt = t + idx * 0.032;
      osc.frequency.setValueAtTime(f, startAt);
      osc.frequency.exponentialRampToValueAtTime(f * 0.65, startAt + 0.24);
      gain.gain.setValueAtTime(0.28, startAt);
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.28);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(startAt);
      osc.stop(startAt + 0.3);
    });
  }

  public playWeakPointShatter() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const freqs = [1046.5, 1318.5, 1567.98, 2093];
    freqs.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      const startAt = t + idx * 0.028;
      osc.frequency.setValueAtTime(f, startAt);
      osc.frequency.exponentialRampToValueAtTime(f * 1.18, startAt + 0.22);
      gain.gain.setValueAtTime(0.26, startAt);
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.25);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(startAt);
      osc.stop(startAt + 0.27);
    });
  }

  public playBossDefeat() {
    this.playBossRoar();
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const fanfare = [392.0, 523.25, 659.25, 783.99, 1046.5];
    fanfare.forEach((f, idx) => {
      const t = this.ctx!.currentTime + 0.12 + idx * 0.08;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.24, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.48);
    });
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

  public playUiClick(kind: 'tap' | 'tab' | 'claim' | 'back' = 'tap') {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    if (kind === 'claim') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(660, t);
      osc.frequency.exponentialRampToValueAtTime(1180, t + 0.09);
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.15);
      return;
    }

    if (kind === 'back') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, t);
      osc.frequency.exponentialRampToValueAtTime(320, t + 0.07);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.09);
      return;
    }

    osc.type = kind === 'tab' ? 'triangle' : 'sine';
    const baseFreq = kind === 'tab' ? 580 : 720;
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.32, t + 0.055);

    gain.gain.setValueAtTime(0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.075);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.085);
  }

  public playLevelTransition(kind: 'start' | 'next' | 'portal' = 'start') {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const notes =
      kind === 'portal'
        ? [392.0, 523.25, 659.25, 783.99, 1046.5]
        : kind === 'next'
        ? [329.63, 440.0, 587.33, 880.0]
        : [293.66, 440.0, 587.33];

    // Shimmering synth sweep chord
    const sweepOsc = this.ctx.createOscillator();
    const sweepGain = this.ctx.createGain();
    const sweepFilter = this.ctx.createBiquadFilter();
    sweepOsc.type = 'sawtooth';
    sweepOsc.frequency.setValueAtTime(kind === 'portal' ? 220 : 146.83, t);
    sweepOsc.frequency.exponentialRampToValueAtTime(kind === 'portal' ? 660 : 440, t + 0.42);
    sweepFilter.type = 'bandpass';
    sweepFilter.frequency.setValueAtTime(600, t);
    sweepFilter.frequency.exponentialRampToValueAtTime(2800, t + 0.42);
    sweepFilter.Q.setValueAtTime(2.4, t);

    sweepGain.gain.setValueAtTime(0.001, t);
    sweepGain.gain.linearRampToValueAtTime(0.18, t + 0.07);
    sweepGain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);

    sweepOsc.connect(sweepFilter);
    sweepFilter.connect(sweepGain);
    sweepGain.connect(this.sfxGain);
    sweepOsc.start(t);
    sweepOsc.stop(t + 0.5);

    notes.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      const noteTime = t + i * 0.055;
      osc.type = i === notes.length - 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, noteTime);
      gain.gain.setValueAtTime(0.2, noteTime);
      gain.gain.exponentialRampToValueAtTime(0.001, noteTime + 0.32);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(noteTime);
      osc.stop(noteTime + 0.34);
    });
  }

  public playRailLatch() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc2.type = 'sawtooth';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(1040, t + 0.12);
    osc2.frequency.setValueAtTime(1280, t);
    osc2.frequency.exponentialRampToValueAtTime(1760, t + 0.1);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, t);
    filter.Q.setValueAtTime(2.5, t);

    gain.gain.setValueAtTime(0.24, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc2.start(t);
    osc.stop(t + 0.16);
    osc2.stop(t + 0.16);
  }

  public playRailGrindSpark() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1550 + Math.random() * 450, t);
    osc.frequency.exponentialRampToValueAtTime(2400, t + 0.045);

    gain.gain.setValueAtTime(0.085, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.055);
  }

  public playGlideDeploy() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const notes = [392.0, 587.33, 783.99];
    notes.forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      const start = t + idx * 0.03;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.18, start + 0.22);

      gain.gain.setValueAtTime(0.14, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.24);

      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(start);
      osc.stop(start + 0.26);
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
      const combatBoostBpm = (this.musicBossActive || this.musicPursuitActive) ? 14 : this.musicUltimateActive ? 10 : 0;
      const dynamicBpm = 124 + combatBoostBpm + Math.max(0, Math.min(30, (this.runSpeedRatio - 1.0) * 48 + (this.comboEscalationMultiplier - 1.0) * 2.5));
      const dynamicInterval = (60 / dynamicBpm) / 4; // 16th notes reactive to run speed & combat intensity
      if (!this.ctx || !this.bgmGain) {
        this.bgmTimer = window.setTimeout(playStep, dynamicInterval * 1000);
        return;
      }
      if (this.isMuted || this.ctx.state === 'suspended') {
        this.bgmTimer = window.setTimeout(playStep, dynamicInterval * 1000);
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

        // High-speed reactive octave shimmer layer (>= 1.22x speed)
        if (this.runSpeedRatio >= 1.22 && step % 2 === 0) {
          const shimmerOsc = this.ctx.createOscillator();
          const shimmerGain = this.ctx.createGain();
          shimmerOsc.type = 'sawtooth';
          shimmerOsc.frequency.setValueAtTime(freq * 2, t);
          const shimFilter = this.ctx.createBiquadFilter();
          shimFilter.type = 'bandpass';
          shimFilter.frequency.setValueAtTime(1600 + (this.runSpeedRatio - 1.0) * 1400, t);
          shimFilter.Q.setValueAtTime(2.5, t);
          shimmerGain.gain.setValueAtTime(Math.max(0.001, 0.032 * this.bgmVol), t);
          shimmerGain.gain.exponentialRampToValueAtTime(0.001, t + dynamicInterval * 1.4);
          shimmerOsc.connect(shimFilter);
          shimFilter.connect(shimmerGain);
          shimmerGain.connect(this.bgmGain);
          shimmerOsc.start(t);
          shimmerOsc.stop(t + dynamicInterval * 1.5);
        }

        // Hyper-drive sub-pulse layer when dashing / speed-gating / blazing speed (>= 1.4x)
        if ((this.runSpeedRatio >= 1.4 || this.musicUltimateActive) && step % 4 === 2) {
          const pulseOsc = this.ctx.createOscillator();
          const pulseGain = this.ctx.createGain();
          pulseOsc.type = 'triangle';
          pulseOsc.frequency.setValueAtTime(220, t);
          pulseOsc.frequency.exponentialRampToValueAtTime(110, t + 0.08);
          pulseGain.gain.setValueAtTime(Math.max(0.001, 0.12 * this.bgmVol), t);
          pulseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
          pulseOsc.connect(pulseGain);
          pulseGain.connect(this.bgmGain);
          pulseOsc.start(t);
          pulseOsc.stop(t + 0.1);
        }

        // ADAPTIVE LAYER: Combat Ostinato Bass + Brass Stabs during Boss / Pursuit encounters
        if (this.musicBossActive || this.musicPursuitActive) {
          const combatNotes = [73.42, 73.42, 82.41, 87.31, 73.42, 73.42, 110.0, 98.0];
          const cFreq = combatNotes[step % combatNotes.length] * (this.musicPursuitActive ? 1.06 : 1.0);
          const ostOsc = this.ctx.createOscillator();
          const ostFilter = this.ctx.createBiquadFilter();
          const ostGain = this.ctx.createGain();
          ostOsc.type = 'sawtooth';
          ostOsc.frequency.setValueAtTime(cFreq * (step % 2 === 0 ? 1 : 2), t);
          ostFilter.type = 'lowpass';
          ostFilter.frequency.setValueAtTime(step % 4 === 0 ? 1150 : 620, t);
          ostGain.gain.setValueAtTime(Math.max(0.001, 0.11 * this.bgmVol), t);
          ostGain.gain.exponentialRampToValueAtTime(0.001, t + dynamicInterval * 1.1);
          ostOsc.connect(ostFilter);
          ostFilter.connect(ostGain);
          ostGain.connect(this.bgmGain);
          ostOsc.start(t);
          ostOsc.stop(t + dynamicInterval * 1.2);

          if (step % 8 === 0) {
            const stabOsc = this.ctx.createOscillator();
            const stabGain = this.ctx.createGain();
            stabOsc.type = 'sawtooth';
            stabOsc.frequency.setValueAtTime(293.66 * (step % 16 === 0 ? 1 : 1.189), t);
            stabGain.gain.setValueAtTime(Math.max(0.001, 0.08 * this.bgmVol), t);
            stabGain.gain.exponentialRampToValueAtTime(0.001, t + dynamicInterval * 3.2);
            const sFilter = this.ctx.createBiquadFilter();
            sFilter.type = 'bandpass';
            sFilter.frequency.setValueAtTime(1050, t);
            sFilter.Q.setValueAtTime(1.8, t);
            stabOsc.connect(sFilter);
            sFilter.connect(stabGain);
            stabGain.connect(this.bgmGain);
            stabOsc.start(t);
            stabOsc.stop(t + dynamicInterval * 3.4);
          }
        }

        // ADAPTIVE LAYER: Celestial Shimmer Choir Pad in Bonus Sky Realms
        if (this.musicBonusRealmActive && step % 8 === 0) {
          const padFreqs = [523.25, 659.25, 783.99, 987.77];
          const pFreq = padFreqs[(Math.floor(step / 8)) % padFreqs.length];
          const padOsc = this.ctx.createOscillator();
          const padGain = this.ctx.createGain();
          padOsc.type = 'sine';
          padOsc.frequency.setValueAtTime(pFreq, t);
          padGain.gain.setValueAtTime(0.001, t);
          padGain.gain.linearRampToValueAtTime(Math.max(0.002, 0.085 * this.bgmVol), t + 0.14);
          padGain.gain.exponentialRampToValueAtTime(0.001, t + dynamicInterval * 7.5);
          padOsc.connect(padGain);
          padGain.connect(this.bgmGain);
          padOsc.start(t);
          padOsc.stop(t + dynamicInterval * 7.8);
        }

        // ADAPTIVE LAYER: Electric Zipline / Fever Counter-Melody
        if ((this.musicZipliningActive || this.musicFeverActive || this.musicUltimateActive) && step % 4 === 1) {
          const leadCounter = [587.33, 698.46, 880.0, 1046.5];
          const lFreq = leadCounter[Math.floor(step / 4) % leadCounter.length];
          const lcOsc = this.ctx.createOscillator();
          const lcGain = this.ctx.createGain();
          lcOsc.type = 'triangle';
          lcOsc.frequency.setValueAtTime(lFreq, t);
          lcGain.gain.setValueAtTime(Math.max(0.001, 0.065 * this.bgmVol), t);
          lcGain.gain.exponentialRampToValueAtTime(0.001, t + dynamicInterval * 2.2);
          lcOsc.connect(lcGain);
          lcGain.connect(this.bgmGain);
          lcOsc.start(t);
          lcOsc.stop(t + dynamicInterval * 2.4);
        }

        this.bgmStep++;
      } catch {
        // Ignore transient audio scheduling hiccups
      }
      this.bgmTimer = window.setTimeout(playStep, dynamicInterval * 1000);
    };

    playStep();
  }

  public playJetpackRingCombo(combo: number = 1) {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const semis = Math.min(14, Math.max(0, combo - 1) * 2);
    const root = 523.25 * Math.pow(2, semis / 12);

    const oscA = this.ctx.createOscillator();
    const oscB = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    oscA.type = 'triangle';
    oscB.type = 'sine';
    oscA.frequency.setValueAtTime(root, t);
    oscA.frequency.exponentialRampToValueAtTime(root * 1.5, t + 0.22);
    oscB.frequency.setValueAtTime(root * 1.5, t + 0.04);
    oscB.frequency.exponentialRampToValueAtTime(root * 2.0, t + 0.28);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.28, t + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);

    oscA.connect(gain);
    oscB.connect(gain);
    gain.connect(this.sfxGain);
    oscA.start(t);
    oscB.start(t + 0.04);
    oscA.stop(t + 0.36);
    oscB.stop(t + 0.36);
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
