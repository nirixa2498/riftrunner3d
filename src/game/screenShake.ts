/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ScreenShakeIntensity } from '../types/game';

export interface ShakeOffset {
  x: number;
  y: number;
  roll: number;
}

const SHAKE_MULTIPLIERS: Record<ScreenShakeIntensity, number> = {
  off: 0,
  low: 0.5,
  medium: 1.0,
  high: 1.45,
  cinematic: 1.75,
};

export class ScreenShakeUtility {
  private amplitude: number = 0;
  private duration: number = 0;
  private timer: number = 0;
  private frequency: number = 32;
  private seed: number = 0;
  private intensityScale: number = 1.0;

  public setIntensityMode(mode: ScreenShakeIntensity = 'medium'): void {
    this.intensityScale = SHAKE_MULTIPLIERS[mode] ?? 1.0;
    if (this.intensityScale <= 0) {
      this.reset();
    }
  }

  public reset(): void {
    this.amplitude = 0;
    this.duration = 0;
    this.timer = 0;
    this.seed = 0;
  }

  public triggerImpact(intensity: number, durationSeconds: number = 0.28): void {
    if (this.intensityScale <= 0) return;
    const scaledIntensity = intensity * this.intensityScale;
    // Preserve stronger active shake while blending new high-impact events
    if (scaledIntensity >= this.amplitude * 0.7) {
      this.amplitude = Math.min(1.65, scaledIntensity);
      this.duration = Math.max(0.1, durationSeconds);
      this.timer = this.duration;
      this.seed = Math.random() * 100;
    }
  }

  public triggerDash(intensity: number = 0.22): void {
    this.triggerImpact(intensity, 0.26);
  }

  public triggerCollision(): void {
    this.triggerImpact(0.55, 0.34);
  }

  public triggerBossHit(): void {
    this.triggerImpact(0.62, 0.36);
  }

  public triggerLightning(): void {
    this.triggerImpact(0.18, 0.2);
  }

  public triggerComboMilestone(tier: 10 | 15 | 25 | 50): void {
    if (tier >= 50) {
      this.triggerImpact(0.78, 0.45);
    } else if (tier >= 25) {
      this.triggerImpact(0.58, 0.38);
    } else if (tier >= 15) {
      this.triggerImpact(0.46, 0.33);
    } else {
      this.triggerImpact(0.36, 0.28);
    }
  }

  public get currentStrength(): number {
    if (this.intensityScale <= 0 || this.timer <= 0 || this.duration <= 0) return 0;
    const decay = Math.pow(this.timer / this.duration, 1.5);
    return this.amplitude * decay;
  }

  public update(dt: number): void {
    if (this.timer > 0) {
      this.timer = Math.max(0, this.timer - dt);
      this.seed += dt * this.frequency;
    }
  }

  public getOffset(): ShakeOffset {
    const strength = this.currentStrength;
    if (strength <= 0.001) {
      return { x: 0, y: 0, roll: 0 };
    }
    const x = Math.sin(this.seed * 1.7) * strength * 0.68;
    const y = Math.cos(this.seed * 2.3) * strength * 0.54;
    const roll = Math.sin(this.seed * 1.3) * strength * 0.035;
    return { x, y, roll };
  }
}
