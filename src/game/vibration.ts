/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Web Vibration API & Native Android Bridge Utility for tactile feedback

import { HapticIntensity } from '../types/game';

export type VibrationPattern = number | number[];

declare global {
  interface Window {
    AndroidBridge?: {
      vibrate?: (durationMs: number) => void;
      vibratePattern?: (patternCsv: string) => void;
      cancelVibration?: () => void;
    };
  }
}

const INTENSITY_SCALES: Record<HapticIntensity, number> = {
  low: 0.55,
  medium: 1.0,
  high: 1.55,
};

class GameVibrationUtility {
  private enabled: boolean = true;
  private intensity: HapticIntensity = 'medium';

  public isSupported(): boolean {
    const hasNative =
      typeof window !== 'undefined' &&
      typeof window.AndroidBridge?.vibrate === 'function';
    const hasWeb =
      typeof navigator !== 'undefined' &&
      'vibrate' in navigator &&
      typeof navigator.vibrate === 'function';
    return hasNative || hasWeb;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.cancel();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setIntensity(intensity: HapticIntensity): void {
    this.intensity = intensity;
  }

  public getIntensity(): HapticIntensity {
    return this.intensity;
  }

  private scalePattern(pattern: VibrationPattern): VibrationPattern {
    const factor = INTENSITY_SCALES[this.intensity] ?? 1.0;
    if (typeof pattern === 'number') {
      return Math.max(6, Math.round(pattern * factor));
    }
    // Scale vibration durations (even indices) while keeping pause gaps proportional
    return pattern.map((ms, idx) =>
      idx % 2 === 0
        ? Math.max(6, Math.round(ms * factor))
        : Math.max(10, Math.round(ms * (0.85 + factor * 0.15)))
    );
  }

  public vibrate(pattern: VibrationPattern): boolean {
    if (!this.enabled) {
      return false;
    }
    const scaled = this.scalePattern(pattern);
    try {
      if (typeof window !== 'undefined' && window.AndroidBridge) {
        if (Array.isArray(scaled) && typeof window.AndroidBridge.vibratePattern === 'function') {
          window.AndroidBridge.vibratePattern(scaled.join(','));
          return true;
        }
        if (typeof scaled === 'number' && typeof window.AndroidBridge.vibrate === 'function') {
          window.AndroidBridge.vibrate(scaled);
          return true;
        }
      }
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        return navigator.vibrate(scaled);
      }
      return false;
    } catch {
      return false;
    }
  }

  public cancel(): void {
    try {
      if (typeof window !== 'undefined' && typeof window.AndroidBridge?.cancelVibration === 'function') {
        window.AndroidBridge.cancelVibration();
      }
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(0);
      }
    } catch {
      // Ignore environments restricting vibrate
    }
  }

  // Distinct tactile gameplay profiles
  public vibrateJump(): void {
    this.vibrate(18);
  }

  public vibrateDoubleJump(): void {
    this.vibrate([16, 24, 26]);
  }

  // Sharp pulse for obstacle collisions
  public vibrateCollision(): void {
    this.vibrate([70, 22, 110]);
  }

  // Protective deflection pulse when Energy Shield absorbs an obstacle hit
  public vibrateShieldBreak(): void {
    this.vibrate([38, 18, 28]);
  }

  // Double-tap pattern for successful lane switches
  public vibrateLaneSwitch(): void {
    this.vibrate([12, 24, 14]);
  }

  // Sustained light rumble for magnet power-up pickup
  public vibrateMagnetPickup(): void {
    this.vibrate([18, 18, 22, 18, 24, 18, 28]);
  }

  public vibrateShieldPickup(): void {
    this.vibrate([22, 20, 35]);
  }

  public vibrateMultiplierPickup(): void {
    this.vibrate([18, 16, 18, 16, 30]);
  }

  public vibrateSkyFever(): void {
    this.vibrate([28, 20, 42, 20, 56]);
  }

  public vibrateCrystalPickup(): void {
    this.vibrate([16, 20, 32]);
  }

  public vibrateCoinPickup(): void {
    this.vibrate(10);
  }

  public vibrateDash(): void {
    this.vibrate([25, 15, 40]);
  }

  public vibrateSlide(): void {
    this.vibrate(20);
  }

  public vibrateAttack(): void {
    this.vibrate(24);
  }

  public vibrateBossHit(): void {
    this.vibrate([35, 18, 48]);
  }

  public vibrateVictory(): void {
    this.vibrate([30, 40, 30, 40, 80]);
  }

  public vibrateTest(): void {
    this.vibrate([25, 30, 45]);
  }
}

export const vibrationManager = new GameVibrationUtility();
