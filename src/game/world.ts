/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  LevelConfig,
  BossState,
  GraphicQuality,
  GameplayWeatherKind,
  ParticleLodLevel,
  TrailCosmetic,
  DifficultyMode,
  WorldThemeId,
} from '../types/game';
import {
  ENDLESS_LEVEL_ID,
  BOSS_RUSH_LEVEL_ID,
  ELITE_BOSS_LEVEL_ID,
  DAILY_RAID_LEVEL_ID,
  TRAIL_COSMETICS,
  isBossLevel,
  getBossArchetype,
  getDifficultyTuning,
} from './levels';
import { getWorldThemePreset } from './worldThemes';
import { soundManager } from './audio';

// Software WebGL detection - safe for mobile and desktop without false positives
export const isSoftwareGl = (() => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const gpu = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    }
    return false;
  } catch {
    return false;
  }
})();

export interface PlatformSegment {
  zCenter: number;
  zEnd: number;
  box: THREE.Box3;
  mesh: THREE.Object3D;
  isCollapsible?: boolean;
  collapseTimer?: number;
  isCollapsed?: boolean;
  isMoving?: boolean;
  moveAxis?: 'x' | 'y';
  moveRange?: number;
  moveSpeed?: number;
  initialPos?: THREE.Vector3;
}

export interface SkyRailSegment {
  id: string;
  x: number;
  y: number;
  zStart: number;
  zEnd: number;
  mesh: THREE.Object3D;
  colorHex: number;
  hasBoostRamp?: boolean;
  rampZStart?: number;
}

export interface WallRunSegment {
  id: string;
  side: -1 | 1; // -1 = left wall (-3.85), +1 = right wall (+3.85)
  xWall: number;
  yBottom: number;
  yTop: number;
  zStart: number;
  zEnd: number;
  mesh: THREE.Object3D;
  chevronMeshes: THREE.Mesh[];
}

export interface SpeedGateRing {
  id: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  triggered: boolean;
  expired: boolean;
  countdown: number; // seconds remaining once visible ahead
  maxCountdown: number;
  mesh: THREE.Object3D;
  outerRing: THREE.Mesh;
  timerRing: THREE.Mesh;
}

export interface GlideThermalZone {
  id: string;
  zStart: number;
  zEnd: number;
  launchY: number;
  mesh: THREE.Object3D;
  ringMeshes: THREE.Mesh[];
}

export interface InteractiveObstacle {
  id: string;
  z: number;
  type:
    | 'blade'
    | 'roller'
    | 'laser'
    | 'rift_gate'
    | 'speed_pad'
    | 'jump_pad'
    | 'sweeper_drone'
    | 'pulse_barrier'
    | 'crusher_piston'
    | 'shock_ring'
    | 'plasma_mine'
    | 'surge_ring';
  mesh: THREE.Object3D;
  box: THREE.Box3;
  rotationSpeed?: number;
  requiresDash?: boolean;
  isActive: boolean;
  clearedCounted?: boolean;
  baseX?: number;
  baseY?: number;
  motionSpeed?: number;
  motionRange?: number;
  motionPhase?: number;
  boxHalfSize?: THREE.Vector3;
}

export type CollectibleType =
  | 'coin'
  | 'crystal'
  | 'energy'
  | 'health'
  | 'powerup_magnet'
  | 'powerup_shield'
  | 'powerup_multiplier';

export interface CollectibleItem {
  id: string;
  type: CollectibleType;
  mesh: THREE.Object3D;
  pos: THREE.Vector3;
  collected: boolean;
  value: number;
}

export interface BladeWaveProjectile {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  active: boolean;
  speed: number;
  damageMultiplier: number;
  life: number;
  targetLane: -1 | 0 | 1;
}

export interface BossCounterOrb {
  mesh: THREE.Group;
  coreMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  pos: THREE.Vector3;
  active: boolean;
  reflected: boolean;
  speed: number;
}

export interface BossWeakPointNode {
  lane: -1 | 0 | 1;
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
}

export interface SkyBoss {
  group: THREE.Group;
  bodyMesh: THREE.Mesh;
  coreMesh: THREE.Mesh;
  shieldMesh: THREE.Mesh;
  weakPointNodes: BossWeakPointNode[];
  crownRing?: THREE.Mesh;
  leftWing?: THREE.Mesh;
  rightWing?: THREE.Mesh;
  leftHand: THREE.Group;
  rightHand: THREE.Group;
  state: BossState;
  shockwaves: Array<{ mesh: THREE.Mesh; radius: number; maxRadius: number; active: boolean }>;
  counterOrbs: BossCounterOrb[];
  handSlamTimer: number;
  salvoCount: number;
  archetypeIndex: number;
  coreColorHex: number;
  shockwaveColorHex: number;
}

interface BurstParticle {
  index: number;
  pos: THREE.Vector3;
  rot: THREE.Euler;
  vel: THREE.Vector3;
  spin: THREE.Vector3;
  scaleVec: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
}

interface SparkRing {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  maxScale: number;
}

interface DashShockwave {
  group: THREE.Group;
  torusMesh: THREE.Mesh;
  groundRingMesh: THREE.Mesh;
  coreHaloMesh: THREE.Mesh;
  life: number;
  maxLife: number;
  maxScale: number;
}

const PARTICLE_POOL_SIZE = 288;
const NEON_STREAK_POOL_SIZE = 144;
const IS_LOW_HARDWARE_DEVICE =
  typeof navigator !== 'undefined' &&
  typeof navigator.hardwareConcurrency === 'number' &&
  navigator.hardwareConcurrency > 0 &&
  navigator.hardwareConcurrency <= 4;
const IS_MOBILE_DEVICE =
  typeof navigator !== 'undefined' &&
  /Android|iPhone|iPad|iPod|Mobile|wv/i.test(navigator.userAgent || '');

const _dummy = new THREE.Object3D();
const _pDummy = new THREE.Object3D();
const _pColor = new THREE.Color();
const _zeroMatrix = new THREE.Matrix4().makeScale(0, 0, 0);

export type WeatherKind = 'clear' | 'rain' | 'embers' | 'snow' | 'meteors' | 'solar' | 'nebula';

interface TimeOfDayKeyframe {
  top: number;
  horizon: number;
  bottom: number;
  fog: number;
  sun: number;
  sunDir: [number, number, number];
  sunIntensity: number;
  starOpacity: number;
  dirIntensity: number;
  hemiSky: number;
  hemiGround: number;
}

const DAY_CYCLE_KEYFRAMES: TimeOfDayKeyframe[] = [
  // 0: Golden Sunset
  {
    top: 0x3b0764,
    horizon: 0xf97316,
    bottom: 0x1e1b4b,
    fog: 0xfdba74,
    sun: 0xfde047,
    sunDir: [0.58, 0.22, 0.78],
    sunIntensity: 1.32,
    starOpacity: 0.16,
    dirIntensity: 2.35,
    hemiSky: 0xffedd5,
    hemiGround: 0x7c2d12,
  },
  // 1: Crimson-Violet Twilight
  {
    top: 0x311042,
    horizon: 0xe11d48,
    bottom: 0x170d2e,
    fog: 0xfb7185,
    sun: 0xfca5a5,
    sunDir: [-0.36, 0.18, 0.91],
    sunIntensity: 1.15,
    starOpacity: 0.45,
    dirIntensity: 2.05,
    hemiSky: 0xfecdd3,
    hemiGround: 0x4c1d95,
  },
  // 2: Deep Starlight Indigo
  {
    top: 0x090d2e,
    horizon: 0x312e81,
    bottom: 0x030712,
    fog: 0x312e81,
    sun: 0xe0f2fe,
    sunDir: [-0.28, 0.48, 0.83],
    sunIntensity: 0.82,
    starOpacity: 0.88,
    dirIntensity: 1.85,
    hemiSky: 0x818cf8,
    hemiGround: 0x1e1b4b,
  },
  // 3: Vivid Aurora Night
  {
    top: 0x021b2b,
    horizon: 0x0d9488,
    bottom: 0x020617,
    fog: 0x0f766e,
    sun: 0x99f6e4,
    sunDir: [0.18, 0.62, 0.76],
    sunIntensity: 0.72,
    starOpacity: 0.98,
    dirIntensity: 1.8,
    hemiSky: 0x5eead4,
    hemiGround: 0x042f2e,
  },
];

interface EndlessAtmospherePreset {
  label: string;
  weather: WeatherKind;
  skyTop: number;
  skyHorizon: number;
  skyBottom: number;
  fog: number;
  fogDensity: number;
  sun: number;
  sunDir: [number, number, number];
  sunIntensity: number;
  starOpacity: number;
  dirIntensity: number;
  hemiSky: number;
  hemiGround: number;
  particleColor: number;
  particleSize: number;
  particleOpacity: number;
}

const ENDLESS_ATMOSPHERES: EndlessAtmospherePreset[] = [
  {
    label: 'Dawn Sky · Clear',
    weather: 'clear',
    skyTop: 0x1d4ed8,
    skyHorizon: 0xfdba74,
    skyBottom: 0x0f172a,
    fog: 0x93c5fd,
    fogDensity: 0.0012,
    sun: 0xfffbeb,
    sunDir: [0.52, 0.26, 0.81],
    sunIntensity: 1.05,
    starOpacity: 0.12,
    dirIntensity: 2.6,
    hemiSky: 0xe0f2fe,
    hemiGround: 0x0284c7,
    particleColor: 0xffffff,
    particleSize: 0.25,
    particleOpacity: 0,
  },
  {
    label: 'Golden Sunset · Embers',
    weather: 'embers',
    skyTop: 0x450a0a,
    skyHorizon: 0xf97316,
    skyBottom: 0x1e1b4b,
    fog: 0xfb923c,
    fogDensity: 0.0014,
    sun: 0xfdba74,
    sunDir: [-0.45, 0.2, 0.87],
    sunIntensity: 1.25,
    starOpacity: 0.32,
    dirIntensity: 2.5,
    hemiSky: 0xffedd5,
    hemiGround: 0x9a3412,
    particleColor: 0xfdba74,
    particleSize: 0.32,
    particleOpacity: 0.85,
  },
  {
    label: 'Storm Tempest · Rain',
    weather: 'rain',
    skyTop: 0x0f172a,
    skyHorizon: 0x334155,
    skyBottom: 0x020617,
    fog: 0x334155,
    fogDensity: 0.00175,
    sun: 0x93c5fd,
    sunDir: [0.15, 0.6, 0.78],
    sunIntensity: 0.35,
    starOpacity: 0.08,
    dirIntensity: 2.0,
    hemiSky: 0x64748b,
    hemiGround: 0x0f172a,
    particleColor: 0xbae6fd,
    particleSize: 0.24,
    particleOpacity: 0.72,
  },
  {
    label: 'Starlight Night · Clear',
    weather: 'clear',
    skyTop: 0x030712,
    skyHorizon: 0x1e1b4b,
    skyBottom: 0x020617,
    fog: 0x1e1b4b,
    fogDensity: 0.0014,
    sun: 0xa5f3fc,
    sunDir: [-0.28, 0.56, 0.78],
    sunIntensity: 0.75,
    starOpacity: 0.96,
    dirIntensity: 2.15,
    hemiSky: 0x6366f1,
    hemiGround: 0x090d24,
    particleColor: 0xa5f3fc,
    particleSize: 0.25,
    particleOpacity: 0,
  },
  {
    label: 'Aurora Borealis · Snow',
    weather: 'snow',
    skyTop: 0x022c22,
    skyHorizon: 0x0d9488,
    skyBottom: 0x042f2e,
    fog: 0x2dd4bf,
    fogDensity: 0.0012,
    sun: 0xa7f3d0,
    sunDir: [0.35, 0.48, 0.8],
    sunIntensity: 0.85,
    starOpacity: 0.65,
    dirIntensity: 2.4,
    hemiSky: 0x99f6e4,
    hemiGround: 0x134e4a,
    particleColor: 0xecfeff,
    particleSize: 0.34,
    particleOpacity: 0.8,
  },
  {
    label: 'Astral Night · Meteors',
    weather: 'meteors',
    skyTop: 0x090524,
    skyHorizon: 0x312e81,
    skyBottom: 0x020617,
    fog: 0x4338ca,
    fogDensity: 0.00115,
    sun: 0xc7d2fe,
    sunDir: [-0.32, 0.58, 0.75],
    sunIntensity: 0.9,
    starOpacity: 1.0,
    dirIntensity: 2.35,
    hemiSky: 0xa5b4fc,
    hemiGround: 0x1e1b4b,
    particleColor: 0x7dd3fc,
    particleSize: 0.38,
    particleOpacity: 0.92,
  },
  {
    label: 'Solar Flare · Storm',
    weather: 'solar',
    skyTop: 0x451a03,
    skyHorizon: 0xf59e0b,
    skyBottom: 0x2a0a05,
    fog: 0xfbbf24,
    fogDensity: 0.0012,
    sun: 0xfef08a,
    sunDir: [0.25, 0.45, 0.85],
    sunIntensity: 1.45,
    starOpacity: 0.25,
    dirIntensity: 2.65,
    hemiSky: 0xfef3c7,
    hemiGround: 0x9a3412,
    particleColor: 0xfde047,
    particleSize: 0.36,
    particleOpacity: 0.9,
  },
  {
    label: 'Neon Nebula · Cosmic Storm',
    weather: 'nebula',
    skyTop: 0x0b0422,
    skyHorizon: 0xa21caf,
    skyBottom: 0x050314,
    fog: 0x701a75,
    fogDensity: 0.00115,
    sun: 0x67e8f9,
    sunDir: [-0.36, 0.52, 0.78],
    sunIntensity: 0.95,
    starOpacity: 0.94,
    dirIntensity: 2.45,
    hemiSky: 0xf0abfc,
    hemiGround: 0x1e1b4b,
    particleColor: 0xe879f9,
    particleSize: 0.38,
    particleOpacity: 0.88,
  },
];

const SKY_VERTEX_SHADER = `
  varying vec3 vWorldDir;
  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const SKY_FRAGMENT_SHADER = `
  uniform vec3 uTopColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uBottomColor;
  uniform vec3 uSunColor;
  uniform vec3 uSunDirection;
  uniform float uSunIntensity;
  uniform float uStarOpacity;
  uniform float uMeteorIntensity;
  uniform float uSolarStormIntensity;
  uniform float uNebulaIntensity;
  uniform float uAuroraIntensity;
  uniform float uLightningFlash;
  uniform float uLightningSeed;
  uniform float uTime;

  varying vec3 vWorldDir;

  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float h = dir.y;

    // Vertical gradient: lower void -> crisp horizon band -> zenith sky
    vec3 skyCol = mix(uHorizonColor, uTopColor, smoothstep(0.0, 0.52, max(h, 0.0)));
    skyCol = mix(uBottomColor, skyCol, smoothstep(-0.35, 0.05, h));

    // Tight horizon highlight (zero washed-out haze)
    float horizonGlow = pow(1.0 - abs(h), 10.0);
    skyCol += uHorizonColor * horizonGlow * 0.08;

    // Subtle crisp upper-sky light ribbons
    float wave = sin(dir.x * 5.5 + uTime * 0.18) * cos(dir.z * 4.5 - uTime * 0.12);
    float ribbon = smoothstep(0.28, 0.88, wave) * smoothstep(0.14, 0.65, h) * 0.045;
    skyCol += mix(uHorizonColor, uSunColor, 0.5) * ribbon;

    // Glowing Aurora Borealis curtains (shimmering emerald, teal, cyan & crown violet waves)
    if (uAuroraIntensity > 0.01 && h > 0.01) {
      float az = atan(dir.x, dir.z);
      float foldA = sin(az * 4.2 + uTime * 0.34 + h * 3.1) + 0.5 * cos(az * 7.5 - uTime * 0.48);
      float bandA = smoothstep(0.08, 0.92, foldA * 0.48 + 0.52);
      float raysA = 0.55 + 0.45 * sin(az * 26.0 + uTime * 1.15 + foldA * 2.2);
      float elevA = smoothstep(0.03, 0.22, h) * (1.0 - smoothstep(0.32, 0.78, h));

      float foldB = cos(az * 3.4 - uTime * 0.27 + h * 2.5) + 0.45 * sin(az * 6.8 + uTime * 0.41);
      float bandB = smoothstep(0.16, 0.95, foldB * 0.45 + 0.5);
      float raysB = 0.55 + 0.45 * cos(az * 31.0 - uTime * 1.35 + foldB * 2.0);
      float elevB = smoothstep(0.08, 0.28, h) * (1.0 - smoothstep(0.42, 0.88, h));

      vec3 emeraldTeal = mix(vec3(0.08, 0.92, 0.58), vec3(0.14, 0.84, 0.96), smoothstep(0.14, 0.48, h));
      vec3 crownViolet = mix(vec3(0.22, 0.86, 0.96), vec3(0.76, 0.38, 0.98), smoothstep(0.22, 0.58, h));
      vec3 auroraCol = emeraldTeal * bandA * raysA * elevA * 0.62 + crownViolet * bandB * raysB * elevB * 0.46;
      skyCol += auroraCol * uAuroraIntensity;
    }

    // Drifting Neon Nebula cosmic plasma clouds (magenta / electric cyan / violet)
    if (uNebulaIntensity > 0.01) {
      float nWave1 = sin(dir.x * 6.4 + dir.z * 4.2 + uTime * 0.42) * cos(dir.y * 5.2 - uTime * 0.28);
      float nWave2 = cos(dir.z * 8.6 - dir.x * 5.0 - uTime * 0.54) * sin((dir.x + dir.y) * 4.8 + uTime * 0.32);
      float cloudA = smoothstep(-0.15, 0.85, nWave1) * smoothstep(-0.1, 0.78, h);
      float cloudB = smoothstep(0.05, 0.9, nWave2) * smoothstep(0.0, 0.85, h);
      vec3 nebulaGlow = vec3(0.92, 0.22, 0.86) * cloudA * 0.44 + vec3(0.14, 0.86, 0.98) * cloudB * 0.38;
      float pulseNeb = 0.85 + 0.15 * sin(uTime * 1.9 + dir.x * 3.0);
      skyCol += nebulaGlow * pulseNeb * uNebulaIntensity;
    }

    // Solar Storm dynamic coronal flares & radiant plasma arcs
    if (uSolarStormIntensity > 0.01) {
      float solarArc = sin(dir.x * 11.0 + uTime * 1.45) * cos(dir.y * 8.0 - uTime * 0.95);
      float flareBand = smoothstep(0.25, 0.92, solarArc) * smoothstep(-0.08, 0.72, h);
      float pulse = 0.7 + 0.3 * sin(uTime * 3.1 + dir.x * 4.0);
      skyCol += vec3(1.0, 0.56, 0.14) * flareBand * pulse * 0.42 * uSolarStormIntensity;
    }

    // Thunderstorm Lightning Flash & Procedural Branched Sky Bolt
    if (uLightningFlash > 0.01) {
      float stormCloud = smoothstep(-0.2, 0.8, sin(dir.x * 4.4 + uLightningSeed * 5.0) * cos(dir.z * 3.8));
      float cloudBloom = smoothstep(-0.04, 0.65, h) * (0.35 + 0.65 * stormCloud);
      skyCol += vec3(0.68, 0.88, 1.0) * cloudBloom * uLightningFlash * 0.78;

      if (h > 0.02 && h < 0.72) {
        float strikeAz = (uLightningSeed - 0.5) * 2.2;
        float relX = atan(dir.x, dir.z) - strikeAz;
        float zig = sin(h * 26.0 + uLightningSeed * 19.0) * 0.032 + sin(h * 58.0 - uLightningSeed * 11.0) * 0.014;
        float distMain = abs(relX - zig);
        float coreBolt = smoothstep(0.013, 0.001, distMain);
        float haloBolt = smoothstep(0.085, 0.005, distMain) * 0.45;

        // Forked secondary branch
        float branchOffset = (h - 0.34) * 0.28 + sin(h * 42.0 + uLightningSeed * 7.0) * 0.016;
        float branchMask = step(0.14, h) * step(h, 0.46);
        float distBranch = abs(relX - zig - branchOffset);
        float branchBolt = (smoothstep(0.009, 0.001, distBranch) + smoothstep(0.05, 0.004, distBranch) * 0.32) * branchMask;

        float boltFade = smoothstep(0.02, 0.12, h) * (1.0 - smoothstep(0.54, 0.72, h));
        skyCol += vec3(0.86, 0.96, 1.0) * (coreBolt * 2.6 + haloBolt + branchBolt * 1.45) * boltFade * uLightningFlash;
      }
    }

    // Sun / Moon disc & atmospheric halo
    float sunDot = max(dot(dir, normalize(uSunDirection)), 0.0);
    float sunHalo = pow(sunDot, 12.0) * 0.35 * uSunIntensity;
    float sunDisc = smoothstep(0.9965, 0.9992, sunDot) * 1.45 * uSunIntensity;
    skyCol += uSunColor * (sunHalo + sunDisc);

    // Multi-layer procedural twinkling starfield (visible during dawn/dusk/night/meteors/nebula/aurora)
    float effectiveStars = max(uStarOpacity, max(uAuroraIntensity * 0.65, max(uMeteorIntensity * 0.94, uNebulaIntensity * 0.88)));
    if (effectiveStars > 0.01 && h > 0.01) {
      vec3 starGrid = floor(dir * 165.0);
      float rnd = hash31(starGrid);
      if (rnd > 0.991) {
        float twinkle = 0.55 + 0.45 * sin(uTime * 3.2 + rnd * 120.0);
        float horizonFade = smoothstep(0.01, 0.26, h);
        skyCol += vec3(0.92, 0.96, 1.0) * twinkle * effectiveStars * horizonFade * 1.15;
      }
      vec3 colorStarGrid = floor(dir * 115.0 + vec3(7.1, 3.3, 9.7));
      float rndColor = hash31(colorStarGrid);
      if (rndColor > 0.995) {
        float twinkleB = 0.5 + 0.5 * cos(uTime * 2.6 + rndColor * 90.0);
        vec3 starTint = fract(rndColor * 31.7) > 0.5 ? vec3(0.55, 0.92, 1.0) : vec3(0.98, 0.74, 0.98);
        skyCol += starTint * twinkleB * effectiveStars * smoothstep(0.04, 0.32, h) * 1.25;
      }
    }

    // Meteor Shower diagonal shooting star streaks in skybox
    if (uMeteorIntensity > 0.01 && h > 0.04) {
      vec2 skyUv = vec2(atan(dir.x, dir.z) * 3.2, dir.y * 5.0);
      vec2 diagUv = vec2(skyUv.x + skyUv.y * 1.35, skyUv.y - skyUv.x * 0.45);
      float laneId = floor(diagUv.y * 4.8);
      float laneSeed = hash21(vec2(laneId, 17.3));
      float travel = fract(diagUv.x * 0.22 + uTime * (0.58 + laneSeed * 0.45) + laneSeed * 13.7);
      float streakMask = smoothstep(0.82, 0.985, travel) * (1.0 - smoothstep(0.99, 1.0, travel));
      float headGlow = smoothstep(0.965, 0.992, travel) * (1.0 - smoothstep(0.992, 1.0, travel));
      float thinLine = smoothstep(0.14, 0.0, abs(fract(diagUv.y * 4.8) - 0.5));
      float heightFade = smoothstep(0.04, 0.25, h) * smoothstep(0.95, 0.35, h);
      vec3 meteorColor = mix(vec3(0.45, 0.88, 1.0), vec3(1.0, 0.96, 0.88), headGlow);
      skyCol += meteorColor * (streakMask * 2.0 + headGlow * 1.4) * thinLine * heightFade * uMeteorIntensity;
    }

    gl_FragColor = vec4(skyCol, 1.0);
  }
`;

// Ultra-HD Perceptual Contrast-Adaptive Sharpening (CAS) & Micro-Contrast Shader (runs post-OutputPass in sRGB space)
const ULTRA_HD_CLARITY_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uSharpness: { value: 0.78 },
    uContrast: { value: 1.06 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uSharpness;
    uniform float uContrast;
    varying vec2 vUv;

    float luma(vec3 c) {
      return dot(c, vec3(0.299, 0.587, 0.114));
    }

    void main() {
      vec2 texel = 1.0 / max(uResolution, vec2(1.0));
      vec4 center = texture2D(tDiffuse, vUv);

      vec3 n = texture2D(tDiffuse, vUv + vec2(0.0, texel.y)).rgb;
      vec3 s = texture2D(tDiffuse, vUv - vec2(0.0, texel.y)).rgb;
      vec3 e = texture2D(tDiffuse, vUv + vec2(texel.x, 0.0)).rgb;
      vec3 w = texture2D(tDiffuse, vUv - vec2(texel.x, 0.0)).rgb;

      vec3 ne = texture2D(tDiffuse, vUv + vec2(texel.x, texel.y)).rgb;
      vec3 nw = texture2D(tDiffuse, vUv + vec2(-texel.x, texel.y)).rgb;
      vec3 se = texture2D(tDiffuse, vUv + vec2(texel.x, -texel.y)).rgb;
      vec3 sw = texture2D(tDiffuse, vUv + vec2(-texel.x, -texel.y)).rgb;

      // Local min/max luminance guard prevents halo ringing on high-contrast glowing edges
      float lC = luma(center.rgb);
      float lMin = min(lC, min(min(luma(n), luma(s)), min(luma(e), luma(w))));
      float lMax = max(lC, max(max(luma(n), luma(s)), max(luma(e), luma(w))));
      float localRange = max(0.001, lMax - lMin);

      // 8-tap isotropic surround average (cardinal weighted 2x over diagonal)
      vec3 surround = (n + s + e + w) * 0.1666667 + (ne + nw + se + sw) * 0.0833333;
      vec3 detail = center.rgb - surround;

      // Adaptive gain tapers softly on already-clipping edges
      float adaptiveWeight = uSharpness * clamp(1.0 - localRange * 0.35, 0.45, 1.0);
      vec3 crisp = center.rgb + clamp(detail, vec3(-0.14), vec3(0.14)) * adaptiveWeight;

      // Clean perceptual sRGB micro-contrast
      crisp = clamp((crisp - 0.5) * uContrast + 0.5, vec3(0.0), vec3(1.0));
      gl_FragColor = vec4(crisp, center.a);
    }
  `,
};

const WEATHER_PARTICLE_COUNT = 160;
const _targetSkyColor = new THREE.Color();
const _targetHorizonColor = new THREE.Color();
const _targetBottomColor = new THREE.Color();
const _targetFogColor = new THREE.Color();
const _targetSunColor = new THREE.Color();
const _targetSunDir = new THREE.Vector3();
const _targetHemiSky = new THREE.Color();
const _targetHemiGround = new THREE.Color();
const _lerpA = new THREE.Color();
const _lerpB = new THREE.Color();
const _trailCenter = new THREE.Vector3();

export class WorldManager {
  public scene: THREE.Scene;
  public renderer: THREE.WebGLRenderer;
  public camera: THREE.PerspectiveCamera;
  public dirLight: THREE.DirectionalLight;
  public hemiLight: THREE.HemisphereLight;

  // Shader-Based Skybox & Scenery
  public skyDome: THREE.Mesh;
  private skyUniforms: {
    uTopColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
    uBottomColor: { value: THREE.Color };
    uSunColor: { value: THREE.Color };
    uSunDirection: { value: THREE.Vector3 };
    uSunIntensity: { value: number };
    uStarOpacity: { value: number };
    uMeteorIntensity: { value: number };
    uSolarStormIntensity: { value: number };
    uNebulaIntensity: { value: number };
    uAuroraIntensity: { value: number };
    uLightningFlash: { value: number };
    uLightningSeed: { value: number };
    uTime: { value: number };
  };
  public cloudsInstanced: THREE.InstancedMesh;
  private cloudData: Array<{ x: number; y: number; z: number; scale: number }> = [];
  private cloudWispsInstanced: THREE.InstancedMesh;
  private cloudWispMat: THREE.MeshBasicMaterial;
  private cloudWispData: Array<{
    x: number;
    y: number;
    z: number;
    sx: number;
    sy: number;
    sz: number;
    vx: number;
    vz: number;
    phase: number;
  }> = [];
  public floatingIslands: THREE.Group;
  private distantIslands: THREE.Group[] = [];
  public finishPortal: THREE.Group | null = null;
  public finishPortalBox: THREE.Box3 = new THREE.Box3();

  // Dynamic Streaming, Adaptive Difficulty & Weather / Time-of-Day State
  private activeLevelConfig: LevelConfig | null = null;
  private adaptiveDensityFactor: number = 1.0;
  private difficultyMode: DifficultyMode = 'medium';
  private nextSpawnZ: number = 75;
  private portalSpawned: boolean = false;
  private turboGauntletSpawned: boolean = false;
  private ambushSpawned: boolean = false;
  private nextEndlessTurboZ: number = 210;
  private nextEndlessAmbushZ: number = 320;
  private spawnCounter: number = 0;
  public pendingWorldAlert: {
    title: string;
    tone: 'cyan' | 'amber' | 'rose';
    id: number;
  } | null = null;
  private manualAtmosphereOffset: number = 0;
  private currentAtmosphereIndex: number = 0;
  private currentAtmosphereLabel: string = '';
  private currentWeatherType: WeatherKind = 'clear';
  private weatherPoints: THREE.Points;
  private weatherPositions: Float32Array;
  private weatherMaterial: THREE.PointsMaterial;
  private weatherSpriteTexture: THREE.CanvasTexture | null = null;
  private weatherTargetColor: THREE.Color = new THREE.Color(0xbae6fd);

  // Random Gameplay Weather Cycle ('Clear Sky' | 'Aurora Borealis' | 'Neon Nebula' | 'Meteor Shower' | 'Thunderstorm' | 'Golden Hour' | 'Solar Storm')
  private dynamicWeather: GameplayWeatherKind = 'Clear Sky';
  private dynamicWeatherTimer: number = 14;
  private lightningCooldown: number = 5.5;
  private lightningFlashIntensity: number = 0;
  private weatherWindGustPhase: number = 0;

  // 3D Volumetric Sky Weather Ensembles (Floating Storm Clouds, Shimmering Aurora Curtains, Starry Nebula Clusters)
  private stormCloudGroup!: THREE.Group;
  private stormClouds: Array<{
    group: THREE.Group;
    shellMat: THREE.MeshStandardMaterial;
    coreMat: THREE.MeshBasicMaterial;
    baseX: number;
    baseY: number;
    z: number;
    driftSpeed: number;
    phase: number;
  }> = [];
  private auroraCurtainGroup!: THREE.Group;
  private auroraCurtains: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    baseX: number;
    baseY: number;
    z: number;
    phase: number;
  }> = [];
  private auroraTexture: THREE.CanvasTexture | null = null;
  private nebulaClusterGroup!: THREE.Group;
  private nebulaClusters: Array<{
    group: THREE.Group;
    hazeMat: THREE.MeshBasicMaterial;
    starMat: THREE.MeshBasicMaterial;
    baseX: number;
    baseY: number;
    z: number;
    phase: number;
  }> = [];
  private nebulaTexture: THREE.CanvasTexture | null = null;

  // Interactive Tutorial 3D Hologram Guides
  private tutorialGuides: THREE.Group[] = [];
  private portalVortexShaderMat!: THREE.ShaderMaterial;

  // Optional Post-Processing Ultra-HD Bloom + Clarity Composer & Adaptive Performance
  private composer: EffectComposer | null = null;
  private composerTarget: THREE.WebGLRenderTarget | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private sharpenPass: ShaderPass | null = null;
  private qualitySetting: GraphicQuality = 'high';
  private particleLodSetting: ParticleLodLevel = 'auto';
  private adaptivePerfTier: 0 | 1 | 2 = 0;
  private particleComplexityScale: number = 1.0;
  private activeWeatherCount: number = WEATHER_PARTICLE_COUNT;
  private maxAnisotropyValue: number = 1;
  private currentBloomStrength: number = 0.1;
  private contextLost: boolean = false;
  private stoneDeckTexture: THREE.CanvasTexture | null = null;
  private stoneBumpTexture: THREE.CanvasTexture | null = null;
  private stoneRoughTexture: THREE.CanvasTexture | null = null;
  private templeDeckTexture: THREE.CanvasTexture | null = null;
  private templeBumpTexture: THREE.CanvasTexture | null = null;
  private templeRoughTexture: THREE.CanvasTexture | null = null;
  private redGlassTexture: THREE.CanvasTexture | null = null;

  // Dynamic Level Items
  public platforms: PlatformSegment[] = [];
  public skyRails: SkyRailSegment[] = [];
  public wallRuns: WallRunSegment[] = [];
  public speedGates: SpeedGateRing[] = [];
  public grappleAnchors: {
    id: string;
    x: number;
    y: number;
    z: number;
    used: boolean;
    mesh: THREE.Group;
    ring: THREE.Mesh;
  }[] = [];
  private grappleRopeLine: THREE.Line | null = null;
  public gravityTunnels: {
    id: string;
    zStart: number;
    zEnd: number;
    ceilingY: number;
    mesh: THREE.Group;
    archMeshes: THREE.Mesh[];
  }[] = [];
  public supplyDrops: {
    id: string;
    x: number;
    y: number;
    z: number;
    collected: boolean;
    mesh: THREE.Group;
    crateMesh: THREE.Mesh;
    ringMesh: THREE.Mesh;
  }[] = [];
  public hoverBikeZones: {
    id: string;
    zStart: number;
    zEnd: number;
    mesh: THREE.Group;
    archMeshes: THREE.Mesh[];
  }[] = [];
  public lightningStrikes: {
    id: string;
    x: number;
    z: number;
    radius: number;
    phase: number;
    boltActive: boolean;
    hitPlayer: boolean;
    dodgedAwarded: boolean;
    mesh: THREE.Group;
    ringMesh: THREE.Mesh;
    boltMesh: THREE.Mesh;
  }[] = [];
  public windGustZones: {
    id: string;
    zStart: number;
    zEnd: number;
    dir: -1 | 1;
    strength: number;
    mesh: THREE.Group;
    ribbonMeshes: THREE.Mesh[];
  }[] = [];
  private skyPhaseLabel: 'Sunset' | 'Twilight' | 'Starlight' | 'Aurora Night' = 'Sunset';
  private worldThemeId: WorldThemeId = 'default';
  public portalGates: {
    id: string;
    x: number;
    z: number;
    entered: boolean;
    realmKind: 'golden_nebula' | 'crystal_aurora' | 'hyper_prism';
    mesh: THREE.Group;
    ringMesh: THREE.Mesh;
    vortexMesh: THREE.Mesh;
  }[] = [];
  public energyZiplines: {
    id: string;
    x: number;
    y: number;
    zStart: number;
    zEnd: number;
    colorHex: number;
    mesh: THREE.Group;
    chevronRings: THREE.Mesh[];
  }[] = [];
  public jetpackRings: {
    id: string;
    x: number;
    y: number;
    z: number;
    radius: number;
    claimed: boolean;
    mesh: THREE.Group;
    outerRing: THREE.Mesh;
    innerRing: THREE.Mesh;
  }[] = [];
  private activeMeteors: {
    mesh: THREE.Group;
    vel: THREE.Vector3;
    targetY: number;
    life: number;
  }[] = [];
  private activeNovaRings: {
    mesh: THREE.Mesh;
    life: number;
    maxLife: number;
    speed: number;
  }[] = [];
  public bonusRealmTimer: number = 0;
  public bonusRealmMaxTime: number = 7.5;
  public bonusRealmKind: 'golden_nebula' | 'crystal_aurora' | 'hyper_prism' | null = null;
  public bonusRealmLabel: string = '';
  public pursuitBoss: {
    active: boolean;
    title: string;
    lane: -1 | 0 | 1;
    phaseTimer: number;
    durationRemaining: number;
    maxDuration: number;
    strikeCooldown: number;
    telegraphTimer: number;
    projectiles: {
      mesh: THREE.Mesh;
      pos: THREE.Vector3;
      speed: number;
      active: boolean;
    }[];
    group: THREE.Group;
    coreMesh: THREE.Mesh;
    wingLeft: THREE.Mesh;
    wingRight: THREE.Mesh;
    auraRing: THREE.Mesh;
    telegraphBeam: THREE.Mesh;
    hitCount: number;
    maxHits: number;
  } | null = null;
  private nextPursuitTriggerZ: number = 220;
  private pursuitTriggeredAdventure: boolean = false;
  public glideZones: GlideThermalZone[] = [];
  public obstacles: InteractiveObstacle[] = [];
  public collectibles: CollectibleItem[] = [];
  public boss: SkyBoss | null = null;
  private ghostRunnerGroup: THREE.Group | null = null;
  private ghostBodyMat: THREE.MeshBasicMaterial | null = null;
  private ghostHaloRing: THREE.Mesh | null = null;
  private ghostColorHex: number = 0x38bdf8;
  public bladeWaves: BladeWaveProjectile[] = [];

  // Single-draw-call InstancedMesh particle pool, neon ribbon trails & 3D explosion shockwaves
  private particleInstanced!: THREE.InstancedMesh;
  private particlePool: BurstParticle[] = [];
  private activeParticles: BurstParticle[] = [];
  private neonStreakInstanced!: THREE.InstancedMesh;
  private neonStreakPool: BurstParticle[] = [];
  private activeNeonStreaks: BurstParticle[] = [];
  private sparkRingPool: SparkRing[] = [];
  private activeSparkRings: SparkRing[] = [];
  private dashShockwavePool: DashShockwave[] = [];
  private activeDashShockwaves: DashShockwave[] = [];
  private activeTrail: TrailCosmetic = TRAIL_COSMETICS[0];
  private trailHueCounter: number = 0;
  private levelRngState: number = 1337;

  // Shared Geometries & Materials (Prevent disposal of reused assets & avoid GPU OOM)
  private sharedGeometries: Set<THREE.BufferGeometry> = new Set();
  private sharedMaterials: Set<THREE.Material> = new Set();
  private coinGeo: THREE.CylinderGeometry;
  private crystalGeo: THREE.OctahedronGeometry;
  private crystalCoreGeo: THREE.SphereGeometry;
  private orbGeo: THREE.SphereGeometry;
  private particleGeo: THREE.OctahedronGeometry;
  private neonStreakGeo: THREE.BoxGeometry;
  private sparkRingGeo: THREE.RingGeometry;
  private shockwaveTorusGeo: THREE.TorusGeometry;
  private shockwaveGroundRingGeo: THREE.RingGeometry;
  private shockwaveHaloGeo: THREE.RingGeometry;
  private bladeWaveGeo: THREE.TorusGeometry;
  private bladeCenterGeo: THREE.CylinderGeometry;
  private bladeArmGeo: THREE.BoxGeometry;
  private riftPillarGeo: THREE.BoxGeometry;
  private riftPlaneGeo: THREE.PlaneGeometry;
  private laserBeamGeo: THREE.CylinderGeometry;
  private rollerGeo: THREE.CylinderGeometry;
  private speedPadGeo: THREE.PlaneGeometry;
  private jumpPadGeo: THREE.CylinderGeometry;
  private droneBodyGeo: THREE.OctahedronGeometry;
  private droneRingGeo: THREE.TorusGeometry;
  private droneWingGeo: THREE.BoxGeometry;
  private pulsePillarGeo: THREE.BoxGeometry;
  private pulseBeamGeo: THREE.CylinderGeometry;
  private pistonHeadGeo: THREE.BoxGeometry;
  private pistonPadGeo: THREE.RingGeometry;
  private shockRingGeo: THREE.TorusGeometry;
  private mineCoreGeo: THREE.IcosahedronGeometry;
  private mineSpikeGeo: THREE.OctahedronGeometry;
  private surgeRingGeo: THREE.TorusGeometry;

  // Material caches
  private stoneMaterial: THREE.MeshStandardMaterial;
  private curbMaterial: THREE.MeshStandardMaterial;
  private laneMarkerMaterial: THREE.MeshBasicMaterial;
  private templeMaterial: THREE.MeshStandardMaterial;
  private coinMaterial: THREE.MeshStandardMaterial;
  private crystalMaterial: THREE.MeshPhysicalMaterial;
  private energyOrbMaterial: THREE.MeshStandardMaterial;
  private magnetPowerMaterial: THREE.MeshStandardMaterial;
  private shieldPowerMaterial: THREE.MeshStandardMaterial;
  private multiplierPowerMaterial: THREE.MeshStandardMaterial;
  private crystalCoreMat: THREE.MeshBasicMaterial;
  private hazardMaterial: THREE.MeshStandardMaterial;
  private redGlassPlatformMaterial: THREE.MeshStandardMaterial;
  private redGlassCurbMaterial: THREE.MeshStandardMaterial;
  private redGlassGridMaterial: THREE.MeshBasicMaterial;
  private droneMaterial: THREE.MeshStandardMaterial;
  private pulseBeamMaterial: THREE.MeshBasicMaterial;
  private pistonMaterial: THREE.MeshStandardMaterial;
  private shockRingMaterial: THREE.MeshBasicMaterial;
  private mineMaterial: THREE.MeshStandardMaterial;
  private surgeRingMaterial: THREE.MeshBasicMaterial;
  private riftGateMaterial: THREE.MeshBasicMaterial;
  private laserBeamMaterial: THREE.MeshBasicMaterial;
  private speedPadMaterial: THREE.MeshBasicMaterial;
  private jumpPadMaterial: THREE.MeshStandardMaterial;
  private powerRingGeo: THREE.TorusGeometry;
  private unitBoxGeo: THREE.BoxGeometry;
  private unitPlaneGeo: THREE.PlaneGeometry;
  private unitConeGeo: THREE.ConeGeometry;

  constructor(canvas: HTMLCanvasElement, quality: GraphicQuality = 'high') {
    // 1. Renderer initialization with defensive fallback for strict mobile/WebView GPU drivers
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: !isSoftwareGl && quality !== 'low',
        powerPreference: 'high-performance',
      });
    } catch {
      this.renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        failIfMajorPerformanceCaveat: false,
      });
    }
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.setPixelRatio(
      this.computeHighPrecisionPixelRatio(
        quality,
        0,
        canvas.clientWidth || window.innerWidth,
        canvas.clientHeight || window.innerHeight
      )
    );
    this.renderer.shadowMap.enabled = !isSoftwareGl && quality !== 'low';
    this.renderer.shadowMap.type = IS_MOBILE_DEVICE ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;

    // 2. Camera
    this.camera = new THREE.PerspectiveCamera(
      65,
      Math.max(1, canvas.clientWidth) / Math.max(1, canvas.clientHeight),
      0.1,
      800
    );
    this.camera.position.set(0, 3.8, -6.8);

    // 3. Scene — Zero fog/haze for crystal-clear Ultra-HD visibility across the entire sky corridor
    this.scene = new THREE.Scene();
    this.scene.fog = null;

    // 4. Studio Environment Reflection Map via PMREMGenerator (guarded for strict WebGL drivers)
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    } catch {
      // Fallback lighting handles illumination cleanly without PMREM
    }

    // 5. Crisp 3-Point Ultra-HD Lighting Rig
    this.dirLight = new THREE.DirectionalLight(0xfffaed, 2.65);
    this.dirLight.position.set(25, 60, -20);
    this.dirLight.castShadow = !isSoftwareGl && quality !== 'low';
    this.dirLight.shadow.mapSize.width = quality === 'high' ? 2048 : 1024;
    this.dirLight.shadow.mapSize.height = quality === 'high' ? 2048 : 1024;
    this.dirLight.shadow.camera.near = 10;
    this.dirLight.shadow.camera.far = 160;
    const shadowD = 35;
    this.dirLight.shadow.camera.left = -shadowD;
    this.dirLight.shadow.camera.right = shadowD;
    this.dirLight.shadow.camera.top = shadowD;
    this.dirLight.shadow.camera.bottom = -shadowD;
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.02;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    this.hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x0369a1, 0.96);
    this.scene.add(this.hemiLight);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.36);
    this.scene.add(ambientLight);

    // 6. Shared Geometries & High-Definition Crisp Textures/Materials
    this.coinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.1, 16);
    this.coinGeo.rotateX(Math.PI / 2);

    this.crystalGeo = new THREE.OctahedronGeometry(0.6);
    this.crystalCoreGeo = new THREE.SphereGeometry(0.22, 8, 8);
    this.orbGeo = new THREE.SphereGeometry(0.38, 12, 12);
    this.particleGeo = new THREE.OctahedronGeometry(0.15);
    this.neonStreakGeo = new THREE.BoxGeometry(0.085, 0.085, 1.15);
    this.sparkRingGeo = new THREE.RingGeometry(0.35, 0.55, 24);
    this.shockwaveTorusGeo = new THREE.TorusGeometry(1.0, 0.14, 10, 32);
    this.shockwaveGroundRingGeo = new THREE.RingGeometry(0.65, 1.05, 32);
    this.shockwaveHaloGeo = new THREE.RingGeometry(0.32, 0.92, 28);
    this.bladeWaveGeo = new THREE.TorusGeometry(0.75, 0.14, 8, 20, Math.PI);
    this.bladeWaveGeo.rotateX(Math.PI / 2);

    this.bladeCenterGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.2, 12);
    this.bladeArmGeo = new THREE.BoxGeometry(2.2, 0.08, 0.28);
    this.riftPillarGeo = new THREE.BoxGeometry(0.5, 3.2, 0.5);
    this.riftPlaneGeo = new THREE.PlaneGeometry(5.6, 3.0);
    this.laserBeamGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.5, 8);
    this.laserBeamGeo.rotateZ(Math.PI / 2);
    this.rollerGeo = new THREE.CylinderGeometry(0.4, 0.4, 4.8, 12);
    this.rollerGeo.rotateZ(Math.PI / 2);
    this.speedPadGeo = new THREE.PlaneGeometry(2.4, 2.5);
    this.speedPadGeo.rotateX(-Math.PI / 2);
    this.jumpPadGeo = new THREE.CylinderGeometry(1.0, 1.2, 0.2, 16);
    this.droneBodyGeo = new THREE.OctahedronGeometry(0.62, 0);
    this.droneRingGeo = new THREE.TorusGeometry(0.88, 0.1, 8, 20);
    this.droneWingGeo = new THREE.BoxGeometry(1.75, 0.12, 0.34);
    this.pulsePillarGeo = new THREE.BoxGeometry(0.32, 2.5, 0.32);
    this.pulseBeamGeo = new THREE.CylinderGeometry(0.11, 0.11, 2.5, 10);
    this.pulseBeamGeo.rotateZ(Math.PI / 2);
    this.pistonHeadGeo = new THREE.BoxGeometry(2.15, 1.85, 1.85);
    this.pistonPadGeo = new THREE.RingGeometry(0.65, 1.05, 24);
    this.pistonPadGeo.rotateX(-Math.PI / 2);
    this.shockRingGeo = new THREE.TorusGeometry(1.22, 0.15, 10, 26);
    this.mineCoreGeo = new THREE.IcosahedronGeometry(0.56, 0);
    this.mineSpikeGeo = new THREE.OctahedronGeometry(0.92, 0);
    this.surgeRingGeo = new THREE.TorusGeometry(1.36, 0.17, 10, 28);
    this.unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    this.unitPlaneGeo = new THREE.PlaneGeometry(1, 1);
    this.unitPlaneGeo.rotateX(-Math.PI / 2);
    this.unitConeGeo = new THREE.ConeGeometry(0.55, 3, 6);
    this.unitConeGeo.rotateX(Math.PI);

    const rawAniso =
      typeof this.renderer.capabilities?.getMaxAnisotropy === 'function'
        ? this.renderer.capabilities.getMaxAnisotropy()
        : 1;
    const maxAniso = Math.max(1, Math.min(16, rawAniso || 1));
    this.maxAnisotropyValue = maxAniso;

    const stoneMaps = this.createDeckSurfaceTextures('#1e293b', '#334155', '#38bdf8', maxAniso, quality);
    this.stoneDeckTexture = stoneMaps.map;
    this.stoneBumpTexture = stoneMaps.bumpMap;
    this.stoneRoughTexture = stoneMaps.roughnessMap;

    const templeMaps = this.createDeckSurfaceTextures('#78350f', '#92400e', '#fbbf24', maxAniso, quality);
    this.templeDeckTexture = templeMaps.map;
    this.templeBumpTexture = templeMaps.bumpMap;
    this.templeRoughTexture = templeMaps.roughnessMap;

    this.stoneMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.stoneDeckTexture,
      bumpMap: this.stoneBumpTexture,
      bumpScale: 0.032,
      roughnessMap: this.stoneRoughTexture,
      roughness: 0.72,
      metalness: 0.28,
    });

    this.curbMaterial = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.22,
      metalness: 0.72,
      emissive: 0x0284c7,
      emissiveIntensity: 0.85,
    });

    this.laneMarkerMaterial = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.96,
    });

    this.templeMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.templeDeckTexture,
      bumpMap: this.templeBumpTexture,
      bumpScale: 0.035,
      roughnessMap: this.templeRoughTexture,
      roughness: 0.66,
      metalness: 0.28,
    });

    this.coinMaterial = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      metalness: 0.9,
      roughness: 0.12,
      emissive: 0xd97706,
      emissiveIntensity: 0.6,
    });

    // Avoid transmission render-pass black-screen issues on mobile WebGL drivers
    this.crystalMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.9,
      roughness: 0.12,
      metalness: 0.3,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.92,
    });

    this.crystalCoreMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });

    this.powerRingGeo = new THREE.TorusGeometry(0.55, 0.07, 8, 24);

    this.energyOrbMaterial = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.8,
    });

    this.magnetPowerMaterial = new THREE.MeshStandardMaterial({
      color: 0xd946ef,
      emissive: 0xa21caf,
      emissiveIntensity: 0.9,
      metalness: 0.5,
      roughness: 0.2,
    });

    this.shieldPowerMaterial = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x059669,
      emissiveIntensity: 0.9,
      metalness: 0.5,
      roughness: 0.2,
    });

    this.multiplierPowerMaterial = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.9,
      metalness: 0.6,
      roughness: 0.15,
    });

    this.hazardMaterial = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      metalness: 0.85,
      roughness: 0.2,
      emissive: 0xb91c1c,
      emissiveIntensity: 0.78,
    });

    this.redGlassTexture = this.createRedGlassTexture(maxAniso, quality);

    this.redGlassPlatformMaterial = new THREE.MeshStandardMaterial({
      color: 0xff1744,
      map: this.redGlassTexture,
      emissive: 0xb71c1c,
      emissiveIntensity: 0.78,
      metalness: 0.28,
      roughness: 0.05,
      transparent: true,
      opacity: 0.82,
      depthWrite: true,
    });

    this.redGlassCurbMaterial = new THREE.MeshStandardMaterial({
      color: 0xff0055,
      emissive: 0xff1744,
      emissiveIntensity: 1.25,
      metalness: 0.82,
      roughness: 0.1,
    });

    this.redGlassGridMaterial = new THREE.MeshBasicMaterial({
      color: 0xff8a80,
      wireframe: true,
      transparent: true,
      opacity: 0.52,
    });

    this.droneMaterial = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      metalness: 0.82,
      roughness: 0.18,
      emissive: 0xdc2626,
      emissiveIntensity: 0.92,
    });

    this.pulseBeamMaterial = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.92,
    });

    this.pistonMaterial = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.88,
      roughness: 0.2,
      emissive: 0xe11d48,
      emissiveIntensity: 0.72,
    });

    this.shockRingMaterial = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.9,
    });

    this.mineMaterial = new THREE.MeshStandardMaterial({
      color: 0x7c3aed,
      metalness: 0.75,
      roughness: 0.18,
      emissive: 0xd946ef,
      emissiveIntensity: 0.95,
    });

    this.surgeRingMaterial = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.94,
    });

    this.portalVortexShaderMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uDashActive: { value: 0 },
        uColor: { value: new THREE.Color(0x38bdf8) },
      },
      vertexShader: `
        varying vec2 vUv;
        uniform float uTime;
        uniform float uDashActive;
        void main() {
          vUv = uv;
          vec3 pos = position;
          float r = length(uv - 0.5);
          float angle = r * (4.0 + uDashActive * 8.0) - uTime * 3.5;
          float s = sin(angle);
          float c = cos(angle);
          mat2 rot = mat2(c, -s, s, c);
          vec2 centered = (uv - 0.5) * rot;
          pos.xy += centered * sin(uTime * 4.0 + r * 12.0) * uDashActive * 0.25;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uTime;
        uniform float uDashActive;
        uniform vec3 uColor;
        void main() {
          vec2 uv = vUv - 0.5;
          float r = length(uv);
          float angle = atan(uv.y, uv.x);
          float swirl = angle + uTime * 3.0 - r * (7.0 + uDashActive * 9.0);
          float pattern = sin(swirl * 6.0) * 0.5 + 0.5;
          
          float ca = uDashActive * 0.12;
          float red = sin(swirl * 6.0 + ca) * 0.5 + 0.5;
          float green = pattern;
          float blue = cos(swirl * 6.0 - ca) * 0.5 + 0.5;
          
          vec3 col = mix(uColor, vec3(red, green, blue), 0.7 + uDashActive * 0.3);
          float alpha = smoothstep(0.48, 0.05, r) * (0.88 + pattern * 0.12);
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.riftGateMaterial = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
    });
    this.laserBeamMaterial = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    this.speedPadMaterial = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.8,
    });
    this.jumpPadMaterial = new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: 0x7e22ce,
      emissiveIntensity: 0.6,
    });

    // Register shared reusable geometries & materials so dynamic cleanup never frees them prematurely
    [
      this.coinGeo,
      this.crystalGeo,
      this.crystalCoreGeo,
      this.orbGeo,
      this.particleGeo,
      this.neonStreakGeo,
      this.sparkRingGeo,
      this.shockwaveTorusGeo,
      this.shockwaveGroundRingGeo,
      this.shockwaveHaloGeo,
      this.powerRingGeo,
      this.bladeWaveGeo,
      this.bladeCenterGeo,
      this.bladeArmGeo,
      this.riftPillarGeo,
      this.riftPlaneGeo,
      this.laserBeamGeo,
      this.rollerGeo,
      this.speedPadGeo,
      this.jumpPadGeo,
      this.droneBodyGeo,
      this.droneRingGeo,
      this.droneWingGeo,
      this.pulsePillarGeo,
      this.pulseBeamGeo,
      this.pistonHeadGeo,
      this.pistonPadGeo,
      this.shockRingGeo,
      this.mineCoreGeo,
      this.mineSpikeGeo,
      this.surgeRingGeo,
      this.unitBoxGeo,
      this.unitPlaneGeo,
      this.unitConeGeo,
    ].forEach((g) => this.sharedGeometries.add(g));

    [
      this.stoneMaterial,
      this.curbMaterial,
      this.laneMarkerMaterial,
      this.templeMaterial,
      this.coinMaterial,
      this.crystalMaterial,
      this.crystalCoreMat,
      this.energyOrbMaterial,
      this.magnetPowerMaterial,
      this.shieldPowerMaterial,
      this.multiplierPowerMaterial,
      this.hazardMaterial,
      this.redGlassPlatformMaterial,
      this.redGlassCurbMaterial,
      this.redGlassGridMaterial,
      this.droneMaterial,
      this.pulseBeamMaterial,
      this.pistonMaterial,
      this.shockRingMaterial,
      this.mineMaterial,
      this.surgeRingMaterial,
      this.riftGateMaterial,
      this.laserBeamMaterial,
      this.speedPadMaterial,
      this.jumpPadMaterial,
    ].forEach((m) => this.sharedMaterials.add(m));

    // 7. Single-Draw-Call Instanced Particle Spark, Energy Crackle & Trail Pool (192 instances)
    const particleMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.particleInstanced = new THREE.InstancedMesh(
      this.particleGeo,
      particleMat,
      PARTICLE_POOL_SIZE
    );
    this.particleInstanced.frustumCulled = false;
    this.particleInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particleInstanced.setMatrixAt(i, _zeroMatrix);
      this.particleInstanced.setColorAt(i, _pColor.setHex(0xfacc15));
      this.particlePool.push({
        index: i,
        pos: new THREE.Vector3(),
        rot: new THREE.Euler(),
        vel: new THREE.Vector3(),
        spin: new THREE.Vector3(),
        scaleVec: new THREE.Vector3(1, 1, 1),
        life: 0,
        maxLife: 0.48,
        gravity: 11,
      });
    }
    this.particleInstanced.instanceMatrix.needsUpdate = true;
    if (this.particleInstanced.instanceColor) {
      this.particleInstanced.instanceColor.needsUpdate = true;
    }
    this.scene.add(this.particleInstanced);

    // 7b. Single-Draw-Call Instanced Neon Ribbon Streak Pool (144 instances for hyper-speed motion trails)
    const neonStreakMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.neonStreakInstanced = new THREE.InstancedMesh(
      this.neonStreakGeo,
      neonStreakMat,
      NEON_STREAK_POOL_SIZE
    );
    this.neonStreakInstanced.frustumCulled = false;
    this.neonStreakInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < NEON_STREAK_POOL_SIZE; i++) {
      this.neonStreakInstanced.setMatrixAt(i, _zeroMatrix);
      this.neonStreakInstanced.setColorAt(i, _pColor.setHex(0x22d3ee));
      this.neonStreakPool.push({
        index: i,
        pos: new THREE.Vector3(),
        rot: new THREE.Euler(),
        vel: new THREE.Vector3(),
        spin: new THREE.Vector3(),
        scaleVec: new THREE.Vector3(1, 1, 1),
        life: 0,
        maxLife: 0.34,
        gravity: 0,
      });
    }
    this.neonStreakInstanced.instanceMatrix.needsUpdate = true;
    if (this.neonStreakInstanced.instanceColor) {
      this.neonStreakInstanced.instanceColor.needsUpdate = true;
    }
    this.scene.add(this.neonStreakInstanced);

    for (let i = 0; i < 16; i++) {
      const rMat = new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.sparkRingGeo, rMat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.sparkRingPool.push({
        mesh,
        life: 0,
        maxLife: 0.35,
        maxScale: 2.6,
      });
    }

    // 7c. Multi-layered 3D Rift Dash Explosion Shockwave Pool
    for (let i = 0; i < 6; i++) {
      const group = new THREE.Group();
      group.visible = false;

      const torusMat = new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const torusMesh = new THREE.Mesh(this.shockwaveTorusGeo, torusMat);
      group.add(torusMesh);

      const groundRingMat = new THREE.MeshBasicMaterial({
        color: 0xe879f9,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const groundRingMesh = new THREE.Mesh(this.shockwaveGroundRingGeo, groundRingMat);
      groundRingMesh.rotation.x = -Math.PI / 2;
      groundRingMesh.position.y = -0.58;
      group.add(groundRingMesh);

      const coreHaloMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const coreHaloMesh = new THREE.Mesh(this.shockwaveHaloGeo, coreHaloMat);
      group.add(coreHaloMesh);

      this.scene.add(group);
      this.dashShockwavePool.push({
        group,
        torusMesh,
        groundRingMesh,
        coreHaloMesh,
        life: 0,
        maxLife: 0.48,
        maxScale: 5.5,
      });
    }

    for (let i = 0; i < 10; i++) {
      const wMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const wMesh = new THREE.Mesh(this.bladeWaveGeo, wMat);
      wMesh.visible = false;
      this.scene.add(wMesh);
      this.bladeWaves.push({
        mesh: wMesh,
        pos: new THREE.Vector3(),
        active: false,
        speed: 58,
        damageMultiplier: 1,
        life: 0,
        targetLane: 0,
      });
    }

    // 8. Distant Lower Clouds Instancing (strictly outside track corridor & well below runway)
    const cloudGeo = new THREE.DodecahedronGeometry(9, 1);
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.04,
      transparent: true,
      opacity: 0.72,
    });
    const cloudCount = 45;
    this.cloudsInstanced = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudCount);
    this.cloudsInstanced.frustumCulled = false;
    for (let i = 0; i < cloudCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const data = {
        x: side * (36 + Math.random() * 135),
        y: -34 - Math.random() * 44,
        z: i * 18 + 20,
        scale: 1.2 + Math.random() * 2.1,
      };
      this.cloudData.push(data);
      _dummy.position.set(data.x, data.y, data.z);
      _dummy.scale.set(data.scale * 1.8, data.scale * 0.72, data.scale * 1.8);
      _dummy.updateMatrix();
      this.cloudsInstanced.setMatrixAt(i, _dummy.matrix);
    }
    this.cloudsInstanced.instanceMatrix.needsUpdate = true;
    this.scene.add(this.cloudsInstanced);

    // 8b. Peripheral High-Canopy & Lateral Sky Wisps (never cross active track lanes or camera)
    const wispGeo = new THREE.SphereGeometry(1, 10, 6);
    this.cloudWispMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    });
    const wispCount = 24;
    this.cloudWispsInstanced = new THREE.InstancedMesh(wispGeo, this.cloudWispMat, wispCount);
    this.cloudWispsInstanced.frustumCulled = false;
    this.cloudWispsInstanced.visible = false;
    this.scene.add(this.cloudWispsInstanced);

    // 9. Distant Floating Sky Islands (recycled infinitely)
    this.floatingIslands = new THREE.Group();
    this.buildDistantIslands();
    this.scene.add(this.floatingIslands);

    // 10. Pooled Dynamic Weather Particle System (Zero-GC per frame, crisp circular sprite)
    this.weatherPositions = new Float32Array(WEATHER_PARTICLE_COUNT * 3);
    for (let i = 0; i < WEATHER_PARTICLE_COUNT; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      this.weatherPositions[i * 3] = side * (3.8 + Math.random() * 16);
      this.weatherPositions[i * 3 + 1] = 0.5 + Math.random() * 17;
      this.weatherPositions[i * 3 + 2] = 4 + Math.random() * 44;
    }
    const weatherGeo = new THREE.BufferGeometry();
    weatherGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(this.weatherPositions, 3)
    );
    this.weatherSpriteTexture = this.createWeatherSpriteTexture();
    this.weatherMaterial = new THREE.PointsMaterial({
      color: 0xbae6fd,
      map: this.weatherSpriteTexture,
      size: 0.24,
      transparent: true,
      opacity: 0.65,
      alphaTest: 0.03,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.weatherPoints = new THREE.Points(weatherGeo, this.weatherMaterial);
    this.weatherPoints.frustumCulled = false;
    this.weatherPoints.visible = false;
    this.scene.add(this.weatherPoints);

    // 11. GLSL Shader-Based Skybox Dome (Dawn / Day / Dusk / Night / Aurora Borealis / Neon Nebula / Meteor Shower / Solar Storm / Lightning)
    this.skyUniforms = {
      uTopColor: { value: new THREE.Color(0x1d4ed8) },
      uHorizonColor: { value: new THREE.Color(0x7dd3fc) },
      uBottomColor: { value: new THREE.Color(0x0f172a) },
      uSunColor: { value: new THREE.Color(0xfffbeb) },
      uSunDirection: { value: new THREE.Vector3(0.3, 0.55, 0.78).normalize() },
      uSunIntensity: { value: 1.0 },
      uStarOpacity: { value: 0.0 },
      uMeteorIntensity: { value: 0.0 },
      uSolarStormIntensity: { value: 0.0 },
      uNebulaIntensity: { value: 0.0 },
      uAuroraIntensity: { value: 0.32 },
      uLightningFlash: { value: 0.0 },
      uLightningSeed: { value: 0.42 },
      uTime: { value: 0.0 },
    };
    const skyGeo = new THREE.SphereGeometry(520, 32, 20);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      vertexShader: SKY_VERTEX_SHADER,
      fragmentShader: SKY_FRAGMENT_SHADER,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.skyDome.frustumCulled = false;
    this.skyDome.renderOrder = -10;
    this.scene.add(this.skyDome);

    // 11b. 3D Floating Sky Storm Clouds, Aurora Curtains, & Starry Nebula Ensembles
    this.build3DWeatherVolumetrics();

    // 12. Optional Post-Processing Bloom + Clarity Composer & Low-End Auto Scaling
    this.qualitySetting = quality;
    this.applyEffectiveRenderTuning();

    // Pre-compile scene shaders once at startup to eliminate first-run/dash shader hitching
    if (!isSoftwareGl) {
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {
        // Ignore on drivers that defer compilation
      }
    }
  }

  private createWeatherSpriteTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.45, 'rgba(255,255,255,0.75)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 32, 32);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  private createAuroraCurtainTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const gradV = ctx.createLinearGradient(0, 128, 0, 0);
      gradV.addColorStop(0.0, 'rgba(16, 185, 129, 0)');
      gradV.addColorStop(0.18, 'rgba(16, 185, 129, 0.85)');
      gradV.addColorStop(0.5, 'rgba(34, 211, 238, 0.72)');
      gradV.addColorStop(0.82, 'rgba(168, 85, 247, 0.48)');
      gradV.addColorStop(1.0, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = gradV;
      ctx.fillRect(0, 0, 256, 128);

      // Vertical luminous curtain striations + edge fade
      for (let x = 0; x < 256; x += 4) {
        const edgeFade = Math.sin((x / 256) * Math.PI);
        const streak = 0.35 + 0.65 * Math.abs(Math.sin(x * 0.14));
        ctx.fillStyle = `rgba(255, 255, 255, ${(edgeFade * streak * 0.28).toFixed(3)})`;
        ctx.fillRect(x, 12, 2, 100);
      }

      const edgeMask = ctx.createLinearGradient(0, 0, 256, 0);
      edgeMask.addColorStop(0, 'rgba(0,0,0,1)');
      edgeMask.addColorStop(0.14, 'rgba(0,0,0,0)');
      edgeMask.addColorStop(0.86, 'rgba(0,0,0,0)');
      edgeMask.addColorStop(1, 'rgba(0,0,0,1)');
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = edgeMask;
      ctx.fillRect(0, 0, 256, 128);
      ctx.globalCompositeOperation = 'source-over';
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  private createNebulaGlowTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      grad.addColorStop(0.28, 'rgba(232, 121, 249, 0.65)');
      grad.addColorStop(0.62, 'rgba(56, 189, 248, 0.28)');
      grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  private build3DWeatherVolumetrics() {
    // 1. Floating Storm Cloud Clusters (outer sky flanks, glowing lightning cores)
    this.stormCloudGroup = new THREE.Group();
    this.stormCloudGroup.visible = false;
    const stormLobeGeo = new THREE.IcosahedronGeometry(3.8, 1);
    const stormCoreGeo = new THREE.SphereGeometry(2.1, 10, 8);
    this.sharedGeometries.add(stormLobeGeo);
    this.sharedGeometries.add(stormCoreGeo);

    const stormCount = 10;
    for (let i = 0; i < stormCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const baseX = side * (16 + (i % 3) * 5.5);
      const baseY = 9.5 + (i % 4) * 2.4;
      const z = 18 + i * 24;

      const shellMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        emissive: 0x0f172a,
        emissiveIntensity: 0.35,
        roughness: 0.92,
        metalness: 0.1,
        transparent: true,
        opacity: 0.0,
      });
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.sharedMaterials.add(shellMat);
      this.sharedMaterials.add(coreMat);

      const group = new THREE.Group();
      const m1 = new THREE.Mesh(stormLobeGeo, shellMat);
      m1.scale.set(1.5, 0.72, 1.35);
      const m2 = new THREE.Mesh(stormLobeGeo, shellMat);
      m2.position.set(3.2, 0.45, 0.9);
      m2.scale.set(1.15, 0.62, 1.0);
      const m3 = new THREE.Mesh(stormLobeGeo, shellMat);
      m3.position.set(-2.9, 0.25, -0.8);
      m3.scale.set(1.05, 0.58, 1.1);
      const lightningCore = new THREE.Mesh(stormCoreGeo, coreMat);
      lightningCore.position.set(0, -0.65, 0);
      lightningCore.scale.set(1.85, 0.48, 1.3);

      group.add(m1, m2, m3, lightningCore);
      group.position.set(baseX, baseY, z);
      this.stormCloudGroup.add(group);
      this.stormClouds.push({
        group,
        shellMat,
        coreMat,
        baseX,
        baseY,
        z,
        driftSpeed: 0.65 + (i % 3) * 0.28,
        phase: i * 1.15,
      });
    }
    this.scene.add(this.stormCloudGroup);

    // 2. 3D Undulating Aurora Curtain Ribbons arcing high over left & right sky flanks
    this.auroraCurtainGroup = new THREE.Group();
    this.auroraTexture = this.createAuroraCurtainTexture();
    const auroraGeo = new THREE.PlaneGeometry(36, 15, 16, 4);
    // Curve ribbon gently inward to wrap high sky horizon cleanly
    const posAttr = auroraGeo.attributes.position as THREE.BufferAttribute;
    for (let idx = 0; idx < posAttr.count; idx++) {
      const px = posAttr.getX(idx);
      const py = posAttr.getY(idx);
      const curveZ = Math.sin((px / 36) * Math.PI) * 5.2 + Math.cos(py * 0.35) * 1.1;
      posAttr.setZ(idx, curveZ);
    }
    auroraGeo.computeVertexNormals();
    this.sharedGeometries.add(auroraGeo);

    const auroraCount = 8;
    for (let i = 0; i < auroraCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const baseX = side * (23 + (i % 2) * 7);
      const baseY = 17 + (i % 3) * 3.5;
      const z = 30 + i * 32;
      const mat = new THREE.MeshBasicMaterial({
        map: this.auroraTexture,
        color: i % 2 === 0 ? 0x34d399 : 0x38bdf8,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      });
      this.sharedMaterials.add(mat);
      const mesh = new THREE.Mesh(auroraGeo, mat);
      mesh.position.set(baseX, baseY, z);
      mesh.rotation.y = side * -1.18;
      mesh.rotation.x = 0.14;
      this.auroraCurtainGroup.add(mesh);
      this.auroraCurtains.push({
        mesh,
        mat,
        baseX,
        baseY,
        z,
        phase: i * 0.9,
      });
    }
    this.scene.add(this.auroraCurtainGroup);

    // 3. 3D Starry Nebula Mist & Diamond Star Clusters
    this.nebulaClusterGroup = new THREE.Group();
    this.nebulaClusterGroup.visible = false;
    this.nebulaTexture = this.createNebulaGlowTexture();
    const hazePlaneGeo = new THREE.PlaneGeometry(18, 13);
    const starOctaGeo = new THREE.OctahedronGeometry(0.45, 0);
    this.sharedGeometries.add(hazePlaneGeo);
    this.sharedGeometries.add(starOctaGeo);

    const nebCount = 10;
    for (let i = 0; i < nebCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const baseX = side * (17 + (i % 3) * 5.2);
      const baseY = 11 + (i % 4) * 3.1;
      const z = 24 + i * 26;

      const hazeMat = new THREE.MeshBasicMaterial({
        map: this.nebulaTexture,
        color: i % 3 === 0 ? 0xe879f9 : i % 3 === 1 ? 0x22d3ee : 0x818cf8,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      });
      const starMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.sharedMaterials.add(hazeMat);
      this.sharedMaterials.add(starMat);

      const group = new THREE.Group();
      const planeA = new THREE.Mesh(hazePlaneGeo, hazeMat);
      planeA.rotation.y = side * -0.45;
      const planeB = new THREE.Mesh(hazePlaneGeo, hazeMat);
      planeB.rotation.set(0.25, side * -0.95, 0.35);
      planeB.scale.setScalar(0.8);
      group.add(planeA, planeB);

      for (let s = 0; s < 4; s++) {
        const star = new THREE.Mesh(starOctaGeo, starMat);
        const angle = (s / 4) * Math.PI * 2 + i;
        star.position.set(
          Math.cos(angle) * (3.2 + s * 0.7),
          Math.sin(angle) * (2.2 + s * 0.5),
          (s - 1.5) * 1.4
        );
        group.add(star);
      }

      group.position.set(baseX, baseY, z);
      this.nebulaClusterGroup.add(group);
      this.nebulaClusters.push({
        group,
        hazeMat,
        starMat,
        baseX,
        baseY,
        z,
        phase: i * 1.3,
      });
    }
    this.scene.add(this.nebulaClusterGroup);
  }

  private createDeckSurfaceTextures(
    baseColor: string,
    tileAccent: string,
    seamColor: string,
    anisotropy: number,
    quality: GraphicQuality
  ): {
    map: THREE.CanvasTexture;
    bumpMap: THREE.CanvasTexture;
    roughnessMap: THREE.CanvasTexture;
  } {
    const size = !isSoftwareGl && quality === 'high' ? 1024 : 512;

    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bCtx = bumpCanvas.getContext('2d');

    const roughCanvas = document.createElement('canvas');
    roughCanvas.width = size;
    roughCanvas.height = size;
    const rCtx = roughCanvas.getContext('2d');

    if (ctx && bCtx && rCtx) {
      ctx.fillStyle = baseColor;
      ctx.fillRect(0, 0, size, size);

      bCtx.fillStyle = '#828282';
      bCtx.fillRect(0, 0, size, size);

      rCtx.fillStyle = '#a0a0a0';
      rCtx.fillRect(0, 0, size, size);

      const cols = 4;
      const rows = 4;
      const cellW = size / cols;
      const cellH = size / rows;
      const scale = size / 512;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * cellW;
          const y = r * cellH;
          const isAlt = (r + c) % 2 === 0;

          ctx.fillStyle = isAlt ? baseColor : tileAccent;
          ctx.fillRect(x + 3 * scale, y + 3 * scale, cellW - 6 * scale, cellH - 6 * scale);

          // Fine crisp diagonal architectural striation for surface sharpness at high speed
          ctx.strokeStyle = 'rgba(255,255,255,0.05)';
          ctx.lineWidth = Math.max(1, scale);
          for (let g = 14 * scale; g < cellW - 10 * scale; g += 18 * scale) {
            ctx.beginPath();
            ctx.moveTo(x + g, y + 6 * scale);
            ctx.lineTo(x + 6 * scale, y + g);
            ctx.stroke();
          }

          // Crisp bevel highlight
          ctx.strokeStyle = 'rgba(255,255,255,0.26)';
          ctx.lineWidth = 2 * scale;
          ctx.strokeRect(x + 5 * scale, y + 5 * scale, cellW - 10 * scale, cellH - 10 * scale);

          // Inner micro-frame
          ctx.strokeStyle = 'rgba(15,23,42,0.32)';
          ctx.lineWidth = 1.5 * scale;
          ctx.strokeRect(x + 12 * scale, y + 12 * scale, cellW - 24 * scale, cellH - 24 * scale);

          // Bump bevels & recessed tile channels
          bCtx.fillStyle = isAlt ? '#969696' : '#8c8c8c';
          bCtx.fillRect(x + 6 * scale, y + 6 * scale, cellW - 12 * scale, cellH - 12 * scale);
          bCtx.strokeStyle = '#363636';
          bCtx.lineWidth = 4 * scale;
          bCtx.strokeRect(x + 2 * scale, y + 2 * scale, cellW - 4 * scale, cellH - 4 * scale);

          // Roughness contrast (polished stone edges, textured center)
          rCtx.fillStyle = isAlt ? '#989898' : '#b2b2b2';
          rCtx.fillRect(x + 8 * scale, y + 8 * scale, cellW - 16 * scale, cellH - 16 * scale);
          rCtx.strokeStyle = '#484848';
          rCtx.lineWidth = 3 * scale;
          rCtx.strokeRect(x + 5 * scale, y + 5 * scale, cellW - 10 * scale, cellH - 10 * scale);
        }
      }

      // Crisp luminous etched seam lines & junction rivets for high-speed motion clarity
      ctx.strokeStyle = seamColor;
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 2.5 * scale;
      for (let i = 0; i <= cols; i++) {
        ctx.beginPath();
        ctx.moveTo(i * cellW, 0);
        ctx.lineTo(i * cellW, size);
        ctx.stroke();
      }
      for (let j = 0; j <= rows; j++) {
        ctx.beginPath();
        ctx.moveTo(0, j * cellH);
        ctx.lineTo(size, j * cellH);
        ctx.stroke();
      }

      ctx.fillStyle = seamColor;
      ctx.globalAlpha = 0.45;
      for (let i = 0; i <= cols; i++) {
        for (let j = 0; j <= rows; j++) {
          ctx.beginPath();
          ctx.arc(i * cellW, j * cellH, 3.5 * scale, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }

    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(2, 6);
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.magFilter = THREE.LinearFilter;
    map.anisotropy = anisotropy;
    map.needsUpdate = true;

    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(2, 6);
    bumpMap.minFilter = THREE.LinearMipmapLinearFilter;
    bumpMap.magFilter = THREE.LinearFilter;
    bumpMap.anisotropy = anisotropy;
    bumpMap.needsUpdate = true;

    const roughnessMap = new THREE.CanvasTexture(roughCanvas);
    roughnessMap.wrapS = THREE.RepeatWrapping;
    roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(2, 6);
    roughnessMap.minFilter = THREE.LinearMipmapLinearFilter;
    roughnessMap.magFilter = THREE.LinearFilter;
    roughnessMap.anisotropy = anisotropy;
    roughnessMap.needsUpdate = true;

    return { map, bumpMap, roughnessMap };
  }

  private createRedGlassTexture(anisotropy: number, quality: GraphicQuality): THREE.CanvasTexture {
    const size = quality === 'low' ? 256 : 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    // Rich glossy ruby-glass base gradient
    const bgGrad = ctx.createLinearGradient(0, 0, size, size);
    bgGrad.addColorStop(0, '#ff1744');
    bgGrad.addColorStop(0.5, '#d5002f');
    bgGrad.addColorStop(1, '#ff2d55');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, size, size);

    // Subtle 2x2 tiled tempered glass panes with beveled dark-crimson seams
    const cells = 2;
    const step = size / cells;
    for (let gx = 0; gx < cells; gx++) {
      for (let gy = 0; gy < cells; gy++) {
        const px = gx * step;
        const py = gy * step;

        // Inner glossy sheen
        const paneGrad = ctx.createLinearGradient(px, py, px + step, py + step);
        paneGrad.addColorStop(0, 'rgba(255, 220, 228, 0.34)');
        paneGrad.addColorStop(0.32, 'rgba(255, 80, 110, 0.08)');
        paneGrad.addColorStop(0.68, 'rgba(120, 0, 24, 0.18)');
        paneGrad.addColorStop(1, 'rgba(255, 190, 204, 0.24)');
        ctx.fillStyle = paneGrad;
        ctx.fillRect(px + 6, py + 6, step - 12, step - 12);

        // Diagonal specular glass reflection streak
        ctx.save();
        ctx.beginPath();
        ctx.rect(px + 6, py + 6, step - 12, step - 12);
        ctx.clip();
        ctx.fillStyle = 'rgba(255, 245, 248, 0.32)';
        ctx.beginPath();
        ctx.moveTo(px + step * 0.08, py + step * 0.72);
        ctx.lineTo(px + step * 0.36, py + step * 0.72);
        ctx.lineTo(px + step * 0.88, py + step * 0.06);
        ctx.lineTo(px + step * 0.62, py + step * 0.06);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.beginPath();
        ctx.moveTo(px + step * 0.44, py + step * 0.96);
        ctx.lineTo(px + step * 0.56, py + step * 0.96);
        ctx.lineTo(px + step * 0.98, py + step * 0.36);
        ctx.lineTo(px + step * 0.86, py + step * 0.36);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Dark beveled seam frame
        ctx.strokeStyle = 'rgba(74, 0, 18, 0.88)';
        ctx.lineWidth = Math.max(4, size * 0.018);
        ctx.strokeRect(px + 3, py + 3, step - 6, step - 6);

        // Bright ruby highlight inner rim
        ctx.strokeStyle = 'rgba(255, 138, 155, 0.65)';
        ctx.lineWidth = Math.max(2, size * 0.008);
        ctx.strokeRect(px + 10, py + 10, step - 20, step - 20);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 5);
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = anisotropy;
    tex.needsUpdate = true;
    return tex;
  }

  private disposeComposer() {
    if (this.composer) {
      try {
        this.composer.dispose();
      } catch {
        // Ignore disposal errors on lost context
      }
      this.composer = null;
    }
    if (this.composerTarget) {
      try {
        this.composerTarget.dispose();
      } catch {
        // Ignore
      }
      this.composerTarget = null;
    }
    this.bloomPass = null;
    this.sharpenPass = null;
  }

  private computeHighPrecisionPixelRatio(
    quality: GraphicQuality,
    tier: 0 | 1 | 2,
    width: number = typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: number = typeof window !== 'undefined' ? window.innerHeight : 720
  ): number {
    if (isSoftwareGl || typeof window === 'undefined') return 1;
    const rawDpr = Number.isFinite(window.devicePixelRatio) ? window.devicePixelRatio : 1;
    const cssPixels = Math.max(1, width) * Math.max(1, height);
    const mobileHighCap = cssPixels > 480_000 ? 2.0 : 2.25;
    const qualityMaxDpr = IS_MOBILE_DEVICE
      ? quality === 'high'
        ? mobileHighCap
        : quality === 'medium'
        ? 1.5
        : 1.0
      : quality === 'high'
      ? 2.5
      : quality === 'medium'
      ? 1.65
      : 1.0;
    const tierMaxDpr = tier === 2 ? 1.2 : tier === 1 ? 1.55 : qualityMaxDpr;
    const clamped = Math.max(1.0, Math.min(rawDpr, qualityMaxDpr, tierMaxDpr));
    return Math.round(clamped * 100) / 100;
  }

  private setupPostProcessing(width: number, height: number, quality: GraphicQuality) {
    if (isSoftwareGl || quality === 'low' || this.adaptivePerfTier >= 2) {
      this.disposeComposer();
      return;
    }

    if (this.composer) {
      if (this.sharpenPass) {
        this.sharpenPass.enabled = this.adaptivePerfTier === 0;
        this.sharpenPass.uniforms.uSharpness.value = quality === 'high' ? 0.82 : 0.54;
        this.sharpenPass.uniforms.uContrast.value = 1.06;
      }
      if (this.bloomPass) {
        this.bloomPass.enabled = true;
      }
      return;
    }

    try {
      const safeW = Math.max(1, width);
      const safeH = Math.max(1, height);
      const pixelRatio = this.renderer.getPixelRatio();

      // Android-safe HalfFloat RenderTarget: skip MSAA FBO samples on mobile WebView drivers to eliminate driver black-screens while keeping full-DPR clarity
      let composer: EffectComposer;
      try {
        const isWebGL2 = Boolean(this.renderer.capabilities?.isWebGL2);
        const hasFloatColorBuffer =
          this.renderer.extensions.has('EXT_color_buffer_float') ||
          this.renderer.extensions.has('EXT_color_buffer_half_float');
        const maxSamples = this.renderer.capabilities?.maxSamples ?? 0;
        const targetSamples =
          !IS_MOBILE_DEVICE && isWebGL2 && hasFloatColorBuffer && maxSamples > 0
            ? Math.min(maxSamples, quality === 'high' ? 4 : 2)
            : 0;

        if (isWebGL2 && hasFloatColorBuffer) {
          const rt = new THREE.WebGLRenderTarget(
            Math.max(1, Math.floor(safeW * pixelRatio)),
            Math.max(1, Math.floor(safeH * pixelRatio)),
            {
              type: THREE.HalfFloatType,
              samples: targetSamples,
            }
          );
          this.composerTarget = rt;
          composer = new EffectComposer(this.renderer, rt);
        } else {
          this.composerTarget = null;
          composer = new EffectComposer(this.renderer);
        }
      } catch {
        this.composerTarget = null;
        composer = new EffectComposer(this.renderer);
      }

      const renderPass = new RenderPass(this.scene, this.camera);
      composer.addPass(renderPass);

      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(safeW, safeH),
        0.1,
        0.16,
        0.94
      );
      composer.addPass(bloomPass);

      const outputPass = new OutputPass();
      composer.addPass(outputPass);

      const sharpenPass = new ShaderPass(ULTRA_HD_CLARITY_SHADER);
      sharpenPass.uniforms.uResolution.value.set(
        Math.max(1, safeW * pixelRatio),
        Math.max(1, safeH * pixelRatio)
      );
      sharpenPass.uniforms.uSharpness.value = quality === 'high' ? 0.82 : 0.54;
      sharpenPass.uniforms.uContrast.value = 1.06;
      sharpenPass.enabled = this.adaptivePerfTier === 0;
      composer.addPass(sharpenPass);

      this.composer = composer;
      this.bloomPass = bloomPass;
      this.sharpenPass = sharpenPass;
    } catch {
      this.disposeComposer();
    }
  }

  private buildDistantIslands() {
    const rockGeo = new THREE.ConeGeometry(14, 22, 5);
    rockGeo.rotateX(Math.PI);
    const topGeo = new THREE.CylinderGeometry(13, 14, 2.5, 5);
    const colGeo = new THREE.CylinderGeometry(1.2, 1.4, 14, 6);

    for (let i = 0; i < 14; i++) {
      const island = new THREE.Group();
      const x = (i % 2 === 0 ? 1 : -1) * (48 + Math.random() * 65);
      const y = -12 + (Math.random() - 0.5) * 32;
      const z = i * 45;

      const rockMesh = new THREE.Mesh(rockGeo, this.stoneMaterial);
      rockMesh.position.y = -11;
      island.add(rockMesh);

      const topMesh = new THREE.Mesh(topGeo, this.templeMaterial);
      topMesh.position.y = 0;
      island.add(topMesh);

      const colMesh = new THREE.Mesh(colGeo, this.stoneMaterial);
      colMesh.position.set(0, 7, 0);
      island.add(colMesh);

      island.position.set(x, y, z);
      this.floatingIslands.add(island);
      this.distantIslands.push(island);
    }
  }

  private disposeObject3D(obj: THREE.Object3D) {
    obj.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.geometry && !this.sharedGeometries.has(mesh.geometry)) {
        mesh.geometry.dispose();
      }
      if (mesh.material) {
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((mat) => {
            if (!this.sharedMaterials.has(mat)) mat.dispose();
          });
        } else if (!this.sharedMaterials.has(mesh.material)) {
          mesh.material.dispose();
        }
      }
    });
  }

  public getMaxAnisotropy(): number {
    return this.maxAnisotropyValue;
  }

  public getAdaptivePerfTier(): 0 | 1 | 2 {
    return this.adaptivePerfTier;
  }

  public getActiveLevelConfig(): LevelConfig | null {
    return this.activeLevelConfig;
  }

  private applyEffectiveRenderTuning() {
    const tier = this.adaptivePerfTier;
    const quality = this.qualitySetting;
    const lod = this.particleLodSetting;

    const w = Math.max(1, this.renderer.domElement.clientWidth || window.innerWidth);
    const h = Math.max(1, this.renderer.domElement.clientHeight || window.innerHeight);

    // 1. High-Precision Pixel Ratio Clamping across Android & Desktop screens
    this.renderer.setPixelRatio(this.computeHighPrecisionPixelRatio(quality, tier, w, h));

    // 2. Dynamic Particle LOD Scaler & weather vertex budget
    const autoHardwareFactor =
      quality === 'low'
        ? 0.45
        : IS_LOW_HARDWARE_DEVICE
        ? 0.55
        : IS_MOBILE_DEVICE
        ? 0.72
        : 1.0;
    const lodFactor =
      lod === 'low'
        ? 0.34
        : lod === 'medium'
        ? 0.68
        : lod === 'high'
        ? 1.0
        : (tier === 0 ? 1.0 : tier === 1 ? 0.58 : 0.3) * autoHardwareFactor;

    this.particleComplexityScale = Math.max(0.25, Math.min(1.0, lodFactor));
    this.activeWeatherCount = Math.max(
      36,
      Math.min(WEATHER_PARTICLE_COUNT, Math.round(WEATHER_PARTICLE_COUNT * this.particleComplexityScale))
    );
    this.weatherPoints.geometry.setDrawRange(0, this.activeWeatherCount);

    // 3. Shadow resolution & enablement
    const allowShadows = !isSoftwareGl && quality !== 'low' && tier < 2;
    this.renderer.shadowMap.enabled = allowShadows;
    this.dirLight.castShadow = allowShadows;

    if (allowShadows) {
      const targetShadowSize =
        tier === 1 || IS_MOBILE_DEVICE
          ? quality === 'high'
            ? 1024
            : 512
          : quality === 'high'
          ? 2048
          : 1024;
      if (this.dirLight.shadow.mapSize.width !== targetShadowSize) {
        this.dirLight.shadow.mapSize.set(targetShadowSize, targetShadowSize);
        if (this.dirLight.shadow.map) {
          this.dirLight.shadow.map.dispose();
          this.dirLight.shadow.map = null;
        }
      }
    } else if (this.dirLight.shadow.map) {
      this.dirLight.shadow.map.dispose();
      this.dirLight.shadow.map = null;
    }

    // 4. Post-processing composer & sharpen pass tuning
    this.setupPostProcessing(w, h, quality);
  }

  public setParticleLod(lod: ParticleLodLevel) {
    if (this.particleLodSetting === lod) return;
    this.particleLodSetting = lod;
    this.applyEffectiveRenderTuning();
  }

  public setAdaptivePerfTier(tier: 0 | 1 | 2) {
    if (this.adaptivePerfTier === tier) return;
    this.adaptivePerfTier = tier;
    this.applyEffectiveRenderTuning();
  }

  public setContextLost(lost: boolean) {
    this.contextLost = lost;
    if (!lost) {
      this.setupPostProcessing(
        Math.max(1, this.renderer.domElement.clientWidth || window.innerWidth),
        Math.max(1, this.renderer.domElement.clientHeight || window.innerHeight),
        this.qualitySetting
      );
    }
  }

  public setQuality(quality: GraphicQuality) {
    this.qualitySetting = quality;
    this.adaptivePerfTier = 0;
    this.applyEffectiveRenderTuning();
  }

  public resize(width: number, height: number) {
    const safeW = Math.max(1, width);
    const safeH = Math.max(1, height);
    const pixelRatio = this.computeHighPrecisionPixelRatio(
      this.qualitySetting,
      this.adaptivePerfTier,
      safeW,
      safeH
    );
    this.renderer.setPixelRatio(pixelRatio);
    this.camera.aspect = safeW / safeH;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(safeW, safeH);
    if (this.composer) {
      try {
        this.composer.setPixelRatio(pixelRatio);
        this.composer.setSize(safeW, safeH);
      } catch {
        this.disposeComposer();
      }
    }
    if (this.bloomPass) {
      try {
        this.bloomPass.setSize(safeW, safeH);
      } catch {
        this.bloomPass = null;
      }
    }
    if (this.sharpenPass) {
      this.sharpenPass.uniforms.uResolution.value.set(
        Math.max(1, safeW * pixelRatio),
        Math.max(1, safeH * pixelRatio)
      );
    }
  }

  public renderFrame(isDashing: boolean, dt: number) {
    if (this.contextLost) return;

    const now = performance.now();
    if (this.portalVortexShaderMat) {
      this.portalVortexShaderMat.uniforms.uTime.value = now * 0.001;
      this.portalVortexShaderMat.uniforms.uDashActive.value = isDashing ? 1.0 : 0.0;
    }

    // Android High and Desktop High/Medium run the Ultra-HD bloom + CAS sharpen pipeline continuously;
    // Lower tiers or low-core hardware cleanly use direct hardware MSAA renderer.render() for locked 60fps.
    const shouldUseComposer =
      Boolean(this.composer && this.bloomPass) &&
      !isSoftwareGl &&
      !IS_LOW_HARDWARE_DEVICE &&
      (this.qualitySetting === 'high' || (!IS_MOBILE_DEVICE && this.qualitySetting === 'medium')) &&
      this.adaptivePerfTier === 0;

    if (shouldUseComposer && this.composer && this.bloomPass) {
      try {
        const targetBloom = isDashing ? 0.72 : 0.1;
        const targetRadius = isDashing ? 0.48 : 0.16;
        const targetThreshold = isDashing ? 0.56 : 0.94;
        this.currentBloomStrength = THREE.MathUtils.damp(
          this.currentBloomStrength,
          targetBloom,
          isDashing ? 18 : 10,
          dt
        );
        this.bloomPass.strength = this.currentBloomStrength;
        this.bloomPass.radius = THREE.MathUtils.lerp(
          this.bloomPass.radius,
          targetRadius,
          Math.min(1, dt * 10)
        );
        this.bloomPass.threshold = THREE.MathUtils.lerp(
          this.bloomPass.threshold,
          targetThreshold,
          Math.min(1, dt * 10)
        );
        this.composer.render();
        return;
      } catch {
        // Gracefully disable bloom composer if GPU driver rejects HalfFloat render targets
        this.disposeComposer();
      }
    }

    this.renderer.render(this.scene, this.camera);
  }

  public emitSparkRing(
    _pos: THREE.Vector3,
    _colorHex: number,
    _maxScale: number = 2.8,
    _duration: number = 0.36
  ) {
    // Strictly disabled round ring / smoke effects
    return;
  }

  // Spawn crisp directional light-ray sparkles (zero round smoke puffs) at pickup/impact position
  public spawnPickupBurst(
    pos: THREE.Vector3,
    colorHex: number,
    sparkCount: number = 8,
    _withRing: boolean = false,
    secondaryHex?: number
  ) {
    const rayCount = Math.max(3, Math.round(sparkCount * this.particleComplexityScale));
    let spawned = 0;
    for (let i = 0; i < this.neonStreakPool.length && spawned < rayCount; i++) {
      const s = this.neonStreakPool[i];
      if (s.life <= 0) {
        const life = 0.18 + Math.random() * 0.12;
        s.life = life;
        s.maxLife = life;
        s.gravity = 0;

        const angle = (spawned / Math.max(1, rayCount)) * Math.PI * 2 + Math.random() * 0.4;
        const speed = 3.8 + Math.random() * 3.5;
        const vx = Math.cos(angle) * speed;
        const vy = 1.6 + Math.random() * 3.6;
        const vz = Math.sin(angle) * speed * 0.5;

        s.pos.set(pos.x, pos.y + 0.15, pos.z);
        s.vel.set(vx, vy, vz);

        const yaw = Math.atan2(vx, -vz);
        const pitch = Math.atan2(vy, Math.hypot(vx, vz));
        s.rot.set(pitch, yaw, 0);
        s.scaleVec.set(0.42, 0.42, 0.85 + Math.random() * 0.55);
        s.spin.set(0, 0, (Math.random() - 0.5) * 6);

        const useAlt = secondaryHex !== undefined && spawned % 2 === 1;
        _pColor.setHex(useAlt ? secondaryHex : colorHex);
        _pDummy.position.copy(s.pos);
        _pDummy.rotation.copy(s.rot);
        _pDummy.scale.copy(s.scaleVec);
        _pDummy.updateMatrix();
        this.neonStreakInstanced.setMatrixAt(s.index, _pDummy.matrix);
        this.neonStreakInstanced.setColorAt(s.index, _pColor);
        this.activeNeonStreaks.push(s);
        spawned++;
      }
    }

    if (spawned > 0) {
      this.neonStreakInstanced.instanceMatrix.needsUpdate = true;
      if (this.neonStreakInstanced.instanceColor) {
        this.neonStreakInstanced.instanceColor.needsUpdate = true;
      }
    }
  }

  public spawnCoinSparks(pos: THREE.Vector3) {
    this.spawnPickupBurst(pos, 0xfde047, 6, false, 0xffffff);
  }

  public spawnCrystalSparks(pos: THREE.Vector3) {
    this.spawnPickupBurst(pos, 0x38bdf8, 10, false, 0xe879f9);
  }

  public setTrailCosmetic(trail: TrailCosmetic) {
    this.activeTrail = trail;
  }

  /**
   * Dazzling customizable light-ray trails behind the hero during runs, high-speed dashes,
   * speed boosts, Sky-Rail grinding, Hover-Glide wingtips, and Rift jumps.
   */
  public spawnTrailParticleBurst(
    heroPos: THREE.Vector3,
    kind: 'run' | 'dash' | 'jump' | 'double_jump' | 'speed' | 'grind' | 'glide',
    isBurstStart: boolean = false
  ) {
    if (kind === 'run') return;
    if (kind === 'grind') {
      this.spawnNeonStreakBurst(
        _trailCenter.set(heroPos.x, heroPos.y + 0.14, heroPos.z - 0.18),
        [0xfde047, 0x38bdf8, 0xf97316, 0xffffff],
        isBurstStart ? 10 : 4,
        1.45,
        1.35
      );
      return;
    }
    if (kind === 'glide') {
      const wingLeft = _trailCenter.set(heroPos.x - 1.12, heroPos.y + 1.35, heroPos.z - 0.25);
      this.spawnNeonStreakBurst(wingLeft, [0x22d3ee, 0x34d399], isBurstStart ? 6 : 2, 1.1, 1.45);
      const wingRight = _trailCenter.set(heroPos.x + 1.12, heroPos.y + 1.35, heroPos.z - 0.25);
      this.spawnNeonStreakBurst(wingRight, [0x22d3ee, 0x34d399], isBurstStart ? 6 : 2, 1.1, 1.45);
      return;
    }

    const trail = this.activeTrail;
    const colors = trail.colors.length > 0 ? trail.colors : [0x38bdf8, 0x22d3ee, 0xe0f2fe];
    const isRainbow = trail.style === 'rainbow';
    const isFlame = trail.style === 'flame';
    const isPrism = trail.style === 'prism';

    const rawCount =
      kind === 'double_jump'
        ? 14
        : kind === 'jump'
        ? 6
        : isBurstStart
        ? 24
        : kind === 'speed'
        ? 4
        : 6;
    const sparkCount = Math.max(
      isBurstStart || kind === 'double_jump' ? 4 : 1,
      Math.round(rawCount * this.particleComplexityScale)
    );

    const yOffset = kind === 'jump' || kind === 'double_jump' ? 0.18 : 0.72;
    _trailCenter.set(heroPos.x, heroPos.y + yOffset, heroPos.z - 0.15);

    let spawned = 0;
    for (let i = 0; i < this.particlePool.length && spawned < sparkCount; i++) {
      const p = this.particlePool[i];
      if (p.life <= 0) {
        const life =
          kind === 'double_jump'
            ? 0.42 + Math.random() * 0.16
            : kind === 'jump'
            ? 0.28 + Math.random() * 0.12
            : isBurstStart
            ? 0.42 + Math.random() * 0.16
            : 0.28 + Math.random() * 0.14;

        p.life = life;
        p.maxLife = life;
        p.gravity = isFlame ? -2.4 : kind === 'double_jump' ? 3.5 : -0.6;

        // Twin ribbon offset during dash/speed sprints
        const laneSide = spawned % 2 === 0 ? -0.26 : 0.26;
        const spreadX =
          kind === 'dash' || kind === 'speed'
            ? laneSide + (Math.random() - 0.5) * 0.24
            : (Math.random() - 0.5) * 0.5;
        const spreadY =
          kind === 'dash' || kind === 'speed'
            ? (Math.random() - 0.3) * 0.65
            : Math.random() * 0.25;

        p.pos.set(
          _trailCenter.x + spreadX,
          _trailCenter.y + spreadY,
          _trailCenter.z + (Math.random() - 0.5) * 0.3
        );
        p.rot.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);

        const thick = isPrism
          ? 0.78 + Math.random() * 0.45
          : 0.56 + Math.random() * 0.4;
        const streak =
          kind === 'dash' || kind === 'speed'
            ? 2.0 + Math.random() * 1.15
            : 1.15 + Math.random() * 0.6;
        p.scaleVec.set(thick, isFlame ? streak * 1.15 : thick, streak);

        const colorIdx = isRainbow
          ? (this.trailHueCounter + spawned) % colors.length
          : spawned % colors.length;
        _pColor.setHex(colors[colorIdx]);
        _pDummy.position.copy(p.pos);
        _pDummy.rotation.copy(p.rot);
        _pDummy.scale.copy(p.scaleVec);
        _pDummy.updateMatrix();
        this.particleInstanced.setMatrixAt(p.index, _pDummy.matrix);
        this.particleInstanced.setColorAt(p.index, _pColor);

        const angle = (spawned / Math.max(1, sparkCount)) * Math.PI * 2 + Math.random() * 0.35;
        if (kind === 'double_jump') {
          const rad = 3.4 + Math.random() * 2.4;
          p.vel.set(Math.cos(angle) * rad, 1.4 + Math.random() * 2.5, Math.sin(angle) * rad - 2.0);
        } else if (kind === 'jump') {
          const rad = 2.2 + Math.random() * 1.6;
          p.vel.set(Math.cos(angle) * rad, 0.8 + Math.random() * 1.8, Math.sin(angle) * rad - 1.5);
        } else {
          const radialSpeed = isBurstStart ? 4.8 + Math.random() * 3.4 : 1.5 + Math.random() * 1.9;
          p.vel.set(
            Math.cos(angle) * radialSpeed,
            (isFlame ? 1.8 : 0.4) + (Math.random() - 0.35) * 3.0,
            isBurstStart ? Math.sin(angle) * radialSpeed - 2.0 : -6.5 - Math.random() * 4.5
          );
        }

        p.spin.set(
          (Math.random() - 0.5) * 24,
          (Math.random() - 0.5) * 24,
          (Math.random() - 0.5) * 24
        );

        this.activeParticles.push(p);
        spawned++;
      }
    }

    if (spawned > 0) {
      this.particleInstanced.instanceMatrix.needsUpdate = true;
      if (this.particleInstanced.instanceColor) {
        this.particleInstanced.instanceColor.needsUpdate = true;
      }
    }

    this.trailHueCounter = (this.trailHueCounter + 1) % Math.max(1, colors.length);

    if (kind === 'double_jump' && this.adaptivePerfTier < 2) {
      this.emitSparkRing(_trailCenter, trail.ringColor, 3.1, 0.34);
    } else if (isBurstStart && kind !== 'dash') {
      this.emitSparkRing(_trailCenter, trail.ringColor, 4.1, 0.36);
      if (this.adaptivePerfTier < 2) {
        this.emitSparkRing(_trailCenter, 0xffffff, 2.5, 0.25);
      }
    }

    // Emit glowing additive neon ribbon streaks synchronized with active trail colors
    const streakCount =
      kind === 'dash'
        ? isBurstStart
          ? 14
          : 5
        : kind === 'speed'
        ? 4
        : kind === 'double_jump'
        ? 8
        : kind === 'jump'
        ? 3
        : 2;
    this.spawnNeonStreakBurst(
      _trailCenter,
      colors,
      streakCount,
      kind === 'dash' ? 1.65 : kind === 'speed' ? 1.35 : 0.95,
      kind === 'dash' ? 2.6 : kind === 'speed' ? 2.1 : 1.35
    );

    if (kind === 'dash' && isBurstStart) {
      this.spawnRiftDashShockwave(_trailCenter, false);
    }
  }

  /**
   * Emits elongated additive-blended neon ribbon streaks for high-velocity trails & Rift Dashes.
   */
  private spawnNeonStreakBurst(
    origin: THREE.Vector3,
    colors: number[],
    count: number,
    speedMult: number,
    stretchZ: number
  ) {
    const scaled = Math.max(1, Math.round(count * this.particleComplexityScale));
    let spawned = 0;
    for (let i = 0; i < this.neonStreakPool.length && spawned < scaled; i++) {
      const s = this.neonStreakPool[i];
      if (s.life <= 0) {
        const life = 0.24 + Math.random() * 0.16;
        s.life = life;
        s.maxLife = life;
        s.gravity = 0;

        const wingSign = spawned % 2 === 0 ? -1 : 1;
        s.pos.set(
          origin.x + wingSign * (0.28 + Math.random() * 0.42),
          origin.y + (Math.random() - 0.35) * 0.68,
          origin.z - Math.random() * 0.45
        );

        const vx = wingSign * (1.2 + Math.random() * 2.4) * speedMult;
        const vy = (Math.random() - 0.42) * 1.8 * speedMult;
        const vz = (-9.5 - Math.random() * 6.5) * speedMult;
        s.vel.set(vx, vy, vz);

        const yaw = Math.atan2(vx, -vz);
        const pitch = Math.atan2(vy, Math.hypot(vx, vz));
        s.rot.set(pitch, yaw, 0);

        const width = 0.72 + Math.random() * 0.65;
        s.scaleVec.set(width, width, stretchZ * (0.85 + Math.random() * 0.6));
        s.spin.set(0, 0, (Math.random() - 0.5) * 8);

        const hex = colors[(this.trailHueCounter + spawned) % colors.length] ?? 0x22d3ee;
        _pColor.setHex(hex);
        _pDummy.position.copy(s.pos);
        _pDummy.rotation.copy(s.rot);
        _pDummy.scale.copy(s.scaleVec);
        _pDummy.updateMatrix();
        this.neonStreakInstanced.setMatrixAt(s.index, _pDummy.matrix);
        this.neonStreakInstanced.setColorAt(s.index, _pColor);

        this.activeNeonStreaks.push(s);
        spawned++;
      }
    }

    if (spawned > 0) {
      this.neonStreakInstanced.instanceMatrix.needsUpdate = true;
      if (this.neonStreakInstanced.instanceColor) {
        this.neonStreakInstanced.instanceColor.needsUpdate = true;
      }
    }
  }

  /**
   * Triggers a multi-layered 3D Rift Dash explosion shockwave: expanding neon plasma torus,
   * horizontal ground shockwave blast ring, high-energy core halo, and radial neon shards.
   */
  public spawnRiftDashShockwave(pos: THREE.Vector3, isImpactExplosion: boolean = false) {
    const trail = this.activeTrail;
    const baseColors = trail.colors.length > 0 ? trail.colors : [0x22d3ee, 0x38bdf8, 0xe879f9];
    const shockPalette = [0x22d3ee, 0xffffff, baseColors[0], 0xe879f9, baseColors[baseColors.length - 1]];

    const sw = this.dashShockwavePool.find((item) => item.life <= 0);
    if (sw) {
      const duration = isImpactExplosion ? 0.54 : 0.44;
      sw.life = duration;
      sw.maxLife = duration;
      sw.maxScale = isImpactExplosion ? 6.8 : 5.2;
      sw.group.position.copy(pos);
      if (isImpactExplosion) {
        sw.group.position.y = Math.max(0.85, pos.y);
      }
      sw.group.scale.setScalar(0.55);
      sw.group.visible = true;

      const primaryHex = isImpactExplosion ? 0x38bdf8 : trail.ringColor || 0x22d3ee;
      const secondaryHex = isImpactExplosion ? 0xfde047 : baseColors[1 % baseColors.length] || 0xe879f9;

      const torusMat = sw.torusMesh.material as THREE.MeshBasicMaterial;
      torusMat.color.setHex(primaryHex);
      torusMat.opacity = 0.96;

      const groundMat = sw.groundRingMesh.material as THREE.MeshBasicMaterial;
      groundMat.color.setHex(secondaryHex);
      groundMat.opacity = 0.88;

      const haloMat = sw.coreHaloMesh.material as THREE.MeshBasicMaterial;
      haloMat.color.setHex(0xffffff);
      haloMat.opacity = 0.95;

      this.activeDashShockwaves.push(sw);
    }

    this.emitSparkRing(pos, trail.ringColor || 0x22d3ee, isImpactExplosion ? 5.8 : 4.4, 0.4);
    if (this.adaptivePerfTier < 2) {
      this.emitSparkRing(pos, 0xffffff, isImpactExplosion ? 3.8 : 2.8, 0.28);
    }

    // Radial neon explosion shards
    const burstCount = Math.max(8, Math.round((isImpactExplosion ? 34 : 24) * this.particleComplexityScale));
    let spawned = 0;
    for (let i = 0; i < this.particlePool.length && spawned < burstCount; i++) {
      const p = this.particlePool[i];
      if (p.life <= 0) {
        const life = 0.36 + Math.random() * 0.24;
        p.life = life;
        p.maxLife = life;
        p.gravity = isImpactExplosion ? 4.5 : 1.5;
        p.pos.set(
          pos.x + (Math.random() - 0.5) * 0.45,
          pos.y + (Math.random() - 0.3) * 0.55,
          pos.z + (Math.random() - 0.5) * 0.45
        );
        p.rot.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
        const s = (isImpactExplosion ? 1.25 : 0.95) + Math.random() * 0.65;
        p.scaleVec.set(s, s * 1.3, s * 2.1);

        _pColor.setHex(shockPalette[spawned % shockPalette.length]);
        _pDummy.position.copy(p.pos);
        _pDummy.rotation.copy(p.rot);
        _pDummy.scale.copy(p.scaleVec);
        _pDummy.updateMatrix();
        this.particleInstanced.setMatrixAt(p.index, _pDummy.matrix);
        this.particleInstanced.setColorAt(p.index, _pColor);

        const angle = (spawned / burstCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
        const radialSpeed = (isImpactExplosion ? 8.2 : 6.4) + Math.random() * 4.5;
        p.vel.set(
          Math.cos(angle) * radialSpeed,
          (isImpactExplosion ? 3.2 : 1.2) + Math.sin(angle * 2) * 2.4 + Math.random() * 2.8,
          Math.sin(angle) * radialSpeed + (isImpactExplosion ? 2.0 : -3.5)
        );
        p.spin.set(
          (Math.random() - 0.5) * 26,
          (Math.random() - 0.5) * 26,
          (Math.random() - 0.5) * 26
        );
        this.activeParticles.push(p);
        spawned++;
      }
    }

    if (spawned > 0) {
      this.particleInstanced.instanceMatrix.needsUpdate = true;
      if (this.particleInstanced.instanceColor) {
        this.particleInstanced.instanceColor.needsUpdate = true;
      }
    }

    this.spawnNeonStreakBurst(
      pos,
      shockPalette,
      isImpactExplosion ? 18 : 12,
      isImpactExplosion ? 1.85 : 1.6,
      isImpactExplosion ? 3.1 : 2.5
    );
  }

  /**
   * High-impact electric 'energy crackle' effect during Rift Dash initiation and active sprint frames.
   */
  public spawnDashEnergyCrackle(heroPos: THREE.Vector3, isBurstStart: boolean = false) {
    this.spawnTrailParticleBurst(heroPos, 'dash', isBurstStart);
  }

  /**
   * Distinct multi-color 'spark burst' for Power-Up & Energy Orb pickups.
   */
  public spawnPowerupSparks(
    _pos: THREE.Vector3,
    _powerType: 'powerup_magnet' | 'powerup_shield' | 'powerup_multiplier' | 'energy'
  ) {
    // Clean powerup collection without smoke, pollution or rings
    return;
  }

  /**
   * Explosive neon particle burst + concentric rings + streak trails on 10x / 15x / 25x / 50x combo milestones.
   */
  public spawnComboMilestoneBurst(pos: THREE.Vector3, tier: 10 | 15 | 25 | 50) {
    const palette =
      tier >= 50
        ? [0xfde047, 0xe879f9, 0x22d3ee, 0xf43f5e]
        : tier >= 25
        ? [0xe879f9, 0x38bdf8, 0xfbbf24]
        : tier >= 15
        ? [0xe879f9, 0x22d3ee, 0xfde047]
        : [0x22d3ee, 0x34d399, 0xbae6fd];

    const rawCount = tier >= 50 ? 46 : tier >= 25 ? 34 : tier >= 15 ? 28 : 22;
    const scaledCount = Math.max(8, Math.round(rawCount * this.particleComplexityScale));
    let spawned = 0;

    for (let i = 0; i < this.particlePool.length && spawned < scaledCount; i++) {
      const p = this.particlePool[i];
      if (p.life <= 0) {
        const life = (tier >= 15 ? 0.56 : 0.48) + Math.random() * 0.28;
        p.life = life;
        p.maxLife = life;
        p.gravity = 6.2 + Math.random() * 4;
        p.pos.set(pos.x, pos.y + 0.9, pos.z);
        p.rot.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
        const s =
          (tier >= 50 ? 1.5 : tier >= 25 ? 1.32 : tier >= 15 ? 1.22 : 1.08) + Math.random() * 0.6;
        p.scaleVec.set(s, s * 1.45, s);

        _pColor.setHex(palette[spawned % palette.length]);
        _pDummy.position.copy(p.pos);
        _pDummy.rotation.copy(p.rot);
        _pDummy.scale.copy(p.scaleVec);
        _pDummy.updateMatrix();
        this.particleInstanced.setMatrixAt(p.index, _pDummy.matrix);
        this.particleInstanced.setColorAt(p.index, _pColor);

        const angle = (spawned / scaledCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
        const speed = (tier >= 50 ? 6.6 : tier >= 15 ? 5.5 : 4.6) + Math.random() * 4.5;
        p.vel.set(
          Math.cos(angle) * speed,
          4.4 + Math.random() * 5.4,
          Math.sin(angle) * speed + 2.5
        );
        p.spin.set(
          (Math.random() - 0.5) * 24,
          (Math.random() - 0.5) * 24,
          (Math.random() - 0.5) * 24
        );
        this.activeParticles.push(p);
        spawned++;
      }
    }

    if (spawned > 0) {
      this.particleInstanced.instanceMatrix.needsUpdate = true;
      if (this.particleInstanced.instanceColor) {
        this.particleInstanced.instanceColor.needsUpdate = true;
      }
    }

    _trailCenter.set(pos.x, pos.y + 0.9, pos.z);
    this.spawnNeonStreakBurst(
      _trailCenter,
      palette,
      tier >= 50 ? 14 : tier >= 15 ? 10 : 6,
      tier >= 15 ? 1.45 : 1.15,
      tier >= 15 ? 4.2 : 3.2
    );
    this.emitSparkRing(_trailCenter, palette[0], tier >= 50 ? 5.6 : tier >= 15 ? 4.6 : 3.8, 0.44);
    if (this.adaptivePerfTier < 2) {
      this.emitSparkRing(_trailCenter, palette[1], tier >= 50 ? 4.2 : tier >= 15 ? 3.4 : 2.6, 0.34);
      if (tier >= 15) {
        this.emitSparkRing(_trailCenter, palette[2], tier >= 25 ? 6.6 : 5.4, 0.52);
      }
    }
  }

  public launchBladeWave(
    heroPos: THREE.Vector3,
    colorHex: number = 0x38bdf8,
    damageMultiplier: number = 1.0,
    targetLane: -1 | 0 | 1 = 0
  ) {
    const wave = this.bladeWaves.find((w) => !w.active);
    if (!wave) return;

    wave.active = true;
    wave.speed = 64;
    wave.damageMultiplier = damageMultiplier;
    wave.targetLane = targetLane;
    wave.life = 0.72;
    wave.pos.set(targetLane * 2.6, heroPos.y + 1.25, heroPos.z + 1.2);
    wave.mesh.position.copy(wave.pos);
    wave.mesh.scale.setScalar(1.25);
    (wave.mesh.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
    (wave.mesh.material as THREE.MeshBasicMaterial).opacity = 0.95;
    wave.mesh.visible = true;
  }

  public spawnBossHitExplosion(pos: THREE.Vector3, colorHex: number, isVictory: boolean = false) {
    this.spawnPickupBurst(pos, colorHex, isVictory ? 36 : 16, true, isVictory ? 0xfde047 : 0xffffff);
    if (isVictory && this.adaptivePerfTier < 2) {
      this.emitSparkRing(pos, 0xfde047, 7.5, 0.55);
      this.emitSparkRing(pos, colorHex, 5.2, 0.42);
    }
  }

  public spawnGlassShatterShards(pos: THREE.Vector3) {
    const shardColors = [0xff1744, 0xff5252, 0xff8a80, 0xe11d48, 0xffccd5];
    const targetCount = Math.max(12, Math.round(26 * this.particleComplexityScale));
    let spawned = 0;
    for (let i = 0; i < this.particlePool.length && spawned < targetCount; i++) {
      const p = this.particlePool[i];
      if (p.life <= 0) {
        const life = 0.55 + Math.random() * 0.25;
        p.life = life;
        p.maxLife = life;
        p.gravity = 18.0;
        p.pos.set(
          pos.x + (Math.random() - 0.5) * 6.5,
          pos.y + (Math.random() - 0.3) * 0.4,
          pos.z + (Math.random() - 0.5) * 10.0
        );
        p.rot.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
        p.scaleVec.set(
          0.9 + Math.random() * 0.8,
          0.25 + Math.random() * 0.25,
          1.1 + Math.random() * 0.9
        );
        _pColor.setHex(shardColors[spawned % shardColors.length]);
        _pDummy.position.copy(p.pos);
        _pDummy.rotation.copy(p.rot);
        _pDummy.scale.copy(p.scaleVec);
        _pDummy.updateMatrix();
        this.particleInstanced.setMatrixAt(p.index, _pDummy.matrix);
        this.particleInstanced.setColorAt(p.index, _pColor);
        p.vel.set(
          (Math.random() - 0.5) * 6.5,
          1.8 + Math.random() * 3.5,
          (Math.random() - 0.5) * 5.0
        );
        p.spin.set(
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14
        );
        this.activeParticles.push(p);
        spawned++;
      }
    }
    if (spawned > 0) {
      this.particleInstanced.instanceMatrix.needsUpdate = true;
      if (this.particleInstanced.instanceColor) {
        this.particleInstanced.instanceColor.needsUpdate = true;
      }
    }
  }

  private disposeCurrentBoss() {
    if (!this.boss) return;
    this.scene.remove(this.boss.group);
    this.disposeObject3D(this.boss.group);
    this.boss.shockwaves.forEach((sw) => {
      this.scene.remove(sw.mesh);
      this.disposeObject3D(sw.mesh);
    });
    this.boss.counterOrbs.forEach((orb) => {
      this.scene.remove(orb.mesh);
      this.disposeObject3D(orb.mesh);
    });
    this.boss = null;
  }

  public setDifficultyMode(mode: DifficultyMode) {
    this.difficultyMode = mode;
  }

  public getDifficultyMode(): DifficultyMode {
    return this.difficultyMode;
  }

  // Generate initial safe zone + lookahead chunks
  public generateLevel(levelConfig: LevelConfig, adaptiveDensityFactor: number = 1.0) {
    // Clear previous items completely and dispose non-shared geometries/materials
    this.platforms.forEach((p) => {
      this.scene.remove(p.mesh);
      this.disposeObject3D(p.mesh);
    });
    this.skyRails.forEach((r) => {
      this.scene.remove(r.mesh);
      this.disposeObject3D(r.mesh);
    });
    this.glideZones.forEach((g) => {
      this.scene.remove(g.mesh);
      this.disposeObject3D(g.mesh);
    });
    this.obstacles.forEach((o) => {
      this.scene.remove(o.mesh);
      this.disposeObject3D(o.mesh);
    });
    this.collectibles.forEach((c) => {
      this.scene.remove(c.mesh);
      this.disposeObject3D(c.mesh);
    });
    this.tutorialGuides.forEach((g) => {
      this.scene.remove(g);
      this.disposeObject3D(g);
    });
    if (this.finishPortal) {
      this.scene.remove(this.finishPortal);
      this.disposeObject3D(this.finishPortal);
    }
    this.wallRuns.forEach((w) => {
      this.scene.remove(w.mesh);
      this.disposeObject3D(w.mesh);
    });
    this.speedGates.forEach((g) => {
      this.scene.remove(g.mesh);
      this.disposeObject3D(g.mesh);
    });
    this.grappleAnchors.forEach((ga) => {
      this.scene.remove(ga.mesh);
      this.disposeObject3D(ga.mesh);
    });
    if (this.grappleRopeLine) {
      this.grappleRopeLine.visible = false;
    }
    this.gravityTunnels.forEach((gt) => {
      this.scene.remove(gt.mesh);
      this.disposeObject3D(gt.mesh);
    });
    this.supplyDrops.forEach((sd) => {
      this.scene.remove(sd.mesh);
      this.disposeObject3D(sd.mesh);
    });
    this.hoverBikeZones.forEach((hb) => {
      this.scene.remove(hb.mesh);
      this.disposeObject3D(hb.mesh);
    });
    this.lightningStrikes.forEach((ls) => {
      this.scene.remove(ls.mesh);
      this.disposeObject3D(ls.mesh);
    });
    this.windGustZones.forEach((wg) => {
      this.scene.remove(wg.mesh);
      this.disposeObject3D(wg.mesh);
    });
    this.portalGates.forEach((pg) => {
      this.scene.remove(pg.mesh);
      this.disposeObject3D(pg.mesh);
    });
    this.energyZiplines.forEach((ez) => {
      this.scene.remove(ez.mesh);
      this.disposeObject3D(ez.mesh);
    });
    this.jetpackRings.forEach((jr) => {
      this.scene.remove(jr.mesh);
      this.disposeObject3D(jr.mesh);
    });
    this.activeMeteors.forEach((m) => {
      this.scene.remove(m.mesh);
      this.disposeObject3D(m.mesh);
    });
    this.activeNovaRings.forEach((nr) => {
      this.scene.remove(nr.mesh);
      this.disposeObject3D(nr.mesh);
    });
    this.disposePursuitBoss();
    if (this.ghostRunnerGroup) {
      this.ghostRunnerGroup.visible = false;
    }
    this.disposeCurrentBoss();

    this.platforms = [];
    this.skyRails = [];
    this.energyZiplines = [];
    this.jetpackRings = [];
    this.activeMeteors = [];
    this.activeNovaRings = [];
    this.wallRuns = [];
    this.speedGates = [];
    this.grappleAnchors = [];
    this.gravityTunnels = [];
    this.supplyDrops = [];
    this.hoverBikeZones = [];
    this.lightningStrikes = [];
    this.windGustZones = [];
    this.portalGates = [];
    this.bonusRealmTimer = 0;
    this.bonusRealmKind = null;
    this.bonusRealmLabel = '';
    this.nextPursuitTriggerZ = 210;
    this.pursuitTriggeredAdventure = false;
    this.skyPhaseLabel = 'Sunset';
    this.glideZones = [];
    this.obstacles = [];
    this.collectibles = [];
    this.tutorialGuides = [];
    this.finishPortal = null;
    this.activeLevelConfig = levelConfig;
    this.adaptiveDensityFactor = Math.max(0.75, Math.min(1.45, adaptiveDensityFactor));
    this.portalSpawned = false;
    this.turboGauntletSpawned = false;
    this.ambushSpawned = false;
    this.nextEndlessTurboZ = 210;
    this.nextEndlessAmbushZ = 320;
    this.spawnCounter = 0;
    this.pendingWorldAlert =
      levelConfig.id === 0
        ? null
        : {
            title:
              this.adaptiveDensityFactor > 1.15
                ? '⚡ OVERDRIVE LAUNCH · SKY RAILS & GLIDE GATES ACTIVE!'
                : '🚀 RIFT LAUNCH · SKY RAILS & GLIDE GATES AHEAD!',
            tone: this.adaptiveDensityFactor > 1.15 ? 'amber' : 'cyan',
            id: Date.now(),
          };
    this.levelRngState =
      levelConfig.id === ENDLESS_LEVEL_ID || levelConfig.id === BOSS_RUSH_LEVEL_ID
        ? ((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0) || 1
        : ((levelConfig.id * 2654435761 + 1013904223) >>> 0) || 1;
    this.manualAtmosphereOffset = 0;
    this.currentAtmosphereIndex = 0;
    this.dynamicWeather = 'Clear Sky';
    this.dynamicWeatherTimer = 24 + Math.random() * 10;
    this.lightningCooldown = 6.0;
    this.lightningFlashIntensity = 0;
    this.skyUniforms.uMeteorIntensity.value = 0;
    this.skyUniforms.uSolarStormIntensity.value = 0;
    this.skyUniforms.uNebulaIntensity.value = 0;
    this.skyUniforms.uAuroraIntensity.value = 0;
    this.skyUniforms.uLightningFlash.value = 0;
    this.weatherMaterial.opacity = 0;
    this.scene.fog = null;

    // Reset active instanced particles, neon ribbon trails, shockwaves, spark rings & blade waves
    if (this.activeParticles.length > 0) {
      for (const p of this.activeParticles) {
        p.life = 0;
        this.particleInstanced.setMatrixAt(p.index, _zeroMatrix);
      }
      this.activeParticles = [];
      this.particleInstanced.instanceMatrix.needsUpdate = true;
    }

    if (this.activeNeonStreaks.length > 0) {
      for (const s of this.activeNeonStreaks) {
        s.life = 0;
        this.neonStreakInstanced.setMatrixAt(s.index, _zeroMatrix);
      }
      this.activeNeonStreaks = [];
      this.neonStreakInstanced.instanceMatrix.needsUpdate = true;
    }

    for (const sw of this.activeDashShockwaves) {
      sw.life = 0;
      sw.group.visible = false;
    }
    this.activeDashShockwaves = [];

    for (const r of this.activeSparkRings) {
      r.life = 0;
      r.mesh.visible = false;
    }
    this.activeSparkRings = [];

    for (const w of this.bladeWaves) {
      w.active = false;
      w.life = 0;
      w.mesh.visible = false;
    }

    // Reset distant scenery
    this.cloudData.forEach((c, i) => {
      c.z = i * 18 + 20;
      _dummy.position.set(c.x, c.y, c.z);
      _dummy.scale.set(c.scale * 1.8, c.scale * 0.72, c.scale * 1.8);
      _dummy.updateMatrix();
      this.cloudsInstanced.setMatrixAt(i, _dummy.matrix);
    });
    this.cloudsInstanced.instanceMatrix.needsUpdate = true;
    this.cloudWispsInstanced.visible = false;

    this.distantIslands.forEach((isl, i) => {
      isl.position.z = i * 45;
    });

    this.stormClouds.forEach((sc, i) => {
      sc.z = 18 + i * 24;
      sc.group.position.set(sc.baseX, sc.baseY, sc.z);
      sc.shellMat.opacity = 0;
      sc.coreMat.opacity = 0;
    });
    this.stormCloudGroup.visible = false;

    this.auroraCurtains.forEach((ac, i) => {
      ac.z = 30 + i * 32;
      ac.mesh.position.set(ac.baseX, ac.baseY, ac.z);
      ac.mat.opacity = 0;
    });
    this.auroraCurtainGroup.visible = false;

    this.nebulaClusters.forEach((nc, i) => {
      nc.z = 24 + i * 26;
      nc.group.position.set(nc.baseX, nc.baseY, nc.z);
      nc.hazeMat.opacity = 0;
      nc.starMat.opacity = 0;
    });
    this.nebulaClusterGroup.visible = false;

    // Apply initial shader skybox, ultra-clear distant fog, and crisp lighting colors
    if (levelConfig.id === ENDLESS_LEVEL_ID) {
      const initialPreset = ENDLESS_ATMOSPHERES[0];
      this.currentAtmosphereLabel = initialPreset.label;
      this.currentWeatherType = initialPreset.weather;
      this.skyUniforms.uTopColor.value.setHex(initialPreset.skyTop);
      this.skyUniforms.uHorizonColor.value.setHex(initialPreset.skyHorizon);
      this.skyUniforms.uBottomColor.value.setHex(initialPreset.skyBottom);
      this.skyUniforms.uSunColor.value.setHex(initialPreset.sun);
      this.skyUniforms.uSunDirection.value
        .set(initialPreset.sunDir[0], initialPreset.sunDir[1], initialPreset.sunDir[2])
        .normalize();
      this.skyUniforms.uSunIntensity.value = initialPreset.sunIntensity;
      this.skyUniforms.uStarOpacity.value = initialPreset.starOpacity;

      this.scene.background = new THREE.Color(initialPreset.skyTop);
      this.dirLight.color.setHex(initialPreset.sun);
      this.dirLight.intensity = initialPreset.dirIntensity;
      this.hemiLight.color.setHex(initialPreset.hemiSky);
      this.hemiLight.groundColor.setHex(initialPreset.hemiGround);
      this.weatherPoints.visible = false;
    } else {
      this.currentAtmosphereLabel = levelConfig.id === 0 ? 'Training Sanctuary' : 'Clear Sky';
      this.currentWeatherType = 'clear';
      this.skyUniforms.uTopColor.value.set(levelConfig.skyColors.top);
      this.skyUniforms.uHorizonColor.value.set(levelConfig.skyColors.bottom);
      this.skyUniforms.uBottomColor.value.setHex(0x090d16);
      this.skyUniforms.uSunColor.value.set(levelConfig.skyColors.sun);
      this.skyUniforms.uSunDirection.value.set(0.45, 0.35, 0.82).normalize();
      this.skyUniforms.uSunIntensity.value = 1.05;
      this.skyUniforms.uStarOpacity.value = 0.12;

      this.scene.background = new THREE.Color(levelConfig.skyColors.top);
      this.dirLight.color.set(levelConfig.skyColors.sun);
      this.dirLight.intensity = 2.65;
      this.hemiLight.color.setHex(0xe0f2fe);
      this.hemiLight.groundColor.setHex(0x0369a1);
      this.weatherPoints.visible = false;
    }

    // Theme-driven luminous curb & lane guide color tuning (with user-selected 3D World Theme override)
    if (this.worldThemeId !== 'default') {
      this.applySelectedWorldThemePalette();
    } else if (levelConfig.theme === 'neon_citadel') {
      this.stoneMaterial.color.setHex(0xffffff);
      this.curbMaterial.color.setHex(0x22d3ee);
      this.curbMaterial.emissive.setHex(0xd946ef);
      this.laneMarkerMaterial.color.setHex(0xf0abfc);
    } else if (levelConfig.theme === 'volcanic_forge') {
      this.stoneMaterial.color.setHex(0xffffff);
      this.curbMaterial.color.setHex(0xf97316);
      this.curbMaterial.emissive.setHex(0xea580c);
      this.laneMarkerMaterial.color.setHex(0xfdba74);
    } else if (levelConfig.theme === 'omega_zenith') {
      this.stoneMaterial.color.setHex(0xffffff);
      this.curbMaterial.color.setHex(0xc084fc);
      this.curbMaterial.emissive.setHex(0x9333ea);
      this.laneMarkerMaterial.color.setHex(0xfde047);
    } else {
      this.stoneMaterial.color.setHex(0xffffff);
      this.curbMaterial.color.setHex(0x38bdf8);
      this.curbMaterial.emissive.setHex(0x0284c7);
      this.laneMarkerMaterial.color.setHex(0x22d3ee);
    }

    // --- Interactive Tutorial Track (id === 0) ---
    if (levelConfig.id === 0) {
      this.buildTutorialTrack();
      return;
    }

    // --- Boss Rush, Elite Sky Boss & Daily Raid Arena Start ---
    if (
      levelConfig.id === BOSS_RUSH_LEVEL_ID ||
      levelConfig.id === ELITE_BOSS_LEVEL_ID ||
      levelConfig.id === DAILY_RAID_LEVEL_ID
    ) {
      this.createPlatform(0, 0, 27.5, 9.2, 2, 95, false, false);
      this.spawnCoinLine(-2.6, 1.0, 12, 4);
      this.spawnCoinLine(2.6, 1.0, 12, 4);
      this.spawnEnergyOrb(0, 1.35, 18);
      this.spawnCrystal(0, 1.45, 36);
      this.nextSpawnZ = 75;
      this.spawnBoss(0, 3, 22, levelConfig.id, 1);
      this.streamWorldAhead(0);
      return;
    }

    const isEasyLevelStart = levelConfig.id >= 1 && levelConfig.id <= 5;
    if (isEasyLevelStart) {
      // Safe solid launch deck (z = -20..+24) -> Gleaming Red Glass Bridge (z = 24..+38) -> Solid deck (z = 38..+92)
      // Strictly ONLY coins, diamonds (crystals), and magnet power-ups!
      this.createPlatform(0, 0, 2, 9.0, 2, 44, false, false);
      this.createPlatform(0, 0, 31, 9.0, 2, 14, true, false);
      this.createPlatform(0, 0, 65, 9.0, 2, 54, false, false);
      this.spawnCoinLine(-2.6, 1.0, 14, 8);
      this.spawnCrystal(-2.6, 1.45, 34);
      this.spawnCoinLine(0, 1.0, 26, 8);
      this.spawnPowerUp(0, 1.38, 22, 'powerup_magnet');
      this.spawnCrystal(0, 1.45, 48);
      this.spawnCoinLine(2.6, 1.0, 44, 8);
      this.spawnPowerUp(-2.6, 1.38, 60, 'powerup_magnet');
      this.spawnCrystal(2.6, 1.45, 70);
      this.spawnPowerUp(2.6, 1.38, 84, 'powerup_magnet');
      this.nextSpawnZ = 92;
      this.streamWorldAhead(0);
      return;
    }

    // 1. THRILLING OPENING RIFT LAUNCH GAUNTLET (z = -20 to +92)
    // Immediate turbo launch pad, glossy shattering Red Glass bridges, Hyper-Surge Ring, Sentinel Drone, Sky-Piston & Rift Gate!
    this.createPlatform(0, 0, 1, 8.6, 2, 42, false, false);
    this.createPlatform(0, 0, 31, 8.4, 2, 18, true, false);
    this.createPlatform(0, 0, 49, 8.6, 2, 18, false, false);
    this.createPlatform(0, 0, 67, 8.4, 2, 18, true, false);
    this.createPlatform(0, 0, 84, 8.6, 2, 16, false, false);

    // Instant starting Turbo Boost + Opening Hyper-Surge Ring (+45 Dash Energy + Speed Burst!)
    this.spawnSpeedPad(0, 0.05, 12);
    this.spawnCoinLine(0, 1.0, 16, 4);
    this.spawnSurgeRing(0, 1.45, 24);

    // Sweeping Sentinel Drone patrolling across center & side lanes + coin arcs
    this.spawnSweeperDrone(0, 1.35, 34, 2.5, 2.45);
    this.spawnCoinArc(-2.6, 1.0, 30, 3);
    this.spawnCoinArc(2.6, 1.0, 30, 3);

    // Rhythmic Sky-Piston Slammer guarding center + sweeping Shock Ring
    this.spawnCrusherPiston(0, 44, 2.55);
    this.spawnShockRing(-1.2, 1.35, 53, 2.2, 2.15);

    // Split High Sky-Bridge Risk/Reward Route vs Ground Gauntlet (z = 51..74)
    this.spawnJumpPad(-2.6, 0.05, 51);
    this.createPlatform(-2.6, 2.5, 62, 2.6, 0.6, 14, false, false);
    this.spawnSurgeRing(-2.6, 3.85, 59);
    this.spawnCrystal(-2.6, 3.85, 65);
    this.spawnRotatingBlade(0, 1.3, 58);
    this.spawnLaserGrid(2.6, 1.4, 62);
    this.spawnPlasmaMine(0, 1.35, 69, 2.5);
    this.spawnPulseBarrier(2.6, 1.2, 72, 3.0);

    // Closing Smashable Rift Gate & Multipliers before main level sectors
    this.spawnEnergyOrb(-2.6, 1.35, 77);
    this.spawnPowerUp(2.6, 1.4, 77, 'powerup_multiplier');
    this.spawnRiftGate(0, 1.8, 84);

    this.nextSpawnZ = 92;

    // 2. Stream initial lookahead chunks up to 240m
    this.streamWorldAhead(0);
  }

  private spawnTutorialHologramGuide(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    kind: 'lane_left' | 'lane_right' | 'jump_arch' | 'slide_gate' | 'dash_chevron' | 'attack_target'
  ) {
    const group = new THREE.Group();
    const holoMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const wireMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.72,
      wireframe: true,
    });

    if (kind === 'lane_left' || kind === 'lane_right') {
      const chevron = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.4, 4), holoMat);
      chevron.rotation.z = kind === 'lane_left' ? -Math.PI / 2 : Math.PI / 2;
      group.add(chevron);

      const pad = new THREE.Mesh(new THREE.RingGeometry(0.7, 1.05, 24), holoMat);
      pad.rotation.x = -Math.PI / 2;
      pad.position.y = -0.85;
      group.add(pad);
    } else if (kind === 'jump_arch') {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.14, 10, 24, Math.PI), holoMat);
      group.add(arch);
      const arrowUp = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.95, 4), wireMat);
      arrowUp.position.y = 0.4;
      group.add(arrowUp);
    } else if (kind === 'slide_gate') {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.85, 0.35), holoMat);
      frame.position.y = 1.45;
      group.add(frame);
      const arrowDown = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.9, 4), wireMat);
      arrowDown.rotation.x = Math.PI;
      arrowDown.position.y = 0.25;
      group.add(arrowDown);
    } else if (kind === 'dash_chevron') {
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5 - i * 0.2, 0.08, 8, 24), holoMat);
        ring.position.z = i * 1.4;
        group.add(ring);
      }
    } else if (kind === 'attack_target') {
      const targetRing = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), wireMat);
      group.add(targetRing);
      const aura = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.09, 8, 24), holoMat);
      group.add(aura);
    }

    group.position.set(x, y, z);
    this.scene.add(group);
    this.tutorialGuides.push(group);
  }

  private buildTutorialTrack() {
    // Full solid 275m safe sky-academy deck (zero bottomless fall hazards in 30s Tutorial)
    this.createPlatform(0, 0, 120, 9.2, 2, 285, false, false);

    // Step 1: Lane Shifting Hologram Guides
    this.spawnTutorialHologramGuide(2.6, 1.35, 18, 0x38bdf8, 'lane_left');
    this.spawnCoinLine(2.6, 1.0, 16, 4);
    this.spawnTutorialHologramGuide(-2.6, 1.35, 32, 0x38bdf8, 'lane_right');
    this.spawnCoinLine(-2.6, 1.0, 30, 4);

    // Step 2: Jump / Double Jump Arch over rotating blade
    this.spawnTutorialHologramGuide(0, 1.6, 50, 0x22d3ee, 'jump_arch');
    this.spawnRotatingBlade(0, 1.05, 56);
    this.spawnCoinArc(0, 1.4, 52, 4);

    // Step 3: Tactical Slide Guide before Laser Beam
    this.spawnTutorialHologramGuide(0, 1.1, 78, 0xfbbf24, 'slide_gate');
    this.spawnLaserGrid(0, 1.45, 86);
    this.spawnCoinLine(0, 0.55, 83, 4);

    // Step 4: Rift Dash Tunnel -> Sky-Rail Grind
    this.spawnEnergyOrb(0, 1.2, 102);
    this.spawnTutorialHologramGuide(0, 1.7, 108, 0x38bdf8, 'dash_chevron');
    this.spawnRiftGate(0, 1.8, 117);
    this.spawnSkyRail(0, 1.35, 126, 18, 0xfacc15);

    // Step 5: Thermal Updraft Hover-Glide Section (with safe safety deck beneath)
    this.spawnGlideSection(152, 26, true);

    // Step 6: Sword Slash Target + 2x-5x Rift Orb Preview + Finish Portal
    this.spawnTutorialHologramGuide(0, 1.45, 194, 0xf43f5e, 'attack_target');
    this.spawnSweeperDrone(0, 1.35, 202, 0.9, 1.6);
    this.spawnPowerUp(0, 1.35, 214, 'powerup_multiplier');
    this.spawnCrystal(0, 1.45, 224);

    // Finish Portal
    this.createFinishPortal(0, 1.5, 238);
    this.portalSpawned = true;
    this.nextSpawnZ = 999;
  }

  private nextRand(): number {
    this.levelRngState = (Math.imul(1664525, this.levelRngState) + 1013904223) >>> 0;
    return this.levelRngState / 4294967296;
  }

  /**
   * Dynamic obstacle & platform spawner called every frame in the game loop.
   * Scales obstacle frequency every 500m AND applies adaptive difficulty from recent runs.
   */
  public streamWorldAhead(heroZ: number) {
    if (!this.activeLevelConfig || this.activeLevelConfig.id === 0) return;

    const levelConfig = this.activeLevelConfig;
    const isEndless = levelConfig.id === ENDLESS_LEVEL_ID;
    const isBossRush = levelConfig.id === BOSS_RUSH_LEVEL_ID;
    const isEliteBossStage =
      levelConfig.id === ELITE_BOSS_LEVEL_ID || levelConfig.id === DAILY_RAID_LEVEL_ID;
    const isCampaignBossStage = !isEndless && !isBossRush && !isEliteBossStage && isBossLevel(levelConfig.id);
    const totalLength = levelConfig.trackLength;
    const lookaheadZ = heroZ + 170;
    const lanes: (-2.6 | 0 | 2.6)[] = [-2.6, 0, 2.6];

    // If Campaign boss was defeated, spawn the Finish Portal right ahead
    if (
      isCampaignBossStage &&
      this.boss &&
      !this.boss.state.active &&
      !this.portalSpawned
    ) {
      this.portalSpawned = true;
      const portalZ = Math.max(heroZ + 22, this.nextSpawnZ - 10);
      this.createPlatform(0, 0, portalZ, 9.2, 2, 42, false, false);
      this.createFinishPortal(0, 1.5, portalZ + 10);
      this.nextSpawnZ = portalZ + 42;
      return;
    }

    while (this.nextSpawnZ < lookaheadZ) {
      // Dedicated wide continuous boss pursuit deck during Boss Rush, Elite Boss, or active Boss Fight
      if (isBossRush || isEliteBossStage || (this.boss && this.boss.state.active)) {
        const segLen = 28;
        const isRedGlassTile = isBossRush && this.spawnCounter % 4 === 3;
        this.createPlatform(0, 0, this.nextSpawnZ + segLen / 2, isRedGlassTile ? 8.4 : 9.2, 2, segLen, isRedGlassTile, false);
        this.spawnCounter++;
        const pickupLane = lanes[this.spawnCounter % lanes.length];
        if (this.spawnCounter % 2 === 0) {
          this.spawnEnergyOrb(pickupLane, 1.35, this.nextSpawnZ + 8);
          this.spawnCoinLine(pickupLane, 1.0, this.nextSpawnZ + 12, 3);
        } else {
          this.spawnCrystal(pickupLane, 1.45, this.nextSpawnZ + 14);
        }
        if (this.spawnCounter % 5 === 0) {
          this.spawnPowerUp(0, 1.4, this.nextSpawnZ + 20, 'powerup_shield');
        }
        this.nextSpawnZ += segLen;
        continue;
      }

      // Check if Adventure level reached its finish portal / boss encounter
      if (!isEndless && !isBossRush && this.nextSpawnZ >= totalLength - 45) {
        if (isCampaignBossStage) {
          if (!this.boss) {
            const arenaRunwayLen = 44;
            this.createPlatform(
              0,
              0,
              this.nextSpawnZ + arenaRunwayLen / 2,
              9.2,
              2,
              arenaRunwayLen,
              false,
              false
            );
            this.spawnEnergyOrb(0, 1.35, this.nextSpawnZ + 6);
            this.spawnBoss(0, 3, Math.max(heroZ + 18, this.nextSpawnZ + 18), levelConfig.id, 1);
            soundManager.playBossSpawn();
            this.nextSpawnZ += arenaRunwayLen;
            continue;
          }
          break;
        } else if (!this.portalSpawned) {
          this.portalSpawned = true;
          const endLen = 36;
          this.createPlatform(0, 0, this.nextSpawnZ + endLen / 2, 8.6, 2, endLen, false);
          this.createFinishPortal(0, 1.5, this.nextSpawnZ + endLen - 8);
          this.nextSpawnZ = totalLength + 100;
          break;
        }
        break;
      }

      // --- Dynamic Distance-Based + Adaptive Difficulty + Campaign Stage Scaling ---
      const distanceMeters = Math.max(0, this.nextSpawnZ);
      const levelId = levelConfig.id;
      const isEasyLevel = !isEndless && levelId >= 1 && levelId <= 5;

      const campaignTierBoost = isEasyLevel
        ? 0
        : !isEndless && levelId >= 6
        ? (levelId - 5) * 0.95 + 3.2
        : 0;
      const tierSteps = Math.floor(distanceMeters / 360) + campaignTierBoost;
      const diffTuning = getDifficultyTuning(this.difficultyMode);
      const adaptiveMult = this.adaptiveDensityFactor * diffTuning.densityMult;
      const obstacleFrequency = isEasyLevel
        ? 0
        : Math.min(1.0, (0.9 + tierSteps * 0.15) * adaptiveMult);
      const extraObstacleChance = isEasyLevel
        ? 0
        : Math.min(0.98, (0.76 + tierSteps * 0.18) * adaptiveMult);
      const baseSegmentLen = isEasyLevel
        ? Math.max(18.0, 25.0 - (diffTuning.densityMult - 1) * 6.5)
        : Math.max(9.6, 16.5 - tierSteps * 1.8 - (adaptiveMult - 1) * 3.8);
      const segmentLen = baseSegmentLen + this.nextRand() * 3.2;

      // Stage 1 Mid-Track Event: Turbo Hyper-Surge Gauntlet (32% track / every 210m in Endless - Disabled on easy levels 1-5)
      const triggerAdventureTurbo =
        !isEasyLevel &&
        !isEndless &&
        !this.turboGauntletSpawned &&
        totalLength > 210 &&
        this.nextSpawnZ >= totalLength * 0.32 &&
        this.nextSpawnZ < totalLength - 85;
      const triggerEndlessTurbo = isEndless && this.nextSpawnZ >= this.nextEndlessTurboZ;

      if (triggerAdventureTurbo || triggerEndlessTurbo) {
        if (triggerAdventureTurbo) {
          this.turboGauntletSpawned = true;
        } else {
          this.nextEndlessTurboZ += 210;
        }
        this.pendingWorldAlert = {
          title: '⚡ TURBO GAUNTLET · SURGE RINGS & PISTONS!',
          tone: 'amber',
          id: Math.round(performance.now()) + this.spawnCounter + 1,
        };
        const turboLen = 38;
        this.createPlatform(0, 0, this.nextSpawnZ + turboLen / 2, 8.6, 2, turboLen, false, false);
        this.spawnCounter++;
        this.spawnSpeedPad(0, 0.05, this.nextSpawnZ + 4);
        this.spawnSurgeRing(0, 1.5, this.nextSpawnZ + 11);
        this.spawnCrusherPiston(-2.6, this.nextSpawnZ + 19, 2.75 + tierSteps * 0.2);
        this.spawnCrusherPiston(2.6, this.nextSpawnZ + 19, 2.75 + tierSteps * 0.2);
        this.spawnJumpPad(0, 0.05, this.nextSpawnZ + 22);
        this.spawnSurgeRing(0, 3.6, this.nextSpawnZ + 28);
        this.spawnPulseBarrier(0, 1.2, this.nextSpawnZ + 32, 3.2);
        this.spawnCrystal(0, 1.6, this.nextSpawnZ + 35);
        this.nextSpawnZ += turboLen + 2.4;
        continue;
      }

      // Stage 2 Mid-Track Climax Event: Elite Sentinel Ambush Wave (66% track / every 320m in Endless - Disabled on easy levels 1-5)
      const triggerAdventureAmbush =
        !isEasyLevel &&
        !isEndless &&
        !this.ambushSpawned &&
        totalLength > 190 &&
        this.nextSpawnZ >= totalLength * 0.66 &&
        this.nextSpawnZ < totalLength - 65;
      const triggerEndlessAmbush = isEndless && this.nextSpawnZ >= this.nextEndlessAmbushZ;

      if (triggerAdventureAmbush || triggerEndlessAmbush) {
        if (triggerAdventureAmbush) {
          this.ambushSpawned = true;
        } else {
          this.nextEndlessAmbushZ += 320;
        }
        this.pendingWorldAlert = {
          title: '⚠ ELITE AMBUSH · PISTONS, MINES & DRONES!',
          tone: 'rose',
          id: Math.round(performance.now()) + this.spawnCounter + 2,
        };
        const ambushLen = 40;
        this.createPlatform(0, 0, this.nextSpawnZ + ambushLen / 2, 8.6, 2, ambushLen, false, false);
        this.spawnCounter++;
        this.spawnSweeperDrone(-1.3, 1.35, this.nextSpawnZ + 8, 2.6, 2.8 + tierSteps * 0.25);
        this.spawnShockRing(0, 1.38, this.nextSpawnZ + 15, 2.4, 2.45 + tierSteps * 0.2);
        this.spawnCrusherPiston(0, this.nextSpawnZ + 21, 2.9 + tierSteps * 0.22);
        this.spawnPlasmaMine(-2.6, 1.35, this.nextSpawnZ + 23, 2.7);
        this.spawnPulseBarrier(2.6, 1.2, this.nextSpawnZ + 24, 3.3);
        this.spawnSweeperDrone(1.3, 1.35, this.nextSpawnZ + 30, 2.6, 3.1 + tierSteps * 0.25);
        this.spawnRiftGate(0, 1.8, this.nextSpawnZ + 36);
        this.spawnEnergyOrb(0, 1.35, this.nextSpawnZ + 12);
        this.spawnCrystal(0, 1.55, this.nextSpawnZ + 32);
        this.spawnCoinArc(0, 1.2, this.nextSpawnZ + 27, 4);
        this.nextSpawnZ += ambushLen + 2.5;
        continue;
      }

      this.spawnCounter++;

      if (isEasyLevel) {
        // First 5 Levels: Easy, wide & safe — glossy Red Glass every 3rd segment (shatters cleanly behind runner) + ONLY coins, diamonds, and magnet!
        const easySegLen = 25;
        if (this.spawnCounter % 3 === 0) {
          this.createPlatform(0, 0, this.nextSpawnZ + 5.5, 9.0, 2, 11, false, false);
          this.createPlatform(0, 0, this.nextSpawnZ + 18, 9.0, 2, 14, true, false);
        } else {
          this.createPlatform(0, 0, this.nextSpawnZ + easySegLen / 2, 9.0, 2, easySegLen, false, false);
        }
        const lane = lanes[this.spawnCounter % lanes.length];
        const altLane = lanes[(this.spawnCounter + 1) % lanes.length];
        const thirdLane = lanes[(this.spawnCounter + 2) % lanes.length];

        this.spawnCoinLine(lane, 1.0, this.nextSpawnZ + 3.5, 7);
        if (this.spawnCounter % 2 === 0) {
          this.spawnCoinArc(altLane, 1.15, this.nextSpawnZ + 12, 4);
        } else {
          this.spawnCoinLine(altLane, 1.0, this.nextSpawnZ + 11, 5);
        }
        // Diamonds (crystals) along safe alternating lanes
        this.spawnCrystal(thirdLane, 1.45, this.nextSpawnZ + 9);
        if (this.spawnCounter % 2 === 1) {
          this.spawnCrystal(lane, 1.45, this.nextSpawnZ + 20.5);
        }
        // Magnet power-up only (no shield, no multiplier, no extra hazards)
        if (this.spawnCounter % 2 === 0) {
          this.spawnPowerUp(altLane, 1.38, this.nextSpawnZ + 16, 'powerup_magnet');
        }
        this.nextSpawnZ += easySegLen;
        continue;
      }

      // Signature Magnetic Sky-Rail Grind Bridge across Floating Island Gaps (Stage 2+ & Endless)
      if (!isEasyLevel && this.spawnCounter % 7 === 3) {
        const mainLane = lanes[this.spawnCounter % lanes.length];
        const twinLane = lanes[(this.spawnCounter + 1) % lanes.length];
        const entryDeckLen = 8.5;
        const railLen = 21.5;
        const exitDeckLen = 8.0;
        const gapSpan = 35.5;

        // Entry floating island launch deck
        this.createPlatform(0, 0, this.nextSpawnZ + entryDeckLen * 0.5, 8.2, 2, entryDeckLen, false, false);
        // Primary boosted Magnetic Sky-Rail bridging the open sky chasm
        this.spawnSkyRail(mainLane, 1.45, this.nextSpawnZ + 6.5, railLen, 0xfacc15, true);
        // Secondary elevated magnetic rail on alternating lane for skill risk/reward
        if (levelId >= 3 || isEndless) {
          this.spawnSkyRail(twinLane, 2.0, this.nextSpawnZ + 7.5, railLen - 2.0, 0x22d3ee, true);
        }
        // Safe exit island deck with arrival speed pad & crystals
        this.createPlatform(0, 0, this.nextSpawnZ + gapSpan - exitDeckLen * 0.5, 8.2, 2, exitDeckLen, false, false);
        this.spawnSpeedPad(0, 0.05, this.nextSpawnZ + gapSpan - exitDeckLen + 2.4);
        this.spawnCoinArc(0, 1.15, this.nextSpawnZ + gapSpan - 2.5, 3);
        this.nextSpawnZ += gapSpan + 2.0;
        continue;
      }

      // Signature Grapple-Hook Swing Chasm across broken sky islands (Stage 2+ & Endless)
      if (!isEasyLevel && this.spawnCounter % 9 === 2) {
        const entryDeckLen = 9.0;
        const swingGap = 24.0;
        const exitDeckLen = 9.0;
        this.createPlatform(0, 0, this.nextSpawnZ + entryDeckLen * 0.5, 8.2, 2, entryDeckLen, false, false);
        this.spawnGrappleAnchor(0, 6.4, this.nextSpawnZ + entryDeckLen + swingGap * 0.5);
        this.spawnCoinArc(0, 3.2, this.nextSpawnZ + entryDeckLen + swingGap * 0.5, 5);
        this.createPlatform(0, 0, this.nextSpawnZ + entryDeckLen + swingGap + exitDeckLen * 0.5, 8.4, 2, exitDeckLen, false, false);
        this.spawnSpeedPad(0, 0.05, this.nextSpawnZ + entryDeckLen + swingGap + 2.5);
        this.nextSpawnZ += entryDeckLen + swingGap + exitDeckLen + 1.5;
        continue;
      }

      // Signature Hover-Glide Thermal Chasm Section (Level 6+ & Endless)
      if (!isEasyLevel && this.spawnCounter % 9 === 5) {
        const glideSpan = 30;
        this.createPlatform(0, 0, this.nextSpawnZ + 4, 8.2, 2, 8, false, false);
        this.spawnGlideSection(this.nextSpawnZ + 6.5, glideSpan - 6.5, false);
        this.spawnSpeedGateRing(0, 2.35, this.nextSpawnZ + glideSpan * 0.52, 0x34d399);
        this.nextSpawnZ += glideSpan + 1.5;
        continue;
      }

      // Signature Holographic Wall-Run Canyon Section with Timed Speed-Gate Ring
      if (!isEasyLevel && this.spawnCounter % 8 === 4 && this.nextSpawnZ >= 120) {
        const side: -1 | 1 = this.spawnCounter % 16 === 4 ? -1 : 1;
        const wallLen = 22;
        const segLen = 28;
        this.createPlatform(side * -1.4, 0, this.nextSpawnZ + segLen * 0.5, 4.8, 2, segLen, false, false);
        this.spawnWallRunSegment(side, this.nextSpawnZ + 3, wallLen);
        this.spawnSpeedGateRing(side * 2.55, 2.15, this.nextSpawnZ + 14.5, 0x22d3ee);
        this.spawnCoinLine(side * 2.85, 2.1, this.nextSpawnZ + 6, 5);
        this.nextSpawnZ += segLen + 1.5;
        continue;
      }

      // Signature Gravity-Flip Inverted Sky Tunnel Section (Stage 2+ & Endless)
      if (!isEasyLevel && this.spawnCounter % 11 === 7 && this.nextSpawnZ >= 140) {
        const entryLen = 8.0;
        const tunnelLen = 28.0;
        const exitLen = 8.0;
        this.createPlatform(0, 0, this.nextSpawnZ + entryLen * 0.5, 8.2, 2, entryLen, false, false);
        this.spawnGravityTunnel(this.nextSpawnZ + entryLen, tunnelLen);
        this.spawnCoinLine(0, 5.4, this.nextSpawnZ + entryLen + 4, 7);
        this.createPlatform(0, 0, this.nextSpawnZ + entryLen + tunnelLen + exitLen * 0.5, 8.4, 2, exitLen, false, false);
        this.spawnSpeedPad(0, 0.05, this.nextSpawnZ + entryLen + tunnelLen + 2.5);
        this.nextSpawnZ += entryLen + tunnelLen + exitLen + 1.5;
        continue;
      }

      // Signature Hover-Bike Turbo Highway Transformation Segment (Stage 2+ & Endless)
      if (!isEasyLevel && this.spawnCounter % 13 === 9 && this.nextSpawnZ >= 160) {
        const bikeLen = 40.0;
        this.createPlatform(0, 0, this.nextSpawnZ + bikeLen * 0.5, 9.2, 2, bikeLen, false, false);
        this.spawnHoverBikeZone(this.nextSpawnZ + 2, bikeLen - 4);
        this.spawnCoinLine(-2.4, 1.0, this.nextSpawnZ + 6, 8);
        this.spawnCoinLine(2.4, 1.0, this.nextSpawnZ + 18, 8);
        this.nextSpawnZ += bikeLen + 2.0;
        continue;
      }

      // Signature Storm Weather Hazard Segment: Lightning Strikes + Crosswind Gusts (Stage 2+ & Endless)
      if (!isEasyLevel && this.spawnCounter % 10 === 6 && this.nextSpawnZ >= 100) {
        const stormLen = 30.0;
        const windDir: -1 | 1 = this.spawnCounter % 20 === 6 ? -1 : 1;
        this.createPlatform(0, 0, this.nextSpawnZ + stormLen * 0.5, 8.8, 2, stormLen, false, false);
        this.spawnWindGustZone(this.nextSpawnZ + 2, stormLen - 4, windDir);
        const strikeLaneA = lanes[this.spawnCounter % lanes.length];
        const strikeLaneB = lanes[(this.spawnCounter + 1) % lanes.length];
        this.spawnLightningStrikeHazard(strikeLaneA, this.nextSpawnZ + 9);
        this.spawnLightningStrikeHazard(strikeLaneB, this.nextSpawnZ + 20);
        this.spawnCoinLine(-windDir * 2.4, 1.1, this.nextSpawnZ + 6, 6);
        this.nextSpawnZ += stormLen + 2.2;
        continue;
      }

      // Signature Portal Rift Gate: Warps Runner into a Bonus Sky Realm (Stage 2+ & Endless)
      if (!isEasyLevel && this.spawnCounter % 12 === 8 && this.nextSpawnZ >= 130) {
        const gateLen = 14.0;
        const gateLane = lanes[this.spawnCounter % lanes.length];
        this.createPlatform(0, 0, this.nextSpawnZ + gateLen * 0.5, 8.8, 2, gateLen, false, false);
        this.spawnPortalRiftGate(gateLane, this.nextSpawnZ + 7.5);
        this.spawnCoinLine(gateLane, 1.05, this.nextSpawnZ + 2.5, 3);
        this.nextSpawnZ += gateLen + 2.0;
        continue;
      }

      // Inter-Island Elevated Energy Ziplines (twin glowing sky cables with launch pylons)
      if (!isEasyLevel && this.spawnCounter % 11 === 5 && this.nextSpawnZ >= 90) {
        const zipSpan = 34.0;
        const startDeckLen = 9.0;
        const endDeckLen = 9.0;
        const zEntry = this.nextSpawnZ + startDeckLen;
        const zExit = zEntry + zipSpan;
        this.createPlatform(0, 0, this.nextSpawnZ + startDeckLen * 0.5, 8.8, 2, startDeckLen, false, false);
        this.createPlatform(0, 0, zExit + endDeckLen * 0.5, 8.8, 2, endDeckLen, false, false);
        // Low glowing recovery bridge below so players always see the thrilling altitude safely
        this.createPlatform(0, -1.8, zEntry + zipSpan * 0.5, 5.4, 0.8, zipSpan + 1.5, false, false);
        const primaryLane = lanes[this.spawnCounter % 2 === 0 ? 0 : 2];
        const secondaryLane = 0;
        this.spawnEnergyZipline(primaryLane, 4.15, zEntry, zExit, 0x22d3ee);
        this.spawnEnergyZipline(secondaryLane, 4.15, zEntry, zExit, 0xe879f9);
        this.spawnJumpPad(primaryLane, 0.08, zEntry - 2.4);
        this.spawnJumpPad(secondaryLane, 0.08, zEntry - 2.4);
        this.spawnCoinLine(primaryLane, 3.35, zEntry + 4, 8);
        this.spawnCoinLine(secondaryLane, 3.35, zEntry + 5, 7);
        this.spawnCrystal(secondaryLane, 3.7, zEntry + zipSpan * 0.5);
        this.nextSpawnZ = zExit + endDeckLen + 2.2;
        continue;
      }

      // Timed Speed-Gate Ring Bonus Lanes on regular segments
      if (!isEasyLevel && this.spawnCounter % 6 === 1 && this.nextSpawnZ >= 90) {
        const gateLane = lanes[this.spawnCounter % lanes.length];
        this.spawnSpeedGateRing(gateLane, 1.55, this.nextSpawnZ + 9, 0xfacc15);
      }

      // Jetpack Boost Rings & Mid-Air Ring Combo Chain
      if (this.spawnCounter % 8 === 3 && this.nextSpawnZ >= 48) {
        const startLane = lanes[this.spawnCounter % lanes.length];
        this.spawnJetpackRingCluster(startLane, this.nextSpawnZ + 6, 3);
      }

      // Original glossy Red Glass Collapsible Skybridge between major obstacle sections (Level 6+ & Endless)
      if (!isEasyLevel && this.spawnCounter % 4 === 2) {
        const redGlassLen = 18;
        this.createPlatform(0, 0, this.nextSpawnZ + redGlassLen / 2, 8.4, 2, redGlassLen, true, false);
        this.spawnCounter++;
        if (this.nextRand() > 0.4) {
          this.spawnSpeedPad(0, 0.05, this.nextSpawnZ + 3);
        }
        this.spawnCrystal(0, 1.5, this.nextSpawnZ + redGlassLen * 0.5);
        this.spawnCoinLine(0, 1.0, this.nextSpawnZ + 5, 4);
        this.nextSpawnZ += redGlassLen + 2.4;
        continue;
      }

      const theme = isEndless
        ? ([
            'sky_bridge',
            'ancient_temple',
            'broken_island',
            'crystal_cave',
            'neon_citadel',
            'volcanic_forge',
            'omega_zenith',
          ][Math.floor(distanceMeters / 500) % 7] as LevelConfig['theme'])
        : levelConfig.theme;

      if (theme === 'broken_island') {
        const isMoving = this.nextRand() > 0.45;
        this.createPlatform(
          0,
          0,
          this.nextSpawnZ + segmentLen / 2,
          8.0,
          2,
          segmentLen,
          false,
          isMoving,
          'x',
          1.85,
          1.6 + tierSteps * 0.16
        );

        const chosenLane = lanes[Math.floor(this.nextRand() * lanes.length)];
        const safeLanes = lanes.filter((l) => l !== chosenLane);
        if (this.spawnCounter % 4 === 0) {
          this.spawnShockRing(chosenLane, 1.38, this.nextSpawnZ + segmentLen * 0.5, 2.2, 2.35 + tierSteps * 0.2);
        } else if (this.spawnCounter % 4 === 2) {
          this.spawnSweeperDrone(chosenLane, 1.35, this.nextSpawnZ + segmentLen * 0.5, 2.4, 2.4 + tierSteps * 0.2);
        } else if (this.nextRand() < obstacleFrequency) {
          this.spawnLaserGrid(chosenLane, 1.4, this.nextSpawnZ + segmentLen * 0.45);
          if (this.nextRand() < extraObstacleChance) {
            this.spawnPlasmaMine(safeLanes[0], 1.35, this.nextSpawnZ + segmentLen * 0.78, 2.4);
          }
        }
        if (this.spawnCounter % 5 === 0) {
          this.spawnSurgeRing(safeLanes[safeLanes.length - 1], 1.45, this.nextSpawnZ + segmentLen * 0.35);
        }
        this.spawnCrystal(safeLanes[0], 1.5, this.nextSpawnZ + segmentLen * 0.5);
        this.spawnCoinArc(safeLanes[safeLanes.length - 1], 1.1, this.nextSpawnZ + 3, 4);
        this.nextSpawnZ += segmentLen + 3.1;
      } else if (theme === 'ancient_temple') {
        const isCollapse = this.nextRand() > 0.44;
        this.createPlatform(0, 0, this.nextSpawnZ + segmentLen / 2, 8.2, 2, segmentLen, isCollapse);

        const bladeLane = lanes[Math.floor(this.nextRand() * lanes.length)];
        const openLanes = lanes.filter((l) => l !== bladeLane);
        const coinLane = openLanes[Math.floor(this.nextRand() * openLanes.length)];

        if (this.spawnCounter % 4 === 0) {
          this.spawnPulseBarrier(bladeLane, 1.15, this.nextSpawnZ + segmentLen * 0.52, 2.95);
        } else if (this.spawnCounter % 4 === 2) {
          this.spawnCrusherPiston(bladeLane, this.nextSpawnZ + segmentLen * 0.5, 2.55 + tierSteps * 0.18);
        } else if (this.nextRand() < obstacleFrequency) {
          this.spawnRotatingBlade(bladeLane, 1.35, this.nextSpawnZ + segmentLen * 0.5);
        }
        if (this.nextRand() < extraObstacleChance) {
          this.spawnSpikedRoller(openLanes[0] === 0 ? 1.4 : 0, 1.25, this.nextSpawnZ + segmentLen * 0.78);
        }

        if (this.nextRand() > 0.45) {
          this.spawnSpeedPad(coinLane, 0.05, this.nextSpawnZ + 3);
        }
        if (this.nextRand() < 0.38 + tierSteps * 0.08) {
          this.spawnRiftGate(0, 1.8, this.nextSpawnZ + segmentLen * 0.88);
          this.spawnEnergyOrb(coinLane, 1.3, this.nextSpawnZ + segmentLen * 0.25);
        }
        this.spawnCoinLine(coinLane, 1.0, this.nextSpawnZ + 5, 4);
        this.nextSpawnZ += segmentLen + 2;
      } else if (theme === 'crystal_cave') {
        this.createPlatform(0, 0, this.nextSpawnZ + segmentLen / 2, 8.2, 2, segmentLen, false);

        const safeLane = lanes[Math.floor(this.nextRand() * lanes.length)];
        const otherLane = lanes.filter((l) => l !== safeLane)[0];
        if (this.spawnCounter % 3 === 1) {
          // Elevated Sky-Bridge path above spiked roller & surge ring reward
          this.spawnJumpPad(safeLane, 0.05, this.nextSpawnZ + 3.2);
          this.createPlatform(safeLane, 2.5, this.nextSpawnZ + segmentLen * 0.62, 2.5, 0.55, segmentLen * 0.55, false, false);
          this.spawnSurgeRing(safeLane, 3.8, this.nextSpawnZ + segmentLen * 0.45);
          this.spawnCrystal(safeLane, 3.85, this.nextSpawnZ + segmentLen * 0.68);
          this.spawnSpikedRoller(0, 1.25, this.nextSpawnZ + segmentLen * 0.55);
        } else {
          if (this.nextRand() < obstacleFrequency) {
            const rollerX = safeLane === 0 ? 2.0 : safeLane === -2.6 ? 1.3 : -1.3;
            this.spawnSpikedRoller(rollerX, 1.25, this.nextSpawnZ + segmentLen * 0.48);
          }
          if (this.spawnCounter % 3 === 2) {
            this.spawnPlasmaMine(otherLane, 1.35, this.nextSpawnZ + segmentLen * 0.66, 2.6);
          } else if (this.nextRand() < extraObstacleChance) {
            this.spawnSweeperDrone(0, 1.35, this.nextSpawnZ + segmentLen * 0.76, 2.4, 2.55 + tierSteps * 0.2);
          }
          this.spawnCrystal(safeLane, 1.5, this.nextSpawnZ + segmentLen * 0.5);
        }
        this.spawnCoinLine(safeLane, 1.0, this.nextSpawnZ + 2, 3);
        this.nextSpawnZ += segmentLen + 2.4;
      } else if (theme === 'neon_citadel') {
        this.createPlatform(0, 0, this.nextSpawnZ + segmentLen / 2, 8.4, 2, segmentLen, false);

        const safeLane = lanes[Math.floor(this.nextRand() * lanes.length)];
        const hazardLanes = lanes.filter((l) => l !== safeLane);

        this.spawnSpeedPad(safeLane, 0.05, this.nextSpawnZ + 3.2);
        this.spawnCoinLine(safeLane, 1.0, this.nextSpawnZ + 6, 4);
        this.spawnPulseBarrier(hazardLanes[0], 1.2, this.nextSpawnZ + segmentLen * 0.45, 3.05);
        if (this.nextRand() < 0.82) {
          this.spawnLaserGrid(hazardLanes[1], 1.4, this.nextSpawnZ + segmentLen * 0.65);
        }
        if (this.spawnCounter % 3 === 0) {
          this.spawnShockRing(0, 1.38, this.nextSpawnZ + segmentLen * 0.78, 2.3, 2.5);
          this.spawnSurgeRing(safeLane, 1.45, this.nextSpawnZ + segmentLen * 0.3);
        } else if (this.spawnCounter % 2 === 0) {
          this.spawnRiftGate(0, 1.8, this.nextSpawnZ + segmentLen * 0.85);
          this.spawnEnergyOrb(safeLane, 1.35, this.nextSpawnZ + segmentLen * 0.25);
        } else {
          this.spawnSweeperDrone(0, 1.35, this.nextSpawnZ + segmentLen * 0.76, 2.5, 2.75);
          this.spawnCrystal(safeLane, 1.5, this.nextSpawnZ + segmentLen * 0.55);
        }

        this.nextSpawnZ += segmentLen + 2.2;
      } else if (theme === 'volcanic_forge') {
        const isCollapse = this.spawnCounter % 2 === 0;
        this.createPlatform(0, 0, this.nextSpawnZ + segmentLen / 2, 8.2, 2, segmentLen, isCollapse);

        const openLane = lanes[Math.floor(this.nextRand() * lanes.length)];
        const dangerLanes = lanes.filter((l) => l !== openLane);

        this.spawnCrusherPiston(dangerLanes[0], this.nextSpawnZ + segmentLen * 0.45, 2.75 + tierSteps * 0.2);
        if (this.nextRand() < 0.78) {
          this.spawnSweeperDrone(dangerLanes[1], 1.35, this.nextSpawnZ + segmentLen * 0.72, 2.5, 2.85);
        }
        if (this.nextRand() > 0.45) {
          this.spawnJumpPad(openLane, 0.05, this.nextSpawnZ + 2.8);
          this.spawnSurgeRing(openLane, 3.25, this.nextSpawnZ + 6.5);
          this.spawnCoinArc(openLane, 1.8, this.nextSpawnZ + 5, 4);
        } else {
          this.spawnCoinLine(openLane, 1.0, this.nextSpawnZ + 4, 4);
        }
        this.spawnCrystal(openLane, 1.5, this.nextSpawnZ + segmentLen * 0.65);

        this.nextSpawnZ += segmentLen + 2.5;
      } else if (theme === 'omega_zenith') {
        const isMoving = this.spawnCounter % 3 === 1;
        this.createPlatform(
          0,
          0,
          this.nextSpawnZ + segmentLen / 2,
          8.2,
          2,
          segmentLen,
          false,
          isMoving,
          'x',
          1.7,
          1.85 + tierSteps * 0.12
        );

        const heroLane = lanes[Math.floor(this.nextRand() * lanes.length)];
        const blocked = lanes.filter((l) => l !== heroLane);

        this.spawnSpeedPad(heroLane, 0.05, this.nextSpawnZ + 2.5);
        this.spawnPulseBarrier(blocked[0], 1.2, this.nextSpawnZ + segmentLen * 0.4, 3.25);
        this.spawnCrusherPiston(blocked[1], this.nextSpawnZ + segmentLen * 0.56, 3.0);
        this.spawnShockRing(0, 1.38, this.nextSpawnZ + segmentLen * 0.72, 2.5, 2.8);
        if (this.spawnCounter % 2 === 1) {
          this.spawnRiftGate(0, 1.8, this.nextSpawnZ + segmentLen * 0.86);
          this.spawnEnergyOrb(heroLane, 1.35, this.nextSpawnZ + segmentLen * 0.22);
        } else {
          this.spawnSurgeRing(heroLane, 1.5, this.nextSpawnZ + segmentLen * 0.35);
        }
        this.spawnCrystal(heroLane, 1.5, this.nextSpawnZ + segmentLen * 0.55);
        this.spawnCoinArc(heroLane, 1.2, this.nextSpawnZ + 4, 4);

        this.nextSpawnZ += segmentLen + 2.8;
      } else {
        // 'sky_bridge': Richer multi-hazard runs with Pistons, Shock Rings, Plasma Mines, Drones & Sky Bridges
        this.createPlatform(0, 0, this.nextSpawnZ + segmentLen / 2, 8.2, 2, segmentLen, false);

        const obsLane = lanes[Math.floor(this.nextRand() * lanes.length)];
        const freeLanes = lanes.filter((l) => l !== obsLane);

        if (this.spawnCounter % 5 === 1) {
          this.spawnCrusherPiston(obsLane, this.nextSpawnZ + segmentLen * 0.48, 2.55 + tierSteps * 0.18);
          this.spawnPlasmaMine(freeLanes[0], 1.35, this.nextSpawnZ + segmentLen * 0.72, 2.4);
          this.spawnCoinLine(freeLanes[freeLanes.length - 1], 1.0, this.nextSpawnZ + 4, 4);
          this.spawnCrystal(freeLanes[freeLanes.length - 1], 1.45, this.nextSpawnZ + segmentLen * 0.65);
        } else if (this.spawnCounter % 5 === 2) {
          this.spawnShockRing(0, 1.38, this.nextSpawnZ + segmentLen * 0.5, 2.4, 2.35 + tierSteps * 0.18);
          this.spawnSurgeRing(freeLanes[0], 1.45, this.nextSpawnZ + segmentLen * 0.25);
          this.spawnCoinLine(freeLanes[0], 1.0, this.nextSpawnZ + 4, 4);
          this.spawnCrystal(freeLanes[freeLanes.length - 1], 1.45, this.nextSpawnZ + segmentLen * 0.65);
        } else if (this.spawnCounter % 5 === 3) {
          this.spawnJumpPad(freeLanes[0], 0.05, this.nextSpawnZ + 3.2);
          this.createPlatform(freeLanes[0], 2.4, this.nextSpawnZ + segmentLen * 0.62, 2.6, 0.55, segmentLen * 0.52, false, false);
          this.spawnSurgeRing(freeLanes[0], 3.7, this.nextSpawnZ + segmentLen * 0.48);
          this.spawnCrystal(freeLanes[0], 3.75, this.nextSpawnZ + segmentLen * 0.7);
          this.spawnPulseBarrier(obsLane, 1.2, this.nextSpawnZ + segmentLen * 0.45, 2.95);
          this.spawnRotatingBlade(freeLanes[freeLanes.length - 1], 1.35, this.nextSpawnZ + segmentLen * 0.7);
        } else if (this.nextRand() < obstacleFrequency) {
          this.spawnRotatingBlade(obsLane, 1.35, this.nextSpawnZ + segmentLen * 0.45);
          if (this.nextRand() < extraObstacleChance) {
            this.spawnLaserGrid(freeLanes[0], 1.4, this.nextSpawnZ + segmentLen * 0.78);
          }
          if (this.spawnCounter % 2 === 0) {
            this.spawnRiftGate(0, 1.8, this.nextSpawnZ + segmentLen * 0.9);
            this.spawnEnergyOrb(freeLanes[freeLanes.length - 1], 1.35, this.nextSpawnZ + segmentLen * 0.25);
          }
          this.spawnCoinLine(freeLanes[0], 1.0, this.nextSpawnZ + 4, 4);
          this.spawnCrystal(freeLanes[freeLanes.length - 1], 1.45, this.nextSpawnZ + segmentLen * 0.55);
        } else {
          this.spawnSweeperDrone(0, 1.35, this.nextSpawnZ + segmentLen * 0.5, 2.4, 2.4);
          this.spawnCoinArc(0, 1.0, this.nextSpawnZ + 4, 4);
          this.spawnCrystal(0, 1.45, this.nextSpawnZ + segmentLen * 0.6);
        }

        this.nextSpawnZ += segmentLen + 2;
      }

      // Periodically spawn a Power-Up Orb (Magnet / Shield / 2x-5x Rift Orb) on safe lanes
      if (this.spawnCounter % 3 === 0) {
        const powerTypes: Array<'powerup_magnet' | 'powerup_shield' | 'powerup_multiplier'> = [
          'powerup_multiplier',
          'powerup_magnet',
          'powerup_shield',
        ];
        const chosenPower = powerTypes[Math.floor(this.spawnCounter / 3) % powerTypes.length];
        const pLane = lanes[this.spawnCounter % lanes.length];
        this.spawnPowerUp(pLane, 1.4, this.nextSpawnZ - 4, chosenPower);
      }
    }
  }

  // Clean up passed geometry behind camera to keep memory flat in Endless runs
  private cleanupBehind(heroZ: number) {
    const cutoffZ = heroZ - 40;

    if (this.platforms.length > 16) {
      this.platforms = this.platforms.filter((p) => {
        if (p.zEnd < cutoffZ) {
          this.scene.remove(p.mesh);
          this.disposeObject3D(p.mesh);
          return false;
        }
        return true;
      });
    }

    if (this.obstacles.length > 20) {
      this.obstacles = this.obstacles.filter((o) => {
        if (o.z < cutoffZ) {
          this.scene.remove(o.mesh);
          this.disposeObject3D(o.mesh);
          return false;
        }
        return true;
      });
    }

    if (this.collectibles.length > 35) {
      this.collectibles = this.collectibles.filter((c) => {
        if (c.collected || c.pos.z < cutoffZ) {
          this.scene.remove(c.mesh);
          this.disposeObject3D(c.mesh);
          return false;
        }
        return true;
      });
    }

    if (this.skyRails.length > 8) {
      this.skyRails = this.skyRails.filter((r) => {
        if (r.zEnd < cutoffZ) {
          this.scene.remove(r.mesh);
          this.disposeObject3D(r.mesh);
          return false;
        }
        return true;
      });
    }

    if (this.glideZones.length > 6) {
      this.glideZones = this.glideZones.filter((g) => {
        if (g.zEnd < cutoffZ) {
          this.scene.remove(g.mesh);
          this.disposeObject3D(g.mesh);
          return false;
        }
        return true;
      });
    }

    if (this.wallRuns.length > 6) {
      this.wallRuns = this.wallRuns.filter((w) => {
        if (w.zEnd < cutoffZ) {
          this.scene.remove(w.mesh);
          this.disposeObject3D(w.mesh);
          return false;
        }
        return true;
      });
    }

    if (this.grappleAnchors.length > 6) {
      this.grappleAnchors = this.grappleAnchors.filter((ga) => {
        if (ga.z < cutoffZ) {
          this.scene.remove(ga.mesh);
          this.disposeObject3D(ga.mesh);
          return false;
        }
        return true;
      });
    }

    if (this.speedGates.length > 10) {
      this.speedGates = this.speedGates.filter((g) => {
        if (g.z < cutoffZ) {
          this.scene.remove(g.mesh);
          this.disposeObject3D(g.mesh);
          return false;
        }
        return true;
      });
    }

    if (this.portalGates.length > 6) {
      this.portalGates = this.portalGates.filter((pg) => {
        if (pg.z < cutoffZ) {
          this.scene.remove(pg.mesh);
          this.disposeObject3D(pg.mesh);
          return false;
        }
        return true;
      });
    }

    if (this.energyZiplines.length > 8) {
      this.energyZiplines = this.energyZiplines.filter((ez) => {
        if (ez.zEnd < cutoffZ) {
          this.scene.remove(ez.mesh);
          this.disposeObject3D(ez.mesh);
          return false;
        }
        return true;
      });
    }

    if (this.jetpackRings.length > 18) {
      this.jetpackRings = this.jetpackRings.filter((jr) => {
        if (jr.z < cutoffZ) {
          this.scene.remove(jr.mesh);
          this.disposeObject3D(jr.mesh);
          return false;
        }
        return true;
      });
    }
  }

  // --- Platform Creation with 3-Lane Visual Markings ---
  public createPlatform(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    isCollapsible: boolean = false,
    isMoving: boolean = false,
    moveAxis: 'x' | 'y' = 'x',
    moveRange: number = 3,
    moveSpeed: number = 1.5
  ) {
    const group = new THREE.Group();

    const topMesh = new THREE.Mesh(
      this.unitBoxGeo,
      isCollapsible ? this.redGlassPlatformMaterial : this.stoneMaterial
    );
    topMesh.scale.set(w, 0.4, d);
    topMesh.position.y = y;
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    group.add(topMesh);

    if (isCollapsible) {
      // High-tech glossy Red Glass neon curbs + cross-panel divider bars + center spine beam
      const leftCurb = new THREE.Mesh(this.unitBoxGeo, this.redGlassCurbMaterial);
      leftCurb.scale.set(0.34, 0.3, d);
      leftCurb.position.set(-w / 2 + 0.17, y + 0.22, 0);
      group.add(leftCurb);

      const rightCurb = new THREE.Mesh(this.unitBoxGeo, this.redGlassCurbMaterial);
      rightCurb.scale.set(0.34, 0.3, d);
      rightCurb.position.set(w / 2 - 0.17, y + 0.22, 0);
      group.add(rightCurb);

      // Front & back glowing end-cap bars so Red Glass segments pop crisply against stone
      const frontCap = new THREE.Mesh(this.unitBoxGeo, this.redGlassCurbMaterial);
      frontCap.scale.set(w, 0.24, 0.3);
      frontCap.position.set(0, y + 0.18, -d / 2 + 0.15);
      group.add(frontCap);

      const backCap = new THREE.Mesh(this.unitBoxGeo, this.redGlassCurbMaterial);
      backCap.scale.set(w, 0.24, 0.3);
      backCap.position.set(0, y + 0.18, d / 2 - 0.15);
      group.add(backCap);

      // Center longitudinal glass spine divider
      const spineBar = new THREE.Mesh(this.unitBoxGeo, this.redGlassCurbMaterial);
      spineBar.scale.set(0.16, 0.12, d - 0.2);
      spineBar.position.set(0, y + 0.18, 0);
      group.add(spineBar);

      // Crisp transverse glass panel divider bars every ~3.5m
      const panelCount = Math.max(2, Math.round(d / 3.5));
      for (let i = 1; i < panelCount; i++) {
        const zOff = -d / 2 + (d * i) / panelCount;
        const crossBar = new THREE.Mesh(this.unitBoxGeo, this.redGlassCurbMaterial);
        crossBar.scale.set(w - 0.25, 0.12, 0.18);
        crossBar.position.set(0, y + 0.18, zOff);
        group.add(crossBar);
      }

      // Subtle glowing inner glass frame beneath slab
      const gridMesh = new THREE.Mesh(this.unitBoxGeo, this.redGlassGridMaterial);
      gridMesh.scale.set(w * 0.94, 0.36, d * 0.98);
      gridMesh.position.set(0, y - 0.02, 0);
      group.add(gridMesh);
    } else {
      const leftCurb = new THREE.Mesh(this.unitBoxGeo, this.curbMaterial);
      leftCurb.scale.set(0.3, 0.25, d);
      leftCurb.position.set(-w / 2 + 0.15, y + 0.2, 0);
      group.add(leftCurb);

      const rightCurb = new THREE.Mesh(this.unitBoxGeo, this.curbMaterial);
      rightCurb.scale.set(0.3, 0.25, d);
      rightCurb.position.set(w / 2 - 0.15, y + 0.2, 0);
      group.add(rightCurb);

      const leftLine = new THREE.Mesh(this.unitPlaneGeo, this.laneMarkerMaterial);
      leftLine.scale.set(0.12, 1, d);
      leftLine.position.set(-1.3, y + 0.21, 0);
      group.add(leftLine);

      const rightLine = new THREE.Mesh(this.unitPlaneGeo, this.laneMarkerMaterial);
      rightLine.scale.set(0.12, 1, d);
      rightLine.position.set(1.3, y + 0.21, 0);
      group.add(rightLine);
    }

    const baseMesh = new THREE.Mesh(this.unitConeGeo, isCollapsible ? this.hazardMaterial : this.stoneMaterial);
    baseMesh.scale.set(isCollapsible ? w * 0.78 : w, h, isCollapsible ? w * 0.78 : w);
    baseMesh.position.set(0, y - h * 1.5, 0);
    group.add(baseMesh);

    group.position.set(x, 0, z);
    this.scene.add(group);

    const halfW = w / 2;
    const halfD = d / 2;
    const box = new THREE.Box3(
      new THREE.Vector3(x - halfW, y - 0.5, z - halfD),
      new THREE.Vector3(x + halfW, y + 0.25, z + halfD)
    );

    this.platforms.push({
      zCenter: z,
      zEnd: z + halfD,
      box,
      mesh: group,
      isCollapsible,
      collapseTimer: 0,
      isCollapsed: false,
      isMoving: Boolean(isMoving),
      moveAxis,
      moveRange,
      moveSpeed,
      initialPos: new THREE.Vector3(x, y, z),
    });
  }

  public createCircularPlatform(x: number, y: number, z: number, radius: number) {
    const group = new THREE.Group();

    const slabGeo = new THREE.CylinderGeometry(radius, radius, 1.2, 32);
    const slabMesh = new THREE.Mesh(slabGeo, this.templeMaterial);
    slabMesh.position.y = y - 0.4;
    slabMesh.receiveShadow = true;
    group.add(slabMesh);

    const ringGeo = new THREE.TorusGeometry(radius * 0.88, 0.4, 8, 32);
    ringGeo.rotateX(Math.PI / 2);
    const ringMesh = new THREE.Mesh(ringGeo, this.stoneMaterial);
    ringMesh.position.y = y + 0.05;
    group.add(ringMesh);

    group.position.set(x, y, z);
    this.scene.add(group);

    const box = new THREE.Box3(
      new THREE.Vector3(x - radius, y - 0.6, z - radius),
      new THREE.Vector3(x + radius, y + 0.25, z + radius)
    );

    this.platforms.push({
      zCenter: z,
      zEnd: z + radius,
      box,
      mesh: group,
      isCollapsible: false,
      isCollapsed: false,
      isMoving: false,
      initialPos: new THREE.Vector3(x, y, z),
    });
  }

  // --- Collectibles ---
  public spawnCoinLine(x: number, y: number, startZ: number, count: number) {
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.coinGeo, this.coinMaterial);
      const z = startZ + i * 2.2;
      mesh.position.set(x, y, z);
      this.scene.add(mesh);

      this.collectibles.push({
        id: `coin_line_${this.spawnCounter}_${startZ}_${i}`,
        type: 'coin',
        mesh,
        pos: new THREE.Vector3(x, y, z),
        collected: false,
        value: 10,
      });
    }
  }

  public spawnCoinArc(x: number, y: number, startZ: number, count: number) {
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.coinGeo, this.coinMaterial);
      const z = startZ + i * 2.2;
      const arcY = y + Math.sin((i / Math.max(1, count - 1)) * Math.PI) * 1.15;
      mesh.position.set(x, arcY, z);
      this.scene.add(mesh);

      this.collectibles.push({
        id: `coin_arc_${this.spawnCounter}_${startZ}_${i}`,
        type: 'coin',
        mesh,
        pos: new THREE.Vector3(x, arcY, z),
        collected: false,
        value: 10,
      });
    }
  }

  public spawnCrystal(x: number, y: number, z: number) {
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(this.crystalGeo, this.crystalMaterial);
    group.add(mesh);

    const coreMesh = new THREE.Mesh(this.crystalCoreGeo, this.crystalCoreMat);
    group.add(coreMesh);

    group.position.set(x, y, z);
    this.scene.add(group);

    this.collectibles.push({
      id: `cryst_${this.spawnCounter}_${z}`,
      type: 'crystal',
      mesh: group,
      pos: new THREE.Vector3(x, y, z),
      collected: false,
      value: 50,
    });
  }

  public spawnEnergyOrb(x: number, y: number, z: number) {
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(this.orbGeo, this.energyOrbMaterial);
    group.add(mesh);
    group.position.set(x, y, z);
    this.scene.add(group);

    this.collectibles.push({
      id: `energy_${this.spawnCounter}_${z}`,
      type: 'energy',
      mesh: group,
      pos: new THREE.Vector3(x, y, z),
      collected: false,
      value: 30,
    });
  }

  public spawnPowerUp(
    x: number,
    y: number,
    z: number,
    type: 'powerup_magnet' | 'powerup_shield' | 'powerup_multiplier'
  ) {
    const group = new THREE.Group();
    const mat =
      type === 'powerup_magnet'
        ? this.magnetPowerMaterial
        : type === 'powerup_shield'
        ? this.shieldPowerMaterial
        : this.multiplierPowerMaterial;

    const core = new THREE.Mesh(this.orbGeo, mat);
    const ring = new THREE.Mesh(this.powerRingGeo, mat);
    ring.rotation.x = Math.PI / 3;
    group.add(core);
    group.add(ring);

    group.position.set(x, y, z);
    this.scene.add(group);

    this.collectibles.push({
      id: `${type}_${this.spawnCounter}_${z}`,
      type,
      mesh: group,
      pos: new THREE.Vector3(x, y, z),
      collected: false,
      value: 1,
    });
  }

  public spawnWallRunSegment(side: -1 | 1, zStart: number, length: number) {
    const group = new THREE.Group();
    const xWall = side * 3.85;
    const zEnd = zStart + length;
    const midZ = zStart + length * 0.5;
    const wallHeight = 4.2;

    const panelGeo = new THREE.BoxGeometry(0.28, wallHeight, length);
    const panelMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: side === -1 ? 0x06b6d4 : 0xa855f7,
      emissiveIntensity: 0.72,
      roughness: 0.2,
      metalness: 0.75,
      transparent: true,
      opacity: 0.86,
    });
    const wallMesh = new THREE.Mesh(panelGeo, panelMat);
    wallMesh.position.y = wallHeight * 0.5 + 0.1;
    group.add(wallMesh);

    const railGeo = new THREE.BoxGeometry(0.36, 0.16, length + 0.4);
    const railMat = new THREE.MeshBasicMaterial({
      color: side === -1 ? 0x67e8f9 : 0xe879f9,
    });
    const topRail = new THREE.Mesh(railGeo, railMat);
    topRail.position.y = wallHeight + 0.18;
    const botRail = new THREE.Mesh(railGeo, railMat);
    botRail.position.y = 0.2;
    group.add(topRail, botRail);

    // Animated inner neon chevron markers guiding player momentum along the wall face
    const chevronMeshes: THREE.Mesh[] = [];
    const chevGeo = new THREE.BoxGeometry(0.08, 1.35, 0.45);
    const chevMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
    });
    const chevCount = Math.max(4, Math.floor(length / 3.8));
    for (let i = 0; i < chevCount; i++) {
      const cz = -length * 0.44 + (i / Math.max(1, chevCount - 1)) * (length * 0.88);
      const chev = new THREE.Mesh(chevGeo, chevMat);
      chev.position.set(-side * 0.18, 2.05, cz);
      chev.rotation.x = 0.48;
      group.add(chev);
      chevronMeshes.push(chev);
    }

    group.position.set(xWall, 0, midZ);
    this.scene.add(group);

    this.wallRuns.push({
      id: `wallrun_${Math.round(zStart)}_${side}`,
      side,
      xWall,
      yBottom: 0.4,
      yTop: wallHeight + 0.25,
      zStart,
      zEnd,
      mesh: group,
      chevronMeshes,
    });
  }

  public spawnSpeedGateRing(
    x: number,
    y: number,
    z: number,
    colorHex: number = 0x22d3ee
  ) {
    const group = new THREE.Group();
    const radius = 1.68;

    const outerGeo = new THREE.TorusGeometry(radius, 0.11, 10, 28);
    const outerMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
    });
    const outerRing = new THREE.Mesh(outerGeo, outerMat);
    group.add(outerRing);

    const timerGeo = new THREE.TorusGeometry(radius - 0.28, 0.065, 8, 24);
    const timerMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
    });
    const timerRing = new THREE.Mesh(timerGeo, timerMat);
    group.add(timerRing);

    // Subtle ground beacon pole so airborne/ground gates stay crystal clear from afar
    if (y > 0.8) {
      const beaconGeo = new THREE.CylinderGeometry(0.05, 0.09, Math.max(0.2, y - radius * 0.85), 6);
      const beaconMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.42,
      });
      const beacon = new THREE.Mesh(beaconGeo, beaconMat);
      beacon.position.y = -(y * 0.5);
      group.add(beacon);
    }

    group.position.set(x, y, z);
    this.scene.add(group);

    this.speedGates.push({
      id: `sgate_${Math.round(z)}_${Math.round(x * 10)}`,
      x,
      y,
      z,
      radius,
      triggered: false,
      expired: false,
      countdown: 9.5,
      maxCountdown: 9.5,
      mesh: group,
      outerRing,
      timerRing,
    });
  }

  public spawnGrappleAnchor(x: number, y: number, z: number) {
    const group = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.62, 0),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    group.add(core);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.45, 0.1, 10, 28),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
      })
    );
    group.add(ring);

    // Subtle vertical beacon stem so players spot grapple hooks early
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.08, 4.4, 6),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.35,
      })
    );
    beam.position.y = -2.2;
    group.add(beam);

    group.position.set(x, y, z);
    this.scene.add(group);

    this.grappleAnchors.push({
      id: `grapple_${Math.round(z)}_${Math.round(x * 10)}`,
      x,
      y,
      z,
      used: false,
      mesh: group,
      ring,
    });
  }

  public updateGrappleRope(from: THREE.Vector3, toX: number, toY: number, toZ: number) {
    if (!this.grappleRopeLine) {
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(),
        new THREE.Vector3(),
      ]);
      const mat = new THREE.LineBasicMaterial({
        color: 0x67e8f9,
        transparent: true,
        opacity: 0.98,
      });
      this.grappleRopeLine = new THREE.Line(geo, mat);
      this.grappleRopeLine.frustumCulled = false;
      this.scene.add(this.grappleRopeLine);
    }
    const posAttr = this.grappleRopeLine.geometry.getAttribute('position') as THREE.BufferAttribute;
    posAttr.setXYZ(0, from.x, from.y + 1.25, from.z);
    posAttr.setXYZ(1, toX, toY, toZ);
    posAttr.needsUpdate = true;
    this.grappleRopeLine.visible = true;
  }

  public hideGrappleRope() {
    if (this.grappleRopeLine) {
      this.grappleRopeLine.visible = false;
    }
  }

  public spawnGravityTunnel(zStart: number, length: number) {
    const ceilingY = 7.4;
    const group = new THREE.Group();
    const archMeshes: THREE.Mesh[] = [];

    // Inverted overhead sky deck
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(8.4, 0.65, length),
      new THREE.MeshStandardMaterial({
        color: 0x1e1b4b,
        emissive: 0x4c1d95,
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.72,
      })
    );
    deck.position.set(0, ceilingY, zStart + length * 0.5);
    group.add(deck);

    // Side glowing neon rails along the ceiling deck
    const railMat = new THREE.MeshBasicMaterial({ color: 0xe879f9 });
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, length), railMat);
      rail.position.set(side * 4.15, ceilingY - 0.32, zStart + length * 0.5);
      group.add(rail);
    }

    // Entry (magenta) and Exit (cyan) gravity flip arches
    [
      { z: zStart + 0.6, color: 0xe879f9 },
      { z: zStart + length * 0.5, color: 0xa855f7 },
      { z: zStart + length - 0.6, color: 0x22d3ee },
    ].forEach((cfg) => {
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(4.35, 0.22, 10, 32),
        new THREE.MeshBasicMaterial({
          color: cfg.color,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
        })
      );
      arch.position.set(0, 3.6, cfg.z);
      group.add(arch);
      archMeshes.push(arch);
    });

    this.scene.add(group);
    this.gravityTunnels.push({
      id: `grav_${Math.round(zStart)}`,
      zStart,
      zEnd: zStart + length,
      ceilingY,
      mesh: group,
      archMeshes,
    });
  }

  public spawnSupplyDrop(x: number, y: number, z: number) {
    const group = new THREE.Group();
    const crateMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 1.15, 1.15),
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xd97706,
        emissiveIntensity: 0.7,
        roughness: 0.22,
        metalness: 0.85,
      })
    );
    group.add(crateMesh);

    const ringMesh = new THREE.Mesh(
      new THREE.TorusGeometry(1.25, 0.08, 8, 24),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
      })
    );
    ringMesh.rotation.x = Math.PI * 0.5;
    group.add(ringMesh);

    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.45, 9.5, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.26,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    beacon.position.y = 4.5;
    group.add(beacon);

    group.position.set(x, y, z);
    this.scene.add(group);

    this.supplyDrops.push({
      id: `drop_${Math.round(z)}_${Date.now() % 10000}`,
      x,
      y,
      z,
      collected: false,
      mesh: group,
      crateMesh,
      ringMesh,
    });
  }

  public spawnHoverBikeZone(zStart: number, length: number) {
    const group = new THREE.Group();
    const archMeshes: THREE.Mesh[] = [];
    const stripMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.85,
    });

    for (const side of [-1, 1]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, length), stripMat);
      strip.position.set(side * 4.2, 0.12, zStart + length * 0.5);
      group.add(strip);
    }

    // Turbo neon chevrons/gates along the hover-bike highway
    const count = 4;
    for (let i = 0; i < count; i++) {
      const z = zStart + (length / (count - 1)) * i;
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(4.4, 0.18, 8, 28, Math.PI),
        new THREE.MeshBasicMaterial({
          color: i === 0 ? 0xfacc15 : 0x22d3ee,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
        })
      );
      arch.position.set(0, 0.2, z);
      group.add(arch);
      archMeshes.push(arch);
    }

    this.scene.add(group);
    this.hoverBikeZones.push({
      id: `bike_${Math.round(zStart)}`,
      zStart,
      zEnd: zStart + length,
      mesh: group,
      archMeshes,
    });
  }

  public spawnLightningStrikeHazard(x: number, z: number) {
    const group = new THREE.Group();
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const ringMesh = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.38, 24), ringMat);
    ringMesh.rotation.x = -Math.PI * 0.5;
    ringMesh.position.set(x, 0.14, z);
    group.add(ringMesh);

    const boltMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
    });
    const boltMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.42, 16, 6), boltMat);
    boltMesh.position.set(x, 8.1, z);
    boltMesh.visible = false;
    group.add(boltMesh);

    this.scene.add(group);
    this.lightningStrikes.push({
      id: `bolt_${Math.round(z)}_${Math.round(x * 10)}`,
      x,
      z,
      radius: 1.45,
      phase: (z * 0.37) % (Math.PI * 2),
      boltActive: false,
      hitPlayer: false,
      dodgedAwarded: false,
      mesh: group,
      ringMesh,
      boltMesh,
    });
  }

  public spawnWindGustZone(zStart: number, length: number, dir: -1 | 1) {
    const group = new THREE.Group();
    const ribbonMeshes: THREE.Mesh[] = [];
    const streakMat = new THREE.MeshBasicMaterial({
      color: 0x5eead4,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
    });
    const streakGeo = new THREE.BoxGeometry(3.2, 0.09, 0.22);

    const count = 8;
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(streakGeo, streakMat);
      m.position.set(
        ((i % 3) - 1) * 2.2,
        0.95 + (i % 4) * 0.65,
        zStart + (length / count) * i + 1.5
      );
      group.add(m);
      ribbonMeshes.push(m);
    }

    this.scene.add(group);
    this.windGustZones.push({
      id: `wind_${Math.round(zStart)}`,
      zStart,
      zEnd: zStart + length,
      dir,
      strength: 3.1,
      mesh: group,
      ribbonMeshes,
    });
  }

  public getSkyPhaseLabel(): 'Sunset' | 'Twilight' | 'Starlight' | 'Aurora Night' {
    return this.skyPhaseLabel;
  }

  public getWorldThemeId(): WorldThemeId {
    return this.worldThemeId;
  }

  public getWorldThemeLabel(): string {
    return getWorldThemePreset(this.worldThemeId).name;
  }

  public setWorldTheme(themeId: WorldThemeId): void {
    this.worldThemeId = themeId;
    this.applySelectedWorldThemePalette();
  }

  private applySelectedWorldThemePalette(): void {
    if (this.worldThemeId === 'default') {
      this.stoneMaterial.color.setHex(0xffffff);
      this.curbMaterial.color.setHex(0x38bdf8);
      this.curbMaterial.emissive.setHex(0x0284c7);
      this.laneMarkerMaterial.color.setHex(0x22d3ee);
      return;
    }
    const preset = getWorldThemePreset(this.worldThemeId);
    this.stoneMaterial.color.setHex(preset.deckColorHex);
    this.curbMaterial.color.setHex(preset.curbColorHex);
    this.curbMaterial.emissive.setHex(preset.curbEmissiveHex);
    this.laneMarkerMaterial.color.setHex(preset.laneColorHex);

    this.skyUniforms.uTopColor.value.setHex(preset.skyTopHex);
    this.skyUniforms.uHorizonColor.value.setHex(preset.skyHorizonHex);
    this.skyUniforms.uBottomColor.value.setHex(preset.skyBottomHex);
    this.skyUniforms.uSunColor.value.setHex(preset.sunHex);
    this.skyUniforms.uStarOpacity.value = preset.starOpacity;
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.setHex(preset.skyTopHex);
    }
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.setHex(preset.fogHex);
    }
    this.dirLight.color.setHex(preset.sunHex);
    this.hemiLight.color.setHex(preset.hemiSkyHex);
    this.hemiLight.groundColor.setHex(preset.hemiGroundHex);
  }

  public spawnPortalRiftGate(x: number, z: number) {
    const realmOrder: Array<'golden_nebula' | 'crystal_aurora' | 'hyper_prism'> = [
      'golden_nebula',
      'crystal_aurora',
      'hyper_prism',
    ];
    const realmKind = realmOrder[this.spawnCounter % realmOrder.length];
    const ringHex =
      realmKind === 'golden_nebula'
        ? 0xfacc15
        : realmKind === 'crystal_aurora'
        ? 0x34d399
        : 0xe879f9;

    const group = new THREE.Group();

    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: ringHex,
      emissiveIntensity: 0.72,
      metalness: 0.85,
      roughness: 0.2,
    });
    const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.3, 0.36), pillarMat);
    leftPillar.position.set(x - 1.35, 1.65, z);
    group.add(leftPillar);

    const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.3, 0.36), pillarMat);
    rightPillar.position.set(x + 1.35, 1.65, z);
    group.add(rightPillar);

    const ringMesh = new THREE.Mesh(
      new THREE.TorusGeometry(1.45, 0.14, 12, 32),
      new THREE.MeshBasicMaterial({ color: ringHex })
    );
    ringMesh.position.set(x, 1.75, z);
    group.add(ringMesh);

    const vortexMesh = new THREE.Mesh(
      new THREE.CircleGeometry(1.28, 28),
      this.portalVortexShaderMat
    );
    vortexMesh.position.set(x, 1.75, z);
    group.add(vortexMesh);

    this.scene.add(group);
    this.portalGates.push({
      id: `portal_${Math.round(z)}_${Math.round(x * 10)}`,
      x,
      z,
      entered: false,
      realmKind,
      mesh: group,
      ringMesh,
      vortexMesh,
    });
  }

  public spawnEnergyZipline(
    x: number,
    y: number,
    zStart: number,
    zEnd: number,
    colorHex: number = 0x22d3ee
  ) {
    const length = Math.max(8, zEnd - zStart);
    const midZ = zStart + length * 0.5;
    const group = new THREE.Group();

    // Glowing overhead plasma cable
    const cableGeo = new THREE.CylinderGeometry(0.11, 0.11, length, 8);
    cableGeo.rotateX(Math.PI * 0.5);
    const cableMat = new THREE.MeshBasicMaterial({ color: colorHex });
    const cableMesh = new THREE.Mesh(cableGeo, cableMat);
    cableMesh.position.set(x, y, midZ);
    group.add(cableMesh);

    const haloGeo = new THREE.CylinderGeometry(0.24, 0.24, length, 8);
    haloGeo.rotateX(Math.PI * 0.5);
    const haloMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
    });
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.position.set(x, y, midZ);
    group.add(haloMesh);

    // Towering anchor pylons at start and end islands
    const pylonMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: colorHex,
      emissiveIntensity: 0.75,
      metalness: 0.85,
      roughness: 0.22,
    });
    const pylonGeo = new THREE.BoxGeometry(0.44, y + 0.9, 0.44);
    const startPylon = new THREE.Mesh(pylonGeo, pylonMat);
    startPylon.position.set(x, (y + 0.5) * 0.5, zStart);
    const endPylon = new THREE.Mesh(pylonGeo, pylonMat);
    endPylon.position.set(x, (y + 0.5) * 0.5, zEnd);
    group.add(startPylon, endPylon);

    // Pulsing chevron guide rings along the zipline
    const chevronRings: THREE.Mesh[] = [];
    const ringGeo = new THREE.TorusGeometry(0.62, 0.055, 6, 18);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.85,
    });
    const ringCount = Math.max(4, Math.floor(length / 5.5));
    for (let i = 0; i < ringCount; i++) {
      const rz = zStart + 2.2 + (i / Math.max(1, ringCount - 1)) * (length - 4.4);
      const rMesh = new THREE.Mesh(ringGeo, ringMat);
      rMesh.position.set(x, y, rz);
      group.add(rMesh);
      chevronRings.push(rMesh);
    }

    this.scene.add(group);
    this.energyZiplines.push({
      id: `zip_${Math.round(zStart)}_${Math.round(x * 10)}`,
      x,
      y,
      zStart,
      zEnd,
      colorHex,
      mesh: group,
      chevronRings,
    });
  }

  public spawnJetpackRingCluster(baseLaneX: number, zStart: number, count: number = 3) {
    const laneChoices = [-2.4, 0, 2.4];
    for (let i = 0; i < count; i++) {
      const rx = i === 0 ? baseLaneX : laneChoices[(Math.abs(Math.round(zStart)) + i) % laneChoices.length];
      const ry = 2.0 + Math.sin((i / Math.max(1, count - 1)) * Math.PI) * 1.45;
      const rz = zStart + i * 7.8;

      const group = new THREE.Group();
      group.position.set(rx, ry, rz);

      const outerGeo = new THREE.TorusGeometry(1.42, 0.14, 10, 28);
      const outerMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x38bdf8 : 0xfacc15,
      });
      const outerRing = new THREE.Mesh(outerGeo, outerMat);
      group.add(outerRing);

      const innerGeo = new THREE.TorusGeometry(1.06, 0.075, 8, 24);
      const innerMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xfef08a : 0xe879f9,
        transparent: true,
        opacity: 0.9,
      });
      const innerRing = new THREE.Mesh(innerGeo, innerMat);
      group.add(innerRing);

      this.scene.add(group);
      this.jetpackRings.push({
        id: `jring_${Math.round(rz)}_${i}`,
        x: rx,
        y: ry,
        z: rz,
        radius: 1.85,
        claimed: false,
        mesh: group,
        outerRing,
        innerRing,
      });

      this.spawnCoinLine(rx, ry + 0.15, rz + 3.4, 2);
    }
  }

  public spawnMeteorRainStrike(heroPos: THREE.Vector3) {
    const laneOffset = (Math.floor(Math.random() * 3) - 1) * 2.4;
    const targetZ = heroPos.z + 10 + Math.random() * 24;
    const mGroup = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.68, 0),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    const shell = new THREE.Mesh(
      new THREE.ConeGeometry(0.85, 3.6, 8),
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
      })
    );
    shell.position.set(0, 1.8, 0);
    mGroup.add(core, shell);
    mGroup.position.set(laneOffset + 4.5, 19.5, targetZ + 6);
    mGroup.rotation.z = 0.25;
    this.scene.add(mGroup);
    this.activeMeteors.push({
      mesh: mGroup,
      vel: new THREE.Vector3(-9.5, -36, -12),
      targetY: 0.6,
      life: 1.1,
    });
  }

  public spawnSolarNovaWave(heroPos: THREE.Vector3, colorHex: number = 0xfacc15) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.2, 0.36, 10, 32),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
      })
    );
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(heroPos.x, 1.2, heroPos.z);
    this.scene.add(ring);
    this.activeNovaRings.push({
      mesh: ring,
      life: 1.35,
      maxLife: 1.35,
      speed: 22,
    });
  }

  public spawnChronoFreezePulse(heroPos: THREE.Vector3) {
    this.spawnSolarNovaWave(heroPos, 0x22d3ee);
    this.emitSparkRing(
      new THREE.Vector3(heroPos.x, heroPos.y + 1.0, heroPos.z),
      0x67e8f9,
      6.4,
      0.52
    );
  }

  public destroyObstaclesInRange(zMin: number, zMax: number): number {
    let count = 0;
    for (const obs of this.obstacles) {
      if (!obs.isActive || obs.type === 'speed_pad' || obs.type === 'jump_pad' || obs.type === 'surge_ring') {
        continue;
      }
      if (obs.z >= zMin && obs.z <= zMax) {
        obs.isActive = false;
        obs.mesh.visible = false;
        this.emitSparkRing(obs.mesh.position, 0xfb923c, 3.8, 0.34);
        count++;
      }
    }
    return count;
  }

  public activateBonusSkyRealm(
    kind: 'golden_nebula' | 'crystal_aurora' | 'hyper_prism',
    heroZ: number
  ): string {
    this.bonusRealmKind = kind;
    this.bonusRealmMaxTime = 7.5;
    this.bonusRealmTimer = this.bonusRealmMaxTime;
    this.bonusRealmLabel =
      kind === 'golden_nebula'
        ? 'Golden Nebula Sky'
        : kind === 'crystal_aurora'
        ? 'Crystal Aurora Realm'
        : 'Hyper-Prism Dimension';

    // Spawn a high-reward Sky Realm coin & crystal runway immediately ahead
    const spanLen = 78;
    const baseZ = heroZ + 10;
    this.createPlatform(0, 0.25, baseZ + spanLen * 0.5, 9.2, 1.4, spanLen, false, false);
    this.spawnSpeedPad(0, 0.48, baseZ + 4);
    this.spawnCoinLine(-2.6, 1.35, baseZ + 8, 8);
    this.spawnCoinLine(0, 1.35, baseZ + 14, 9);
    this.spawnCoinLine(2.6, 1.35, baseZ + 22, 8);
    this.spawnCrystal(-2.6, 1.65, baseZ + 32);
    this.spawnCrystal(0, 1.65, baseZ + 40);
    this.spawnCrystal(2.6, 1.65, baseZ + 48);
    this.spawnSurgeRing(0, 1.85, baseZ + 56);
    this.spawnPowerUp(0, 1.6, baseZ + 64, 'powerup_multiplier');
    this.nextSpawnZ = Math.max(this.nextSpawnZ, baseZ + spanLen + 2);

    this.pendingWorldAlert = {
      title: `✦ WARPED TO ${this.bonusRealmLabel.toUpperCase()} · BONUS LOOT RIVER!`,
      tone: 'cyan',
      id: Date.now() + 91,
    };
    return this.bonusRealmLabel;
  }

  public disposePursuitBoss() {
    if (!this.pursuitBoss) return;
    for (const p of this.pursuitBoss.projectiles) {
      this.scene.remove(p.mesh);
      this.disposeObject3D(p.mesh);
    }
    this.scene.remove(this.pursuitBoss.group);
    this.disposeObject3D(this.pursuitBoss.group);
    this.pursuitBoss = null;
  }

  public spawnPursuitBoss(heroZ: number) {
    this.disposePursuitBoss();

    const group = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({
      color: 0x1e1b4b,
      emissive: 0xe11d48,
      emissiveIntensity: 0.65,
      metalness: 0.85,
      roughness: 0.22,
    });
    const hull = new THREE.Mesh(new THREE.OctahedronGeometry(2.3, 1), hullMat);
    hull.scale.set(1.25, 0.92, 1.4);
    group.add(hull);

    const coreMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.92, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    coreMesh.position.set(0, 0, -1.9);
    group.add(coreMesh);

    const wingGeo = new THREE.BoxGeometry(3.5, 0.55, 1.25);
    const wingMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0xf43f5e,
      emissiveIntensity: 0.8,
      metalness: 0.82,
      roughness: 0.25,
    });
    const wingLeft = new THREE.Mesh(wingGeo, wingMat);
    wingLeft.position.set(-3.4, 0.6, 0.4);
    wingLeft.rotation.z = 0.35;
    group.add(wingLeft);

    const wingRight = new THREE.Mesh(wingGeo, wingMat);
    wingRight.position.set(3.4, 0.6, 0.4);
    wingRight.rotation.z = -0.35;
    group.add(wingRight);

    const auraRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.3, 0.14, 10, 32),
      new THREE.MeshBasicMaterial({ color: 0xfb7185 })
    );
    group.add(auraRing);

    const telegraphBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 24, 8),
      new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
      })
    );
    telegraphBeam.rotation.x = Math.PI * 0.5;
    telegraphBeam.position.set(0, 1.25, heroZ + 8);
    telegraphBeam.visible = false;
    group.add(telegraphBeam);

    group.position.set(0, 4.6, heroZ + 17.5);
    this.scene.add(group);

    const projectiles: {
      mesh: THREE.Mesh;
      pos: THREE.Vector3;
      speed: number;
      active: boolean;
    }[] = [];
    const boltGeo = new THREE.SphereGeometry(0.55, 12, 12);
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(
        boltGeo,
        new THREE.MeshBasicMaterial({ color: 0xf43f5e })
      );
      m.visible = false;
      this.scene.add(m);
      projectiles.push({
        mesh: m,
        pos: new THREE.Vector3(),
        speed: 25,
        active: false,
      });
    }

    this.pursuitBoss = {
      active: true,
      title: 'Rift Leviathan Pursuit',
      lane: 0,
      phaseTimer: 0,
      durationRemaining: 13.5,
      maxDuration: 13.5,
      strikeCooldown: 1.6,
      telegraphTimer: 0,
      projectiles,
      group,
      coreMesh,
      wingLeft,
      wingRight,
      auraRing,
      telegraphBeam,
      hitCount: 0,
      maxHits: 3,
    };

    soundManager.playBossSpawn();
    this.pendingWorldAlert = {
      title: '⚠ GIANT SKY TITAN PURSUIT · DODGE BEAMS OR SLASH TO BANISH!',
      tone: 'rose',
      id: Date.now() + 92,
    };
  }

  public ensureGhostRunner(colorHex: number = 0x38bdf8) {
    if (!this.ghostRunnerGroup) {
      const group = new THREE.Group();
      const bodyMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.ghostBodyMat = bodyMat;

      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.72, 4, 8), bodyMat);
      torso.position.y = 0.96;
      group.add(torso);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), bodyMat);
      head.position.y = 1.66;
      group.add(head);

      const visor = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.1, 0.18),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82 })
      );
      visor.position.set(0, 1.66, 0.18);
      group.add(visor);

      const haloGeo = new THREE.RingGeometry(0.48, 0.66, 20);
      haloGeo.rotateX(-Math.PI / 2);
      const haloMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.position.y = 0.08;
      group.add(halo);
      this.ghostHaloRing = halo;

      const crown = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.18, 0),
        new THREE.MeshBasicMaterial({
          color: 0xfde047,
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
        })
      );
      crown.position.y = 2.18;
      group.add(crown);

      group.visible = false;
      this.scene.add(group);
      this.ghostRunnerGroup = group;
    }

    if (this.ghostColorHex !== colorHex && this.ghostBodyMat) {
      this.ghostColorHex = colorHex;
      this.ghostBodyMat.color.setHex(colorHex);
      if (this.ghostHaloRing?.material instanceof THREE.MeshBasicMaterial) {
        this.ghostHaloRing.material.color.setHex(colorHex);
      }
    }
  }

  public updateGhostRunner(x: number, y: number, z: number, colorHex: number, active: boolean) {
    if (!active) {
      if (this.ghostRunnerGroup) this.ghostRunnerGroup.visible = false;
      return;
    }
    this.ensureGhostRunner(colorHex);
    if (this.ghostRunnerGroup) {
      this.ghostRunnerGroup.visible = true;
      this.ghostRunnerGroup.position.set(x, y, z);
    }
  }

  public hideGhostRunner() {
    if (this.ghostRunnerGroup) {
      this.ghostRunnerGroup.visible = false;
    }
  }

  public spawnSkyRail(
    x: number,
    y: number,
    zStart: number,
    length: number,
    colorHex: number = 0x38bdf8,
    withBoostRamp: boolean = true
  ) {
    const group = new THREE.Group();
    const zEnd = zStart + length;
    const midZ = zStart + length * 0.5;

    const coreGeo = new THREE.CylinderGeometry(0.12, 0.12, length, 10);
    coreGeo.rotateX(Math.PI / 2);
    const railMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.94,
      roughness: 0.12,
      emissive: colorHex,
      emissiveIntensity: 0.95,
    });
    const railMesh = new THREE.Mesh(coreGeo, railMat);
    group.add(railMesh);

    // Twin magnetic guide wires flanking the core grind rail
    const wireGeo = new THREE.CylinderGeometry(0.035, 0.035, length, 6);
    wireGeo.rotateX(Math.PI / 2);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.9,
    });
    const leftWire = new THREE.Mesh(wireGeo, wireMat);
    leftWire.position.set(-0.22, -0.02, 0);
    const rightWire = new THREE.Mesh(wireGeo, wireMat);
    rightWire.position.set(0.22, -0.02, 0);
    group.add(leftWire, rightWire);

    const trimGeo = new THREE.BoxGeometry(0.42, 0.07, length);
    const trimMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.88,
    });
    const trimMesh = new THREE.Mesh(trimGeo, trimMat);
    trimMesh.position.y = -0.08;
    group.add(trimMesh);

    // Magnetic Flux Induction Rings along the rail
    const magRingGeo = new THREE.TorusGeometry(0.56, 0.045, 8, 22);
    const magRingMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.86,
      blending: THREE.AdditiveBlending,
    });
    const ringCount = Math.max(2, Math.floor(length / 5.5));
    for (let r = 0; r < ringCount; r++) {
      const rz = -length * 0.42 + (r / Math.max(1, ringCount - 1)) * (length * 0.84);
      const ring = new THREE.Mesh(magRingGeo, magRingMat);
      ring.position.set(0, 0.25, rz);
      group.add(ring);
    }

    const pylonGeo = new THREE.CylinderGeometry(0.09, 0.14, y + 0.4, 8);
    const startPylon = new THREE.Mesh(pylonGeo, this.stoneMaterial);
    startPylon.position.set(0, -(y + 0.4) * 0.5, -length * 0.5 + 0.4);
    const endPylon = new THREE.Mesh(pylonGeo, this.stoneMaterial);
    endPylon.position.set(0, -(y + 0.4) * 0.5, length * 0.5 - 0.4);
    group.add(startPylon, endPylon);

    // Glowing Entry Speed Boost Ramp launching hero cleanly onto the magnetic rail
    if (withBoostRamp) {
      const rampSlopeLen = Math.max(2.6, Math.hypot(2.3, y - 0.1));
      const rampGeo = new THREE.BoxGeometry(1.55, 0.18, rampSlopeLen);
      const rampMat = new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        emissive: colorHex,
        emissiveIntensity: 0.8,
        roughness: 0.25,
        metalness: 0.65,
      });
      const rampDeck = new THREE.Mesh(rampGeo, rampMat);
      const pitchAngle = -Math.atan2(y - 0.12, 2.35);
      rampDeck.position.set(0, -y * 0.5 + 0.08, -length * 0.5 - 1.15);
      rampDeck.rotation.x = pitchAngle;
      group.add(rampDeck);

      // Luminous chevron boost bars on the ramp surface
      const chevGeo = new THREE.BoxGeometry(1.15, 0.05, 0.28);
      const chevMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.96,
      });
      for (let c = 0; c < 3; c++) {
        const chev = new THREE.Mesh(chevGeo, chevMat);
        const t = (c + 0.5) / 3;
        chev.position.set(
          0,
          -y * (1 - t) + 0.16,
          -length * 0.5 - 2.2 + t * 2.1
        );
        chev.rotation.x = pitchAngle;
        group.add(chev);
      }
    }

    group.position.set(x, y, midZ);
    this.scene.add(group);

    this.skyRails.push({
      id: `rail_${this.spawnCounter}_${zStart}`,
      x,
      y,
      zStart,
      zEnd,
      mesh: group,
      colorHex,
      hasBoostRamp: withBoostRamp,
      rampZStart: withBoostRamp ? zStart - 2.4 : zStart,
    });

    const coinSteps = Math.max(3, Math.floor(length / 3.0));
    for (let i = 0; i < coinSteps; i++) {
      const cz = zStart + 1.5 + i * 2.8;
      if (i === coinSteps - 1) {
        this.spawnCrystal(x, y + 1.05, cz);
      } else {
        this.spawnCoinLine(x, y + 0.92, cz, 1);
      }
    }
  }

  public spawnGlideSection(zStart: number, length: number, hasFloor: boolean = false) {
    const group = new THREE.Group();
    const ringMeshes: THREE.Mesh[] = [];
    const zEnd = zStart + length;

    const gateMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.92,
    });
    const pillarGeo = new THREE.BoxGeometry(0.45, 4.4, 0.45);
    const leftPillar = new THREE.Mesh(pillarGeo, this.stoneMaterial);
    leftPillar.position.set(-3.4, 2.2, 0);
    const rightPillar = new THREE.Mesh(pillarGeo, this.stoneMaterial);
    rightPillar.position.set(3.4, 2.2, 0);
    group.add(leftPillar, rightPillar);

    const launchRingGeo = new THREE.TorusGeometry(2.6, 0.14, 10, 32);
    const launchRing = new THREE.Mesh(launchRingGeo, gateMat);
    launchRing.position.set(0, 2.5, 0);
    group.add(launchRing);
    ringMeshes.push(launchRing);

    const airRingCount = 2;
    for (let i = 1; i <= airRingCount; i++) {
      const rZ = (length * i) / (airRingCount + 1);
      const airRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.1, 0.11, 8, 28),
        new THREE.MeshBasicMaterial({
          color: 0x22d3ee,
          transparent: true,
          opacity: 0.85,
        })
      );
      airRing.position.set(0, 3.6, rZ);
      group.add(airRing);
      ringMeshes.push(airRing);

      const lanes: (-2.6 | 0 | 2.6)[] = [-2.6, 0, 2.6];
      const rewardLane = lanes[(this.spawnCounter + i) % lanes.length];
      this.spawnCrystal(rewardLane, 3.6, zStart + rZ);
      this.spawnCoinArc(0, 3.2, zStart + rZ - 3.0, 3);
    }

    group.position.set(0, 0, zStart);
    this.scene.add(group);

    this.glideZones.push({
      id: `glide_${this.spawnCounter}_${zStart}`,
      zStart,
      zEnd,
      launchY: 3.8,
      mesh: group,
      ringMeshes,
    });

    if (!hasFloor) {
      // Landing deck safely ready at end of air gap
      this.createPlatform(0, 0, zEnd + 7, 8.6, 2, 16, false, false);
    }
  }

  public ensureSafePlatformAt(z: number) {
    const hasPlatformUnder = this.platforms.some(
      (p) => !p.isCollapsed && z >= p.box.min.z && z <= p.box.max.z
    );
    if (!hasPlatformUnder) {
      this.createPlatform(0, 0, z + 8, 8.6, 2, 24, false, false);
    }
  }

  // --- Obstacles (Reuse shared geometries & materials to eliminate mid-run allocation stutter) ---
  public spawnRotatingBlade(x: number, y: number, z: number) {
    const group = new THREE.Group();
    const center = new THREE.Mesh(this.bladeCenterGeo, this.stoneMaterial);
    group.add(center);

    const blade1 = new THREE.Mesh(this.bladeArmGeo, this.hazardMaterial);
    const blade2 = new THREE.Mesh(this.bladeArmGeo, this.hazardMaterial);
    blade2.rotation.y = Math.PI / 2;
    group.add(blade1);
    group.add(blade2);

    group.position.set(x, y, z);
    this.scene.add(group);

    this.obstacles.push({
      id: `blade_${this.spawnCounter}_${z}`,
      z,
      type: 'blade',
      mesh: group,
      box: new THREE.Box3().setFromCenterAndSize(
        new THREE.Vector3(x, y, z),
        new THREE.Vector3(2.1, 0.6, 2.1)
      ),
      rotationSpeed: 4.5,
      isActive: true,
    });
  }

  public spawnRiftGate(x: number, y: number, z: number) {
    const group = new THREE.Group();
    const leftP = new THREE.Mesh(this.riftPillarGeo, this.stoneMaterial);
    leftP.position.x = -3.0;
    const rightP = new THREE.Mesh(this.riftPillarGeo, this.stoneMaterial);
    rightP.position.x = 3.0;
    group.add(leftP);
    group.add(rightP);

    const energyMesh = new THREE.Mesh(this.riftPlaneGeo, this.riftGateMaterial);
    group.add(energyMesh);

    group.position.set(x, y, z);
    this.scene.add(group);

    this.obstacles.push({
      id: `rift_gate_${this.spawnCounter}_${z}`,
      z,
      type: 'rift_gate',
      mesh: group,
      box: new THREE.Box3().setFromCenterAndSize(
        new THREE.Vector3(x, y, z),
        new THREE.Vector3(5.6, 3.0, 0.8)
      ),
      requiresDash: true,
      isActive: true,
    });
  }

  public spawnLaserGrid(x: number, y: number, z: number) {
    const group = new THREE.Group();
    const beam = new THREE.Mesh(this.laserBeamGeo, this.laserBeamMaterial);
    group.add(beam);

    group.position.set(x, y, z);
    this.scene.add(group);

    this.obstacles.push({
      id: `laser_${this.spawnCounter}_${z}`,
      z,
      type: 'laser',
      mesh: group,
      box: new THREE.Box3().setFromCenterAndSize(
        new THREE.Vector3(x, y, z),
        new THREE.Vector3(2.4, 0.4, 0.5)
      ),
      isActive: true,
    });
  }

  public spawnSpikedRoller(x: number, y: number, z: number) {
    const group = new THREE.Group();
    const roller = new THREE.Mesh(this.rollerGeo, this.hazardMaterial);
    group.add(roller);

    group.position.set(x, y, z);
    this.scene.add(group);

    this.obstacles.push({
      id: `roller_${this.spawnCounter}_${z}`,
      z,
      type: 'roller',
      mesh: group,
      box: new THREE.Box3().setFromCenterAndSize(
        new THREE.Vector3(x, y, z),
        new THREE.Vector3(4.8, 0.8, 0.8)
      ),
      rotationSpeed: 6.0,
      isActive: true,
    });
  }

  public spawnSpeedPad(x: number, y: number, z: number) {
    const group = new THREE.Group();
    const padMesh = new THREE.Mesh(this.speedPadGeo, this.speedPadMaterial);
    group.add(padMesh);
    group.position.set(x, y, z);
    this.scene.add(group);

    this.obstacles.push({
      id: `speed_${this.spawnCounter}_${z}`,
      z,
      type: 'speed_pad',
      mesh: group,
      box: new THREE.Box3().setFromCenterAndSize(
        new THREE.Vector3(x, y + 0.2, z),
        new THREE.Vector3(2.4, 0.5, 2.5)
      ),
      isActive: true,
    });
  }

  public spawnJumpPad(x: number, y: number, z: number) {
    const group = new THREE.Group();
    const padMesh = new THREE.Mesh(this.jumpPadGeo, this.jumpPadMaterial);
    group.add(padMesh);
    group.position.set(x, y, z);
    this.scene.add(group);

    this.obstacles.push({
      id: `jump_pad_${this.spawnCounter}_${z}`,
      z,
      type: 'jump_pad',
      mesh: group,
      box: new THREE.Box3().setFromCenterAndSize(
        new THREE.Vector3(x, y + 0.3, z),
        new THREE.Vector3(2.0, 0.6, 2.0)
      ),
      isActive: true,
    });
  }

  public spawnSweeperDrone(
    x: number,
    y: number,
    z: number,
    motionRange: number = 2.5,
    motionSpeed: number = 2.4
  ) {
    const group = new THREE.Group();
    const core = new THREE.Mesh(this.droneBodyGeo, this.droneMaterial);
    const ring = new THREE.Mesh(this.droneRingGeo, this.crystalCoreMat);
    const wings = new THREE.Mesh(this.droneWingGeo, this.hazardMaterial);
    group.add(core);
    group.add(ring);
    group.add(wings);

    group.position.set(x, y, z);
    this.scene.add(group);

    const halfSize = new THREE.Vector3(0.85, 0.72, 0.75);
    this.obstacles.push({
      id: `drone_${this.spawnCounter}_${z}`,
      z,
      type: 'sweeper_drone',
      mesh: group,
      box: new THREE.Box3().setFromCenterAndSize(
        new THREE.Vector3(x, y, z),
        new THREE.Vector3(1.7, 1.44, 1.5)
      ),
      rotationSpeed: 5.5,
      isActive: true,
      baseX: x,
      baseY: y,
      motionRange,
      motionSpeed,
      motionPhase: (this.spawnCounter * 1.15) % (Math.PI * 2),
      boxHalfSize: halfSize,
    });
  }

  public spawnPulseBarrier(
    x: number,
    y: number,
    z: number,
    motionSpeed: number = 3.0
  ) {
    const group = new THREE.Group();
    const leftPost = new THREE.Mesh(this.pulsePillarGeo, this.stoneMaterial);
    leftPost.position.x = -1.25;
    const rightPost = new THREE.Mesh(this.pulsePillarGeo, this.stoneMaterial);
    rightPost.position.x = 1.25;
    const beam = new THREE.Mesh(this.pulseBeamGeo, this.pulseBeamMaterial);
    group.add(leftPost);
    group.add(rightPost);
    group.add(beam);

    group.position.set(x, y, z);
    this.scene.add(group);

    const halfSize = new THREE.Vector3(1.2, 0.28, 0.35);
    this.obstacles.push({
      id: `pulse_${this.spawnCounter}_${z}`,
      z,
      type: 'pulse_barrier',
      mesh: group,
      box: new THREE.Box3().setFromCenterAndSize(
        new THREE.Vector3(x, y, z),
        new THREE.Vector3(2.4, 0.56, 0.7)
      ),
      isActive: true,
      baseX: x,
      baseY: y,
      motionRange: 0.68,
      motionSpeed,
      motionPhase: (this.spawnCounter * 0.9) % (Math.PI * 2),
      boxHalfSize: halfSize,
    });
  }

  public spawnCrusherPiston(x: number, z: number, motionSpeed: number = 2.55) {
    const group = new THREE.Group();
    const headMesh = new THREE.Mesh(this.pistonHeadGeo, this.pistonMaterial);
    headMesh.position.y = 2.6;
    const warningPad = new THREE.Mesh(this.pistonPadGeo, this.pulseBeamMaterial);
    warningPad.position.y = 0.06;
    group.add(headMesh);
    group.add(warningPad);

    group.position.set(x, 0, z);
    this.scene.add(group);

    const halfSize = new THREE.Vector3(1.02, 0.9, 0.9);
    this.obstacles.push({
      id: `piston_${this.spawnCounter}_${z}`,
      z,
      type: 'crusher_piston',
      mesh: group,
      box: new THREE.Box3().setFromCenterAndSize(
        new THREE.Vector3(x, 2.6, z),
        new THREE.Vector3(2.04, 1.8, 1.8)
      ),
      isActive: true,
      baseX: x,
      baseY: 2.35,
      motionRange: 1.42,
      motionSpeed,
      motionPhase: (this.spawnCounter * 1.35) % (Math.PI * 2),
      boxHalfSize: halfSize,
    });
  }

  public spawnShockRing(
    x: number,
    y: number,
    z: number,
    motionRange: number = 2.3,
    motionSpeed: number = 2.35
  ) {
    const group = new THREE.Group();
    const ring = new THREE.Mesh(this.shockRingGeo, this.shockRingMaterial);
    const core = new THREE.Mesh(this.droneBodyGeo, this.hazardMaterial);
    group.add(ring);
    group.add(core);

    group.position.set(x, y, z);
    this.scene.add(group);

    const halfSize = new THREE.Vector3(1.12, 1.12, 0.42);
    this.obstacles.push({
      id: `shock_ring_${this.spawnCounter}_${z}`,
      z,
      type: 'shock_ring',
      mesh: group,
      box: new THREE.Box3().setFromCenterAndSize(
        new THREE.Vector3(x, y, z),
        new THREE.Vector3(2.24, 2.24, 0.84)
      ),
      rotationSpeed: 4.8,
      isActive: true,
      baseX: x,
      baseY: y,
      motionRange,
      motionSpeed,
      motionPhase: (this.spawnCounter * 0.85) % (Math.PI * 2),
      boxHalfSize: halfSize,
    });
  }

  public spawnPlasmaMine(x: number, y: number, z: number, motionSpeed: number = 2.6) {
    const group = new THREE.Group();
    const core = new THREE.Mesh(this.mineCoreGeo, this.mineMaterial);
    const spikes = new THREE.Mesh(this.mineSpikeGeo, this.hazardMaterial);
    group.add(core);
    group.add(spikes);

    group.position.set(x, y, z);
    this.scene.add(group);

    const halfSize = new THREE.Vector3(0.72, 0.72, 0.72);
    this.obstacles.push({
      id: `plasma_mine_${this.spawnCounter}_${z}`,
      z,
      type: 'plasma_mine',
      mesh: group,
      box: new THREE.Box3().setFromCenterAndSize(
        new THREE.Vector3(x, y, z),
        new THREE.Vector3(1.44, 1.44, 1.44)
      ),
      rotationSpeed: 5.2,
      isActive: true,
      baseX: x,
      baseY: y,
      motionRange: 0.45,
      motionSpeed,
      motionPhase: (this.spawnCounter * 1.1) % (Math.PI * 2),
      boxHalfSize: halfSize,
    });
  }

  public spawnSurgeRing(x: number, y: number, z: number) {
    const group = new THREE.Group();
    const ring = new THREE.Mesh(this.surgeRingGeo, this.surgeRingMaterial);
    const innerOrb = new THREE.Mesh(this.orbGeo, this.multiplierPowerMaterial);
    innerOrb.scale.setScalar(0.55);
    group.add(ring);
    group.add(innerOrb);

    group.position.set(x, y, z);
    this.scene.add(group);

    const halfSize = new THREE.Vector3(1.38, 1.38, 0.75);
    this.obstacles.push({
      id: `surge_ring_${this.spawnCounter}_${z}`,
      z,
      type: 'surge_ring',
      mesh: group,
      box: new THREE.Box3().setFromCenterAndSize(
        new THREE.Vector3(x, y, z),
        new THREE.Vector3(2.76, 2.76, 1.5)
      ),
      rotationSpeed: 3.4,
      isActive: true,
      baseX: x,
      baseY: y,
      boxHalfSize: halfSize,
    });
  }

  public createFinishPortal(x: number, y: number, z: number) {
    const group = new THREE.Group();

    const ring1Geo = new THREE.TorusGeometry(3.4, 0.35, 12, 32);
    const ring1 = new THREE.Mesh(ring1Geo, this.stoneMaterial);
    group.add(ring1);

    const ring2Geo = new THREE.TorusGeometry(2.6, 0.2, 12, 32);
    const ring2 = new THREE.Mesh(
      ring2Geo,
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.85,
        metalness: 0.9,
      })
    );
    group.add(ring2);

    const vortexGeo = new THREE.CircleGeometry(2.5, 32);
    const vortex = new THREE.Mesh(vortexGeo, this.portalVortexShaderMat);
    group.add(vortex);

    group.position.set(x, y + 2.5, z);
    this.scene.add(group);

    this.finishPortal = group;
    this.finishPortalBox.setFromCenterAndSize(
      new THREE.Vector3(x, y + 2.5, z),
      new THREE.Vector3(5.5, 5.5, 3.5)
    );
  }

  // --- Multi-Phase Elemental & Elite Sky Boss Encounter ---
  public spawnBoss(
    x: number,
    y: number,
    z: number,
    levelId: number = 5,
    bossNumber: number = 1
  ) {
    this.disposeCurrentBoss();

    const isBossRush = levelId === BOSS_RUSH_LEVEL_ID;
    const isDailyRaid = levelId === DAILY_RAID_LEVEL_ID;
    const isEliteStage = levelId === ELITE_BOSS_LEVEL_ID || isDailyRaid;
    const dailyRotationIdx = Math.floor(Date.now() / 86400000) % 7;
    const raidArchetypeMap = [1, 2, 3, 4, 0, 5, 3];
    const archetypeIndex = isDailyRaid
      ? raidArchetypeMap[((dailyRotationIdx % 7) + 7) % 7]
      : isEliteStage
      ? 5
      : isBossRush
      ? bossNumber - 1
      : levelId === 8
      ? 4
      : Math.max(0, Math.floor(levelId / 5) - 1);
    const spec = getBossArchetype(archetypeIndex);
    const isElite = isEliteStage || isDailyRaid || spec.element === 'celestial' || spec.element === 'omega' || bossNumber >= 2 || (!isBossRush && levelId % 10 === 0);

    const group = new THREE.Group();

    const bodyGeo = new THREE.DodecahedronGeometry(2.8, 1);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: spec.bodyHex,
      emissive: spec.emissiveHex,
      emissiveIntensity: isElite ? 0.65 : 0.45,
      metalness: 0.85,
      roughness: 0.22,
    });
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.castShadow = true;
    group.add(bodyMesh);

    const coreGeo = new THREE.OctahedronGeometry(1.25);
    const coreMesh = new THREE.Mesh(
      coreGeo,
      new THREE.MeshBasicMaterial({ color: spec.coreHex })
    );
    coreMesh.position.set(0, 0, -1.9);
    group.add(coreMesh);

    let crownRing: THREE.Mesh | undefined;
    let leftWing: THREE.Mesh | undefined;
    let rightWing: THREE.Mesh | undefined;

    if (isElite) {
      const crownGeo = new THREE.TorusGeometry(3.85, 0.16, 10, 36);
      const crownMat = new THREE.MeshStandardMaterial({
        color: spec.coreHex,
        emissive: spec.shockwaveHex,
        emissiveIntensity: 0.9,
        metalness: 0.9,
        roughness: 0.15,
      });
      crownRing = new THREE.Mesh(crownGeo, crownMat);
      crownRing.rotation.x = Math.PI / 5;
      group.add(crownRing);

      const wingGeo = new THREE.BoxGeometry(3.4, 0.95, 0.36);
      const wingMat = new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        emissive: spec.emissiveHex,
        emissiveIntensity: 0.72,
        metalness: 0.78,
        roughness: 0.28,
      });
      leftWing = new THREE.Mesh(wingGeo, wingMat);
      leftWing.position.set(-4.3, 1.3, 0.6);
      leftWing.rotation.z = 0.45;
      group.add(leftWing);

      rightWing = new THREE.Mesh(wingGeo, wingMat);
      rightWing.position.set(4.3, 1.3, 0.6);
      rightWing.rotation.z = -0.45;
      group.add(rightWing);
    }

    const handGeo = new THREE.BoxGeometry(1.4, 1.2, 1.8);
    const leftHand = new THREE.Group();
    const leftMesh = new THREE.Mesh(handGeo, this.stoneMaterial);
    leftHand.add(leftMesh);
    leftHand.position.set(-4.5, -1.0, 0);
    group.add(leftHand);

    const rightHand = new THREE.Group();
    const rightMesh = new THREE.Mesh(handGeo, this.stoneMaterial);
    rightHand.add(rightMesh);
    rightHand.position.set(4.5, -1.0, 0);
    group.add(rightHand);

    if (isElite) {
      group.scale.setScalar(1.22);
    }

    group.position.set(x, y + 4.5, z);
    this.scene.add(group);

    const shockwaves: Array<{ mesh: THREE.Mesh; radius: number; maxRadius: number; active: boolean }> = [];
    const swGeo = new THREE.RingGeometry(0.5, 0.85, 32);
    swGeo.rotateX(-Math.PI / 2);
    const swMat = new THREE.MeshBasicMaterial({
      color: spec.shockwaveHex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    for (let i = 0; i < 4; i++) {
      const swMesh = new THREE.Mesh(swGeo, swMat.clone());
      swMesh.visible = false;
      this.scene.add(swMesh);
      shockwaves.push({
        mesh: swMesh,
        radius: 0.5,
        maxRadius: isElite ? 22 : 19,
        active: false,
      });
    }

    // Interactive Counter-Orb Projectile Pool (Slashing launches orb back into the boss!)
    const counterOrbs: BossCounterOrb[] = [];
    const counterOrbCoreGeo = new THREE.SphereGeometry(0.56, 14, 14);
    const counterOrbRingGeo = new THREE.TorusGeometry(0.92, 0.1, 8, 24);
    for (let i = 0; i < 4; i++) {
      const orbGroup = new THREE.Group();
      orbGroup.visible = false;
      const orbCoreMat = new THREE.MeshBasicMaterial({
        color: 0xfde047,
      });
      const orbRingMat = new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
      });
      const orbCoreMesh = new THREE.Mesh(counterOrbCoreGeo, orbCoreMat);
      const orbRingMesh = new THREE.Mesh(counterOrbRingGeo, orbRingMat);
      orbGroup.add(orbCoreMesh);
      orbGroup.add(orbRingMesh);
      this.scene.add(orbGroup);
      counterOrbs.push({
        mesh: orbGroup,
        coreMesh: orbCoreMesh,
        ringMesh: orbRingMesh,
        pos: new THREE.Vector3(),
        active: false,
        reflected: false,
        speed: 24,
      });
    }

    const hp = isEliteStage
      ? 560
      : isBossRush
      ? Math.round(280 * (1 + (bossNumber - 1) * 0.22))
      : (isElite ? 440 : 280) + Math.min(340, Math.floor(Math.max(0, levelId - 5) / 35) * 14);

    // Aegis Shield Energy Barrier (broken cleanly via Counter-Parry or Weak-Point Shatter!)
    const shieldMaxHp = isElite || bossNumber >= 2 ? 180 : 125;
    const startWithShield = isElite || bossNumber >= 2 || levelId >= 8;
    const shieldGeo = new THREE.IcosahedronGeometry(3.85, 1);
    const shieldMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.34,
      wireframe: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
    shieldMesh.visible = startWithShield;
    group.add(shieldMesh);

    // 3 Shootable Weak-Point Pylons aligned cleanly with Left (-1), Center (0), Right (+1) lanes
    const weakPointNodes: BossWeakPointNode[] = [];
    const wpLanes: Array<-1 | 0 | 1> = [-1, 0, 1];
    const wpCoreGeo = new THREE.OctahedronGeometry(0.68, 0);
    const wpRingGeo = new THREE.TorusGeometry(1.02, 0.11, 8, 24);
    for (const wpLane of wpLanes) {
      const wpGroup = new THREE.Group();
      const wpCore = new THREE.Mesh(
        wpCoreGeo,
        new THREE.MeshBasicMaterial({ color: 0x475569 })
      );
      const wpRing = new THREE.Mesh(
        wpRingGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfde047,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
        })
      );
      wpGroup.add(wpCore);
      wpGroup.add(wpRing);
      wpGroup.position.set(
        wpLane * 2.55,
        wpLane === 0 ? -2.25 : -1.45,
        -2.35
      );
      group.add(wpGroup);
      weakPointNodes.push({
        lane: wpLane,
        group: wpGroup,
        coreMesh: wpCore,
        ringMesh: wpRing,
      });
    }

    const initialWeakLane = wpLanes[(bossNumber + levelId) % wpLanes.length];
    const initialWeakHp = isElite ? 95 : 70;

    const bossName = isEliteStage
      ? `ELITE · ${spec.title}`
      : isBossRush
      ? `${isElite ? 'ELITE ' : ''}Guardian #${bossNumber} · ${spec.title}`
      : `${spec.title} · Stage ${levelId}`;

    this.boss = {
      group,
      bodyMesh,
      coreMesh,
      shieldMesh,
      weakPointNodes,
      crownRing,
      leftWing,
      rightWing,
      leftHand,
      rightHand,
      shockwaves,
      counterOrbs,
      handSlamTimer: 0,
      salvoCount: 0,
      archetypeIndex,
      coreColorHex: spec.coreHex,
      shockwaveColorHex: spec.shockwaveHex,
      state: {
        active: true,
        name: bossName,
        maxHealth: hp,
        currentHealth: hp,
        phase: 1,
        maxPhases: 3,
        element: spec.element,
        bossNumber,
        attackPatternLabel: isElite
          ? 'Phase 1 · Laser Matrix & Counter-Orbs'
          : 'Phase 1 · Shockwave & Laser Lock',
        attackTimer: 0.8,
        isStunned: false,
        stunTimer: 0,
        isElite,
        counterOrbsActive: 0,
        counteredHits: 0,
        shieldActive: startWithShield,
        shieldHealth: startWithShield ? shieldMaxHp : 0,
        shieldMaxHealth: shieldMaxHp,
        weakPointActive: true,
        weakPointLane: initialWeakLane,
        weakPointHealth: initialWeakHp,
        weakPointMaxHealth: initialWeakHp,
        weakPointsDestroyed: 0,
        lastCombatCallout: null,
      },
    };
  }

  public activateBossWeakPointAndShield(activateShield: boolean = true) {
    if (!this.boss || !this.boss.state.active) return;
    const b = this.boss;
    const lanes: Array<-1 | 0 | 1> = [-1, 0, 1];
    const currentLane = b.state.weakPointLane ?? 0;
    const nextCandidates = lanes.filter((l) => l !== currentLane);
    const nextLane =
      nextCandidates[Math.floor(this.nextRand() * nextCandidates.length)] ?? 0;
    const wpMax = b.state.isElite ? 95 : 70;
    b.state.weakPointActive = true;
    b.state.weakPointLane = nextLane;
    b.state.weakPointHealth = wpMax;
    b.state.weakPointMaxHealth = wpMax;
    if (activateShield) {
      const shMax = b.state.shieldMaxHealth || 140;
      b.state.shieldActive = true;
      b.state.shieldHealth = shMax;
      b.shieldMesh.visible = true;
    }
  }

  public spawnCounterOrb(laneX: number, y: number, z: number, speed: number = 23) {
    if (!this.boss) return;
    const orb = this.boss.counterOrbs.find((o) => !o.active);
    if (!orb) return;
    orb.active = true;
    orb.reflected = false;
    orb.speed = speed;
    orb.pos.set(laneX, y, z);
    orb.mesh.position.copy(orb.pos);
    orb.mesh.scale.setScalar(1.0);
    (orb.coreMesh.material as THREE.MeshBasicMaterial).color.setHex(0xfde047);
    (orb.ringMesh.material as THREE.MeshBasicMaterial).color.setHex(0x22d3ee);
    orb.mesh.visible = true;
  }

  public spawnNextBossRushGuardian(heroZ: number, bossNumber: number) {
    this.ensureSafePlatformAt(heroZ + 8);
    this.spawnBoss(0, 3, heroZ + 18, BOSS_RUSH_LEVEL_ID, bossNumber);
    soundManager.playBossSpawn();
    this.pendingWorldAlert = {
      title: `⚔ GUARDIAN #${bossNumber} AWAKENS · ESCALATING LASER MATRIX!`,
      tone: 'rose',
      id: Math.round(performance.now()) + bossNumber,
    };
    if (this.boss) {
      this.spawnBossHitExplosion(this.boss.group.position, this.boss.coreColorHex, false);
    }
  }

  public spawnBossDefeatBountyBurst(heroPos: THREE.Vector3, bossNumber: number) {
    this.spawnPickupBurst(heroPos, 0x38bdf8, 28, true, 0xfde047);
    this.spawnCoinArc(0, 1.3, heroPos.z + 5, 5);
    this.spawnCrystal(0, 1.5, heroPos.z + 12);
    if (bossNumber % 2 === 0) {
      this.spawnCrystal(-2.6, 1.5, heroPos.z + 15);
      this.spawnCrystal(2.6, 1.5, heroPos.z + 15);
    }
  }

  public cycleEndlessAtmosphere(): void {
    this.manualAtmosphereOffset = (this.manualAtmosphereOffset + 1) % ENDLESS_ATMOSPHERES.length;
    const pool: GameplayWeatherKind[] = [
      'Clear Sky',
      'Aurora Borealis',
      'Neon Nebula',
      'Meteor Shower',
      'Thunderstorm',
      'Golden Hour',
      'Solar Storm',
    ];
    const idx = (pool.indexOf(this.dynamicWeather) + 1) % pool.length;
    this.dynamicWeather = pool[idx];
    this.dynamicWeatherTimer = 22;
  }

  public getAtmosphereInfo(): { label: string; weather: WeatherKind } {
    return {
      label: this.currentAtmosphereLabel,
      weather: this.currentWeatherType,
    };
  }

  public getWeatherPhysicsModifier(): {
    weatherKind: GameplayWeatherKind;
    windForceX: number;
    speedMult: number;
    gravityMult: number;
    lightningFlash: boolean;
  } {
    if (this.dynamicWeather === 'Aurora Borealis') {
      return {
        weatherKind: 'Aurora Borealis',
        windForceX: Math.sin(this.weatherWindGustPhase * 0.7) * 0.1,
        speedMult: 1.04,
        gravityMult: 0.94,
        lightningFlash: false,
      };
    }
    if (this.dynamicWeather === 'Neon Nebula') {
      return {
        weatherKind: 'Neon Nebula',
        windForceX: Math.sin(this.weatherWindGustPhase * 0.9) * 0.16,
        speedMult: 1.07,
        gravityMult: 0.93,
        lightningFlash: false,
      };
    }
    if (this.dynamicWeather === 'Thunderstorm') {
      return {
        weatherKind: 'Thunderstorm',
        windForceX: Math.sin(this.weatherWindGustPhase) * 0.45,
        speedMult: 0.97,
        gravityMult: 1.06,
        lightningFlash: this.lightningFlashIntensity > 0.25,
      };
    }
    if (this.dynamicWeather === 'Meteor Shower') {
      return {
        weatherKind: 'Meteor Shower',
        windForceX: 0,
        speedMult: 1.06,
        gravityMult: 0.92,
        lightningFlash: false,
      };
    }
    if (this.dynamicWeather === 'Solar Storm') {
      return {
        weatherKind: 'Solar Storm',
        windForceX: Math.sin(this.weatherWindGustPhase * 1.35) * 0.28,
        speedMult: 1.09,
        gravityMult: 1.0,
        lightningFlash: false,
      };
    }
    if (this.dynamicWeather === 'Golden Hour') {
      return {
        weatherKind: 'Golden Hour',
        windForceX: 0,
        speedMult: 1.05,
        gravityMult: 0.94,
        lightningFlash: false,
      };
    }
    return {
      weatherKind: 'Clear Sky',
      windForceX: 0,
      speedMult: 1.02,
      gravityMult: 1.0,
      lightningFlash: false,
    };
  }

  private updateWeatherParticles(dt: number, heroZ: number, now: number, kind: WeatherKind, color: number, size: number, opacity: number) {
    const fadeRate = Math.min(1, dt * 2.6);
    if (kind === 'clear') {
      this.weatherMaterial.opacity = THREE.MathUtils.lerp(this.weatherMaterial.opacity, 0, fadeRate);
      if (this.weatherMaterial.opacity < 0.02) {
        this.weatherPoints.visible = false;
        return;
      }
    } else {
      this.weatherPoints.visible = true;
      this.weatherTargetColor.setHex(color);
      this.weatherMaterial.color.lerp(this.weatherTargetColor, fadeRate);
      this.weatherMaterial.size = THREE.MathUtils.lerp(this.weatherMaterial.size, size, fadeRate);
      this.weatherMaterial.opacity = THREE.MathUtils.lerp(this.weatherMaterial.opacity, opacity, fadeRate);
    }

    const minZ = heroZ + 3.5;
    const maxZ = heroZ + 48;
    const arr = this.weatherPositions;
    const activeCount = Math.min(WEATHER_PARTICLE_COUNT, this.activeWeatherCount);

    for (let i = 0; i < activeCount; i++) {
      const idx = i * 3;
      if (kind === 'rain') {
        arr[idx] -= dt * 2.2;
        arr[idx + 1] -= dt * 30.0;
        arr[idx + 2] -= dt * 5.0;
      } else if (kind === 'snow') {
        arr[idx] += Math.sin(now * 1.8 + i) * dt * 1.6;
        arr[idx + 1] -= dt * 4.6;
      } else if (kind === 'embers') {
        arr[idx] += Math.sin(now * 2.1 + i * 0.7) * dt * 1.9;
        arr[idx + 1] += dt * 3.1;
      } else if (kind === 'meteors') {
        arr[idx] -= dt * 13.5;
        arr[idx + 1] -= dt * 22.0;
        arr[idx + 2] -= dt * 11.0;
      } else if (kind === 'nebula') {
        arr[idx] += Math.sin(now * 2.2 + i * 0.45) * dt * 3.8;
        arr[idx + 1] += Math.cos(now * 1.7 + i * 0.6) * dt * 2.4;
        arr[idx + 2] -= dt * 7.5;
      } else if (kind === 'solar') {
        arr[idx] += Math.cos(now * 3.1 + i * 0.5) * dt * 4.2;
        arr[idx + 1] += dt * 4.6 + Math.sin(now * 2.4 + i) * dt * 1.5;
        arr[idx + 2] -= dt * 2.5;
      }

      if (arr[idx + 1] < -2) {
        arr[idx + 1] = 17 + Math.random() * 3;
        arr[idx] = (i % 2 === 0 ? -1 : 1) * (3.8 + Math.random() * 16);
      } else if (arr[idx + 1] > 19) {
        arr[idx + 1] = 0.5;
        arr[idx] = (i % 2 === 0 ? -1 : 1) * (3.8 + Math.random() * 16);
      }

      // Keep central runner sightline corridor crystal-clear during active weather
      if (arr[idx] > -3.6 && arr[idx] < 3.6 && arr[idx + 1] < 8.5) {
        arr[idx] = arr[idx] >= 0 ? 3.8 : -3.8;
      }
      if (arr[idx] < -21) arr[idx] = -4.2;
      if (arr[idx] > 21) arr[idx] = 4.2;

      if (arr[idx + 2] < minZ) {
        arr[idx + 2] = maxZ - Math.random() * 6;
      } else if (arr[idx + 2] > maxZ) {
        arr[idx + 2] = minZ + Math.random() * 6;
      }
    }

    (this.weatherPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }

  private updateDynamicGameplayWeather(dt: number, heroZ: number, now: number) {
    if (!this.activeLevelConfig || this.activeLevelConfig.id === 0) return;

    // Keep Levels 1–5 crystal-clear, bright & pollution/smoke-free (zero storm clouds, haze, rain or embers)
    const isEasyClearStage =
      this.activeLevelConfig.id >= 1 && this.activeLevelConfig.id <= 5;
    if (isEasyClearStage) {
      this.dynamicWeather = 'Clear Sky';
      this.currentWeatherType = 'clear';
      this.currentAtmosphereLabel = 'Clear Sky';
      this.lightningFlashIntensity = 0;
      this.skyUniforms.uMeteorIntensity.value = 0;
      this.skyUniforms.uSolarStormIntensity.value = 0;
      this.skyUniforms.uNebulaIntensity.value = 0;
      this.skyUniforms.uAuroraIntensity.value = 0;
      this.skyUniforms.uLightningFlash.value = 0;
      this.stormCloudGroup.visible = false;
      this.auroraCurtainGroup.visible = false;
      this.nebulaClusterGroup.visible = false;
      this.weatherPoints.visible = false;
      this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, 1.15, dt * 4);
      return;
    }

    this.weatherWindGustPhase += dt * 2.2;
    this.dynamicWeatherTimer -= dt;
    if (this.dynamicWeatherTimer <= 0) {
      const pool: GameplayWeatherKind[] = [
        'Clear Sky',
        'Aurora Borealis',
        'Neon Nebula',
        'Meteor Shower',
        'Thunderstorm',
        'Golden Hour',
        'Solar Storm',
      ];
      const candidates = pool.filter((w) => w !== this.dynamicWeather);
      this.dynamicWeather = candidates[Math.floor(Math.random() * candidates.length)];
      this.dynamicWeatherTimer = 18 + Math.random() * 12;
    }

    if (this.lightningFlashIntensity > 0) {
      this.lightningFlashIntensity = Math.max(0, this.lightningFlashIntensity - dt * 5.2);
    }

    const blendRate = Math.min(1, dt * 1.15);
    const targetMeteor = this.dynamicWeather === 'Meteor Shower' ? 1.0 : 0.0;
    const targetSolar = this.dynamicWeather === 'Solar Storm' ? 1.0 : 0.0;
    const targetNebula = this.dynamicWeather === 'Neon Nebula' ? 1.0 : 0.0;
    const targetAurora =
      this.dynamicWeather === 'Aurora Borealis' || this.currentAtmosphereLabel.includes('Aurora')
        ? 1.0
        : this.dynamicWeather === 'Clear Sky'
        ? 0.42
        : this.dynamicWeather === 'Meteor Shower'
        ? 0.72
        : this.dynamicWeather === 'Neon Nebula'
        ? 0.52
        : 0.12;
    this.skyUniforms.uMeteorIntensity.value = THREE.MathUtils.lerp(
      this.skyUniforms.uMeteorIntensity.value,
      targetMeteor,
      blendRate
    );
    this.skyUniforms.uSolarStormIntensity.value = THREE.MathUtils.lerp(
      this.skyUniforms.uSolarStormIntensity.value,
      targetSolar,
      blendRate
    );
    this.skyUniforms.uNebulaIntensity.value = THREE.MathUtils.lerp(
      this.skyUniforms.uNebulaIntensity.value,
      targetNebula,
      blendRate
    );
    this.skyUniforms.uAuroraIntensity.value = THREE.MathUtils.lerp(
      this.skyUniforms.uAuroraIntensity.value,
      targetAurora,
      blendRate
    );
    this.skyUniforms.uLightningFlash.value = this.lightningFlashIntensity;

    this.updateWeatherStructures3D(dt, heroZ, now, targetAurora, targetNebula);

    if (this.dynamicWeather === 'Aurora Borealis') {
      this.currentWeatherType = 'snow';
      this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, 1.14, dt * 4);
      if (this.activeLevelConfig.id !== ENDLESS_LEVEL_ID) {
        this.currentAtmosphereLabel = 'Aurora Borealis · Sky';
        this.skyUniforms.uTopColor.value.lerp(_targetSkyColor.setHex(0x041e2e), dt * 0.9);
        this.skyUniforms.uHorizonColor.value.lerp(_targetHorizonColor.setHex(0x0d9488), dt * 0.9);
        this.skyUniforms.uSunColor.value.lerp(_targetSunColor.setHex(0x5eead4), dt * 0.9);
        this.skyUniforms.uStarOpacity.value = THREE.MathUtils.lerp(this.skyUniforms.uStarOpacity.value, 0.85, dt * 0.9);
        this.updateWeatherParticles(dt, heroZ, now, 'snow', 0x5eead4, 0.28, 0.72);
      }
    } else if (this.dynamicWeather === 'Neon Nebula') {
      this.currentWeatherType = 'nebula';
      if (this.activeLevelConfig.id !== ENDLESS_LEVEL_ID) {
        this.currentAtmosphereLabel = 'Neon Nebula · Storm';
        this.skyUniforms.uTopColor.value.lerp(_targetSkyColor.setHex(0x0b0422), dt * 0.9);
        this.skyUniforms.uHorizonColor.value.lerp(_targetHorizonColor.setHex(0xa21caf), dt * 0.9);
        this.skyUniforms.uSunColor.value.lerp(_targetSunColor.setHex(0x67e8f9), dt * 0.9);
        this.skyUniforms.uStarOpacity.value = THREE.MathUtils.lerp(this.skyUniforms.uStarOpacity.value, 0.9, dt * 0.9);
        if (this.scene.fog instanceof THREE.Fog) {
          this.scene.fog.color.lerp(_targetFogColor.setHex(0x581c87), dt * 0.8);
        }
        this.updateWeatherParticles(dt, heroZ, now, 'nebula', 0xe879f9, 0.3, 0.72);
      }
    } else if (this.dynamicWeather === 'Thunderstorm') {
      this.currentWeatherType = 'rain';
      this.lightningCooldown -= dt;
      if (this.lightningCooldown <= 0) {
        this.lightningFlashIntensity = 1.0;
        this.skyUniforms.uLightningSeed.value = Math.random();
        this.lightningCooldown = 3.2 + Math.random() * 4.2;
      }
      if (this.lightningFlashIntensity > 0.08) {
        this.dirLight.intensity = 2.4 + this.lightningFlashIntensity * 3.8;
        this.hemiLight.intensity = 1.1 + this.lightningFlashIntensity * 1.15;
      } else {
        this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, 1.1, dt * 6);
      }
      if (this.activeLevelConfig.id !== ENDLESS_LEVEL_ID) {
        this.currentAtmosphereLabel = 'Thunderstorm · Rain';
        this.skyUniforms.uTopColor.value.lerp(_targetSkyColor.setHex(0x0f172a), dt * 0.9);
        this.skyUniforms.uHorizonColor.value.lerp(_targetHorizonColor.setHex(0x334155), dt * 0.9);
        this.updateWeatherParticles(dt, heroZ, now, 'rain', 0xbae6fd, 0.24, 0.78);
      }
    } else if (this.dynamicWeather === 'Meteor Shower') {
      this.currentWeatherType = 'meteors';
      this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, 1.1, dt * 4);
      if (this.activeLevelConfig.id !== ENDLESS_LEVEL_ID) {
        this.currentAtmosphereLabel = 'Meteor Shower · Aurora';
        this.skyUniforms.uTopColor.value.lerp(_targetSkyColor.setHex(0x090524), dt * 0.85);
        this.skyUniforms.uHorizonColor.value.lerp(_targetHorizonColor.setHex(0x312e81), dt * 0.85);
        this.skyUniforms.uStarOpacity.value = THREE.MathUtils.lerp(this.skyUniforms.uStarOpacity.value, 0.95, dt * 0.85);
        this.updateWeatherParticles(dt, heroZ, now, 'meteors', 0x7dd3fc, 0.36, 0.92);
      }
    } else if (this.dynamicWeather === 'Solar Storm') {
      this.currentWeatherType = 'solar';
      this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, 1.1, dt * 4);
      if (this.activeLevelConfig.id !== ENDLESS_LEVEL_ID) {
        this.currentAtmosphereLabel = 'Solar Storm · Plasma';
        this.skyUniforms.uHorizonColor.value.lerp(_targetHorizonColor.setHex(0xf97316), dt * 0.85);
        this.skyUniforms.uSunColor.value.lerp(_targetSunColor.setHex(0xfef08a), dt * 0.85);
        this.updateWeatherParticles(dt, heroZ, now, 'solar', 0xfde047, 0.34, 0.88);
      }
    } else if (this.dynamicWeather === 'Golden Hour') {
      this.currentWeatherType = 'embers';
      this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, 1.1, dt * 4);
      if (this.activeLevelConfig.id !== ENDLESS_LEVEL_ID) {
        this.currentAtmosphereLabel = 'Golden Hour · Embers';
        this.skyUniforms.uHorizonColor.value.lerp(_targetHorizonColor.setHex(0xfb923c), dt * 0.9);
        this.updateWeatherParticles(dt, heroZ, now, 'embers', 0xfde047, 0.3, 0.78);
      }
    } else {
      this.currentWeatherType = 'clear';
      this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, 1.1, dt * 4);
      if (this.activeLevelConfig.id !== ENDLESS_LEVEL_ID) {
        this.currentAtmosphereLabel = 'Clear Sky · Aurora';
        this.updateWeatherParticles(dt, heroZ, now, 'clear', 0xffffff, 0.25, 0);
      }
    }
  }

  private updateWeatherStructures3D(
    dt: number,
    heroZ: number,
    now: number,
    auroraLevel: number,
    nebulaLevel: number
  ) {
    const blend = Math.min(1, dt * 2.2);
    const stormActive =
      this.dynamicWeather === 'Thunderstorm' || this.dynamicWeather === 'Solar Storm';
    // Keep volumetric haze/curtains crisp & subtle (zero smoky pollution wash)
    const targetStormOpacity = this.dynamicWeather === 'Thunderstorm' ? 0.52 : this.dynamicWeather === 'Solar Storm' ? 0.36 : 0;

    let anyStormVisible = stormActive;
    for (let i = 0; i < this.stormClouds.length; i++) {
      const sc = this.stormClouds[i];
      if (sc.z < heroZ - 35) {
        sc.z += this.stormClouds.length * 24;
      }
      sc.shellMat.opacity = THREE.MathUtils.lerp(sc.shellMat.opacity, targetStormOpacity, blend);
      const flashBoost = this.lightningFlashIntensity * 0.92;
      const targetCoreOp =
        this.dynamicWeather === 'Thunderstorm'
          ? 0.22 + flashBoost
          : this.dynamicWeather === 'Solar Storm'
          ? 0.32 + 0.14 * Math.sin(now * 3.0 + sc.phase)
          : 0;
      sc.coreMat.opacity = THREE.MathUtils.lerp(sc.coreMat.opacity, targetCoreOp, Math.min(1, dt * 8));
      sc.coreMat.color.setHex(this.dynamicWeather === 'Solar Storm' ? 0xfb923c : 0x7dd3fc);
      if (sc.shellMat.opacity > 0.03) anyStormVisible = true;
      sc.group.position.set(
        sc.baseX + Math.sin(now * sc.driftSpeed + sc.phase) * 1.4,
        sc.baseY + Math.cos(now * 0.9 + sc.phase) * 0.55,
        sc.z
      );
    }
    this.stormCloudGroup.visible = anyStormVisible;

    // 3D Aurora Ribbon Curtains along left/right sky corridors
    const targetAuroraOp =
      this.dynamicWeather === 'Clear Sky' ? 0 : Math.min(0.45, auroraLevel * 0.42);
    let anyAuroraVisible = targetAuroraOp > 0.03;
    for (let i = 0; i < this.auroraCurtains.length; i++) {
      const ac = this.auroraCurtains[i];
      if (ac.z < heroZ - 55) {
        ac.z += this.auroraCurtains.length * 32;
      }
      const waveShimmer = 0.78 + 0.22 * Math.sin(now * 1.55 + ac.phase);
      ac.mat.opacity = THREE.MathUtils.lerp(ac.mat.opacity, targetAuroraOp * waveShimmer, blend);
      if (ac.mat.opacity > 0.03) anyAuroraVisible = true;
      ac.mesh.position.set(
        ac.baseX + Math.sin(now * 0.45 + ac.phase) * 1.8,
        ac.baseY + Math.sin(now * 0.8 + ac.phase) * 0.9,
        ac.z
      );
    }
    this.auroraCurtainGroup.visible = anyAuroraVisible;

    // 3D Starry Nebula Mist & Twinkling Star Clusters
    const targetNebulaOp =
      this.dynamicWeather === 'Neon Nebula'
        ? 0.34
        : this.dynamicWeather === 'Meteor Shower'
        ? 0.26
        : nebulaLevel * 0.28;
    let anyNebulaVisible = targetNebulaOp > 0.03;
    for (let i = 0; i < this.nebulaClusters.length; i++) {
      const nc = this.nebulaClusters[i];
      if (nc.z < heroZ - 45) {
        nc.z += this.nebulaClusters.length * 26;
      }
      nc.hazeMat.opacity = THREE.MathUtils.lerp(nc.hazeMat.opacity, targetNebulaOp, blend);
      const starPulse = 0.65 + 0.35 * Math.sin(now * 3.2 + nc.phase);
      nc.starMat.opacity = THREE.MathUtils.lerp(
        nc.starMat.opacity,
        Math.min(0.95, targetNebulaOp * 1.25 * starPulse),
        blend
      );
      if (nc.hazeMat.opacity > 0.03) anyNebulaVisible = true;
      nc.group.position.set(
        nc.baseX + Math.cos(now * 0.4 + nc.phase) * 1.2,
        nc.baseY + Math.sin(now * 0.65 + nc.phase) * 0.85,
        nc.z
      );
      nc.group.rotation.z = Math.sin(now * 0.35 + nc.phase) * 0.16;
    }
    this.nebulaClusterGroup.visible = anyNebulaVisible;
  }

  private updateAdventureDayCycle(dt: number, heroZ: number) {
    if (
      !this.activeLevelConfig ||
      this.activeLevelConfig.id === BOSS_RUSH_LEVEL_ID ||
      (this.activeLevelConfig.id >= 1 && this.activeLevelConfig.id <= 5)
    ) {
      return;
    }

    // Smooth Sunset -> Twilight -> Starlight -> Aurora Night cycle across stage distance (or 800m loops in Endless)
    const cycleSpan =
      this.activeLevelConfig.id === ENDLESS_LEVEL_ID
        ? 800
        : Math.max(220, this.activeLevelConfig.trackLength);
    const progress =
      this.activeLevelConfig.id === ENDLESS_LEVEL_ID
        ? (Math.max(0, heroZ) % cycleSpan) / cycleSpan
        : THREE.MathUtils.clamp(heroZ / cycleSpan, 0, 1);

    this.skyPhaseLabel =
      progress < 0.25
        ? 'Sunset'
        : progress < 0.52
        ? 'Twilight'
        : progress < 0.78
        ? 'Starlight'
        : 'Aurora Night';

    const scaled = progress * (DAY_CYCLE_KEYFRAMES.length - 1);
    const idxA = Math.min(DAY_CYCLE_KEYFRAMES.length - 1, Math.floor(scaled));
    const idxB = Math.min(DAY_CYCLE_KEYFRAMES.length - 1, idxA + 1);
    const alpha = scaled - idxA;
    const kfA = DAY_CYCLE_KEYFRAMES[idxA];
    const kfB = DAY_CYCLE_KEYFRAMES[idxB];

    const blend = Math.min(1, dt * 2.0);
    const auroraTarget = progress >= 0.65 ? Math.min(1, 0.35 + (progress - 0.65) * 1.85) : 0.14;
    this.skyUniforms.uAuroraIntensity.value = THREE.MathUtils.lerp(
      this.skyUniforms.uAuroraIntensity.value,
      Math.max(this.skyUniforms.uAuroraIntensity.value, auroraTarget),
      blend
    );

    if (this.activeLevelConfig.id === ENDLESS_LEVEL_ID || this.bonusRealmTimer > 0) {
      return;
    }

    if (this.worldThemeId !== 'default') {
      const preset = getWorldThemePreset(this.worldThemeId);
      const blendTheme = Math.min(1, dt * 1.4);
      this.skyUniforms.uTopColor.value.lerp(_targetSkyColor.setHex(preset.skyTopHex), blendTheme);
      this.skyUniforms.uHorizonColor.value.lerp(
        _targetHorizonColor.setHex(preset.skyHorizonHex),
        blendTheme
      );
      this.skyUniforms.uBottomColor.value.lerp(
        _targetBottomColor.setHex(preset.skyBottomHex),
        blendTheme
      );
      this.skyUniforms.uSunColor.value.lerp(_targetSunColor.setHex(preset.sunHex), blendTheme);
      this.skyUniforms.uStarOpacity.value = THREE.MathUtils.lerp(
        this.skyUniforms.uStarOpacity.value,
        preset.starOpacity,
        blendTheme
      );
      if (this.scene.background instanceof THREE.Color) {
        this.scene.background.lerp(_targetSkyColor, blendTheme);
      }
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.lerp(_targetFogColor.setHex(preset.fogHex), blendTheme);
      }
      return;
    }

    // Blend level signature color with Sunset -> Twilight -> Starlight -> Aurora Night skybox
    _lerpA.setHex(kfA.top);
    _lerpB.setHex(kfB.top);
    _targetSkyColor.copy(_lerpA).lerp(_lerpB, alpha);
    _lerpA.set(this.activeLevelConfig.skyColors.top);
    _targetSkyColor.lerp(_lerpA, 0.22);

    _lerpA.setHex(kfA.horizon);
    _lerpB.setHex(kfB.horizon);
    _targetHorizonColor.copy(_lerpA).lerp(_lerpB, alpha);
    _lerpA.set(this.activeLevelConfig.skyColors.bottom);
    _targetHorizonColor.lerp(_lerpA, 0.22);

    _lerpA.setHex(kfA.bottom);
    _lerpB.setHex(kfB.bottom);
    _targetBottomColor.copy(_lerpA).lerp(_lerpB, alpha);

    _lerpA.setHex(kfA.sun);
    _lerpB.setHex(kfB.sun);
    _targetSunColor.copy(_lerpA).lerp(_lerpB, alpha);

    _lerpA.setHex(kfA.fog);
    _lerpB.setHex(kfB.fog);
    _targetFogColor.copy(_lerpA).lerp(_lerpB, alpha);
    _lerpA.set(this.activeLevelConfig.skyColors.fog);
    _targetFogColor.lerp(_lerpA, 0.25);

    _targetSunDir
      .set(
        THREE.MathUtils.lerp(kfA.sunDir[0], kfB.sunDir[0], alpha),
        THREE.MathUtils.lerp(kfA.sunDir[1], kfB.sunDir[1], alpha),
        THREE.MathUtils.lerp(kfA.sunDir[2], kfB.sunDir[2], alpha)
      )
      .normalize();

    this.skyUniforms.uTopColor.value.lerp(_targetSkyColor, blend);
    this.skyUniforms.uHorizonColor.value.lerp(_targetHorizonColor, blend);
    this.skyUniforms.uBottomColor.value.lerp(_targetBottomColor, blend);
    this.skyUniforms.uSunColor.value.lerp(_targetSunColor, blend);
    this.skyUniforms.uSunDirection.value.lerp(_targetSunDir, blend).normalize();
    this.skyUniforms.uSunIntensity.value = THREE.MathUtils.lerp(
      this.skyUniforms.uSunIntensity.value,
      THREE.MathUtils.lerp(kfA.sunIntensity, kfB.sunIntensity, alpha),
      blend
    );
    this.skyUniforms.uStarOpacity.value = THREE.MathUtils.lerp(
      this.skyUniforms.uStarOpacity.value,
      THREE.MathUtils.lerp(kfA.starOpacity, kfB.starOpacity, alpha),
      blend
    );

    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.lerp(_targetSkyColor, blend);
    }
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.lerp(_targetFogColor, blend);
    }
    this.dirLight.color.lerp(_targetSunColor, blend);
    this.dirLight.intensity = THREE.MathUtils.lerp(
      this.dirLight.intensity,
      THREE.MathUtils.lerp(kfA.dirIntensity, kfB.dirIntensity, alpha),
      blend
    );
    _lerpA.setHex(kfA.hemiSky);
    _lerpB.setHex(kfB.hemiSky);
    _targetHemiSky.copy(_lerpA).lerp(_lerpB, alpha);
    this.hemiLight.color.lerp(_targetHemiSky, blend);

    _lerpA.setHex(kfA.hemiGround);
    _lerpB.setHex(kfB.hemiGround);
    _targetHemiGround.copy(_lerpA).lerp(_lerpB, alpha);
    this.hemiLight.groundColor.lerp(_targetHemiGround, blend);
  }

  private updateEndlessAtmosphere(dt: number, heroZ: number, now: number) {
    if (!this.activeLevelConfig || this.activeLevelConfig.id !== ENDLESS_LEVEL_ID) {
      return;
    }

    const distanceCycle = Math.floor(Math.max(0, heroZ) / 300);
    const presetIdx =
      (distanceCycle + this.manualAtmosphereOffset) % ENDLESS_ATMOSPHERES.length;
    this.currentAtmosphereIndex = presetIdx;
    const preset = ENDLESS_ATMOSPHERES[presetIdx];
    this.currentAtmosphereLabel = `${this.dynamicWeather} · ${preset.label.split('·')[0].trim()}`;

    const activeKind: WeatherKind =
      this.dynamicWeather === 'Aurora Borealis'
        ? 'snow'
        : this.dynamicWeather === 'Neon Nebula'
        ? 'nebula'
        : this.dynamicWeather === 'Thunderstorm'
        ? 'rain'
        : this.dynamicWeather === 'Meteor Shower'
        ? 'meteors'
        : this.dynamicWeather === 'Solar Storm'
        ? 'solar'
        : this.dynamicWeather === 'Golden Hour'
        ? 'embers'
        : preset.weather;

    this.currentWeatherType = activeKind;
    const blend = Math.min(1, dt * 1.25);

    const targetTopHex =
      activeKind === 'nebula' ? 0x0b0422 : activeKind === 'meteors' ? 0x090524 : preset.skyTop;
    const targetHorizonHex =
      activeKind === 'nebula'
        ? 0xa21caf
        : activeKind === 'solar'
        ? 0xf59e0b
        : activeKind === 'meteors'
        ? 0x312e81
        : preset.skyHorizon;
    const targetSunHex =
      activeKind === 'nebula' ? 0x67e8f9 : activeKind === 'solar' ? 0xfef08a : preset.sun;
    const targetFogHex =
      activeKind === 'nebula' ? 0x701a75 : activeKind === 'meteors' ? 0x4338ca : preset.fog;
    const targetStarOpacity =
      activeKind === 'nebula' || activeKind === 'meteors' ? 0.94 : preset.starOpacity;

    _targetSkyColor.setHex(targetTopHex);
    _targetHorizonColor.setHex(targetHorizonHex);
    _targetBottomColor.setHex(preset.skyBottom);
    _targetSunColor.setHex(targetSunHex);
    _targetSunDir
      .set(preset.sunDir[0], preset.sunDir[1], preset.sunDir[2])
      .normalize();

    this.skyUniforms.uTopColor.value.lerp(_targetSkyColor, blend);
    this.skyUniforms.uHorizonColor.value.lerp(_targetHorizonColor, blend);
    this.skyUniforms.uBottomColor.value.lerp(_targetBottomColor, blend);
    this.skyUniforms.uSunColor.value.lerp(_targetSunColor, blend);
    this.skyUniforms.uSunDirection.value.lerp(_targetSunDir, blend).normalize();
    this.skyUniforms.uSunIntensity.value = THREE.MathUtils.lerp(
      this.skyUniforms.uSunIntensity.value,
      preset.sunIntensity,
      blend
    );
    this.skyUniforms.uStarOpacity.value = THREE.MathUtils.lerp(
      this.skyUniforms.uStarOpacity.value,
      targetStarOpacity,
      blend
    );

    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.lerp(_targetSkyColor, blend);
    }
    if (this.scene.fog instanceof THREE.Fog) {
      _targetFogColor.setHex(targetFogHex);
      this.scene.fog.color.lerp(_targetFogColor, blend);
      this.scene.fog.near = 265;
      const targetFar = preset.weather === 'rain' ? 600 : 680;
      this.scene.fog.far = THREE.MathUtils.lerp(this.scene.fog.far, targetFar, blend);
    }

    this.dirLight.color.lerp(_targetSunColor, blend);
    this.dirLight.intensity = THREE.MathUtils.lerp(
      this.dirLight.intensity,
      preset.dirIntensity,
      blend
    );

    _targetHemiSky.setHex(preset.hemiSky);
    this.hemiLight.color.lerp(_targetHemiSky, blend);
    _targetHemiGround.setHex(preset.hemiGround);
    this.hemiLight.groundColor.lerp(_targetHemiGround, blend);

    const pColor =
      activeKind === 'nebula'
        ? 0xe879f9
        : activeKind === 'rain'
        ? 0xbae6fd
        : activeKind === 'meteors'
        ? 0x7dd3fc
        : activeKind === 'solar'
        ? 0xfde047
        : activeKind === 'embers'
        ? 0xfdba74
        : preset.particleColor;
    const pSize =
      activeKind === 'nebula'
        ? 0.38
        : activeKind === 'rain'
        ? 0.24
        : activeKind === 'meteors'
        ? 0.36
        : activeKind === 'solar'
        ? 0.34
        : activeKind === 'embers'
        ? 0.31
        : preset.particleSize;
    const pOpacity =
      activeKind === 'clear'
        ? 0
        : activeKind === 'rain'
        ? 0.78
        : activeKind === 'nebula' || activeKind === 'meteors' || activeKind === 'solar'
        ? 0.9
        : preset.particleOpacity || 0.8;

    this.updateWeatherParticles(dt, heroZ, now, activeKind, pColor, pSize, pOpacity);
  }

  // --- Dynamic World Tick Update ---
  public update(dt: number, heroZ: number) {
    // 0. Stream new segments ahead & recycle passed scenery
    this.streamWorldAhead(heroZ);
    this.cleanupBehind(heroZ);

    // Keep shadow frustum locked cleanly around the runner at any distance
    this.dirLight.position.set(20, 48, heroZ - 18);
    this.dirLight.target.position.set(0, 0, heroZ + 12);

    const now = performance.now() * 0.001;
    this.skyUniforms.uTime.value = now;
    this.skyDome.position.copy(this.camera.position);

    // Bonus Sky Realm warp sky override
    if (this.bonusRealmTimer > 0) {
      this.bonusRealmTimer = Math.max(0, this.bonusRealmTimer - dt);
      const blendRealm = Math.min(1, dt * 3.0);
      const topHex =
        this.bonusRealmKind === 'golden_nebula'
          ? 0x451a03
          : this.bonusRealmKind === 'crystal_aurora'
          ? 0x064e3b
          : 0x3b0764;
      const horizonHex =
        this.bonusRealmKind === 'golden_nebula'
          ? 0xfacc15
          : this.bonusRealmKind === 'crystal_aurora'
          ? 0x34d399
          : 0xe879f9;
      this.skyUniforms.uTopColor.value.lerp(_targetSkyColor.setHex(topHex), blendRealm);
      this.skyUniforms.uHorizonColor.value.lerp(_targetHorizonColor.setHex(horizonHex), blendRealm);
      this.skyUniforms.uAuroraIntensity.value = THREE.MathUtils.lerp(
        this.skyUniforms.uAuroraIntensity.value,
        1.0,
        blendRealm
      );
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.lerp(_targetFogColor.setHex(horizonHex), blendRealm * 0.65);
      }
      if (this.bonusRealmTimer <= 0) {
        this.bonusRealmKind = null;
        this.bonusRealmLabel = '';
      }
    }

    this.updateAdventureDayCycle(dt, heroZ);
    this.updateDynamicGameplayWeather(dt, heroZ, now);
    this.updateEndlessAtmosphere(dt, heroZ, now);

    // Giant Sky Boss Pursuit trigger & update during Adventure Stage 2+ & Endless runs (when no arena boss active)
    if (
      this.activeLevelConfig &&
      !this.boss &&
      this.activeLevelConfig.id !== 0 &&
      this.activeLevelConfig.id !== BOSS_RUSH_LEVEL_ID &&
      this.activeLevelConfig.id !== ELITE_BOSS_LEVEL_ID &&
      this.activeLevelConfig.id !== DAILY_RAID_LEVEL_ID
    ) {
      if (!this.pursuitBoss && this.bonusRealmTimer <= 0) {
        if (this.activeLevelConfig.id === ENDLESS_LEVEL_ID) {
          if (heroZ >= this.nextPursuitTriggerZ) {
            this.nextPursuitTriggerZ = heroZ + 260;
            this.spawnPursuitBoss(heroZ);
          }
        } else if (
          this.activeLevelConfig.id >= 6 &&
          !this.pursuitTriggeredAdventure &&
          heroZ >= this.activeLevelConfig.trackLength * 0.52 &&
          heroZ <= this.activeLevelConfig.trackLength - 65
        ) {
          this.pursuitTriggeredAdventure = true;
          this.spawnPursuitBoss(heroZ);
        }
      }
    }

    if (this.pursuitBoss && this.pursuitBoss.active) {
      const pb = this.pursuitBoss;
      pb.phaseTimer += dt;
      pb.durationRemaining = Math.max(0, pb.durationRemaining - dt);
      const targetX = pb.lane * 2.6;
      pb.group.position.x = THREE.MathUtils.damp(pb.group.position.x, targetX, 5.5, dt);
      pb.group.position.y = 4.6 + Math.sin(now * 2.7) * 0.55;
      pb.group.position.z = THREE.MathUtils.damp(pb.group.position.z, heroZ + 17.5, 12, dt);
      pb.auraRing.rotation.z += dt * 2.8;
      pb.wingLeft.rotation.z = 0.35 + Math.sin(now * 5.2) * 0.14;
      pb.wingRight.rotation.z = -0.35 - Math.sin(now * 5.2) * 0.14;
      pb.coreMesh.scale.setScalar(1 + Math.sin(now * 10) * 0.12);

      if (pb.telegraphTimer > 0) {
        pb.telegraphTimer -= dt;
        pb.telegraphBeam.visible = true;
        pb.telegraphBeam.position.set(0, -2.5, -10.5);
        if (pb.telegraphTimer <= 0) {
          pb.telegraphBeam.visible = false;
          const freeProj = pb.projectiles.find((p) => !p.active);
          if (freeProj) {
            freeProj.active = true;
            freeProj.pos.set(pb.lane * 2.6, 1.25, pb.group.position.z - 2.2);
            freeProj.mesh.position.copy(freeProj.pos);
            freeProj.mesh.visible = true;
            soundManager.playBossAttack();
          }
          const lanes: Array<-1 | 0 | 1> = [-1, 0, 1];
          pb.lane = lanes[(Math.floor(pb.phaseTimer * 3) + 1) % 3];
          pb.strikeCooldown = 1.45;
        }
      } else {
        pb.telegraphBeam.visible = false;
        pb.strikeCooldown -= dt;
        if (pb.strikeCooldown <= 0) {
          pb.telegraphTimer = 0.85;
        }
      }

      if (pb.durationRemaining <= 0) {
        this.disposePursuitBoss();
      }
    }

    // Animate Tutorial semi-transparent hologram guides
    for (const guide of this.tutorialGuides) {
      guide.position.y += Math.sin(now * 3.5 + guide.position.z) * dt * 0.35;
      guide.rotation.y += dt * 1.1;
    }

    // Recycle distant lower clouds ahead (strictly outside central track view)
    let cloudChanged = false;
    for (let i = 0; i < this.cloudData.length; i++) {
      const c = this.cloudData[i];
      if (c.z < heroZ - 60) {
        c.z += 45 * 18;
        _dummy.position.set(c.x, c.y, c.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(c.scale * 1.8, c.scale * 0.72, c.scale * 1.8);
        _dummy.updateMatrix();
        this.cloudsInstanced.setMatrixAt(i, _dummy.matrix);
        cloudChanged = true;
      }
    }
    if (cloudChanged) {
      this.cloudsInstanced.instanceMatrix.needsUpdate = true;
    }

    // Pulse Hover-Glide Thermal Rings cleanly
    for (const gz of this.glideZones) {
      for (const ring of gz.ringMeshes) {
        ring.rotation.z += dt * 1.8;
      }
    }

    // Pulse Wall-Run neon chevrons
    for (const wr of this.wallRuns) {
      for (let i = 0; i < wr.chevronMeshes.length; i++) {
        const chev = wr.chevronMeshes[i];
        const wave = 0.55 + 0.45 * Math.sin(now * 9 - i * 0.9);
        chev.scale.y = 0.85 + wave * 0.25;
      }
    }

    // Rotate & tick Timed Speed-Gate Rings
    for (const gate of this.speedGates) {
      if (gate.triggered || gate.expired) continue;
      gate.outerRing.rotation.z += dt * 2.2;
      gate.timerRing.rotation.z -= dt * 3.1;
      const distAhead = gate.z - heroZ;
      if (distAhead < 65 && distAhead > -4) {
        gate.countdown = Math.max(0, gate.countdown - dt);
        const frac = gate.countdown / gate.maxCountdown;
        gate.timerRing.scale.setScalar(0.55 + frac * 0.5);
        if (gate.countdown <= 0) {
          gate.expired = true;
          gate.mesh.visible = false;
        }
      }
    }

    // Pulse Ghost Runner halo gently
    if (this.ghostRunnerGroup?.visible && this.ghostHaloRing) {
      const gScale = 1 + Math.sin(now * 6) * 0.14;
      this.ghostHaloRing.scale.set(gScale, gScale, 1);
    }

    // Pulse Grapple Anchor rings & Gravity Tunnel arches
    for (const ga of this.grappleAnchors) {
      ga.ring.rotation.z += dt * 2.4;
      const gScale = 0.92 + Math.sin(now * 6 + ga.z) * 0.12;
      ga.ring.scale.setScalar(gScale);
    }
    for (const gt of this.gravityTunnels) {
      for (const arch of gt.archMeshes) {
        arch.rotation.z += dt * 1.1;
      }
    }
    for (const sd of this.supplyDrops) {
      if (sd.collected) continue;
      sd.crateMesh.rotation.y += dt * 2.2;
      sd.crateMesh.rotation.x = Math.sin(now * 3.5) * 0.25;
      sd.ringMesh.rotation.z -= dt * 3.0;
      sd.mesh.position.y = sd.y + Math.sin(now * 4.5 + sd.z) * 0.28;
    }
    for (const hb of this.hoverBikeZones) {
      for (let i = 0; i < hb.archMeshes.length; i++) {
        const s = 0.96 + Math.sin(now * 8 - i * 1.1) * 0.06;
        hb.archMeshes[i].scale.set(s, s, 1);
      }
    }

    // Animate Storm Weather Hazards (telegraphed lightning strikes & crosswind ribbons)
    for (const ls of this.lightningStrikes) {
      const cycle = ((now * 1.15 + ls.phase) % 2.4 + 2.4) % 2.4;
      ls.boltActive = cycle >= 1.85;
      ls.boltMesh.visible = ls.boltActive;
      const mat = ls.ringMesh.material as THREE.MeshBasicMaterial;
      if (ls.boltActive) {
        mat.color.setHex(0xfef08a);
        ls.ringMesh.scale.setScalar(1.18);
        ls.boltMesh.scale.set(0.85 + Math.sin(now * 45) * 0.25, 1, 0.85 + Math.cos(now * 45) * 0.25);
      } else {
        const charge = cycle / 1.85;
        mat.color.setHex(charge > 0.72 ? 0xf59e0b : 0x38bdf8);
        ls.ringMesh.scale.setScalar(0.65 + charge * 0.48);
      }
    }

    for (const wg of this.windGustZones) {
      for (let i = 0; i < wg.ribbonMeshes.length; i++) {
        const m = wg.ribbonMeshes[i];
        m.position.x += wg.dir * dt * 11.5;
        if (wg.dir > 0 && m.position.x > 4.6) m.position.x = -4.6;
        if (wg.dir < 0 && m.position.x < -4.6) m.position.x = 4.6;
      }
    }

    for (const pg of this.portalGates) {
      if (pg.entered) continue;
      pg.ringMesh.rotation.z += dt * 2.8;
      const pulse = 1 + Math.sin(now * 5 + pg.z) * 0.06;
      pg.ringMesh.scale.setScalar(pulse);
    }

    for (const ez of this.energyZiplines) {
      for (let i = 0; i < ez.chevronRings.length; i++) {
        const ring = ez.chevronRings[i];
        ring.rotation.z += dt * 2.2;
        const p = 0.92 + Math.sin(now * 7 + i * 1.1) * 0.14;
        ring.scale.setScalar(p);
      }
    }

    for (const jr of this.jetpackRings) {
      if (jr.claimed) continue;
      jr.outerRing.rotation.z += dt * 3.2;
      jr.innerRing.rotation.z -= dt * 4.8;
      const p = 0.96 + Math.sin(now * 6.5 + jr.z) * 0.09;
      jr.mesh.scale.setScalar(p);
    }

    // Update Ultimate Meteor Rain VFX
    for (let i = this.activeMeteors.length - 1; i >= 0; i--) {
      const m = this.activeMeteors[i];
      m.mesh.position.addScaledVector(m.vel, dt);
      m.life -= dt;
      if (m.mesh.position.y <= m.targetY || m.life <= 0) {
        this.emitSparkRing(m.mesh.position, 0xf97316, 5.2, 0.42);
        this.scene.remove(m.mesh);
        this.disposeObject3D(m.mesh);
        this.activeMeteors.splice(i, 1);
      }
    }

    // Update Ultimate Solar Nova / Chrono Pulse rings
    for (let i = this.activeNovaRings.length - 1; i >= 0; i--) {
      const nr = this.activeNovaRings[i];
      nr.life -= dt;
      const progress = 1 - Math.max(0, nr.life / nr.maxLife);
      nr.mesh.scale.setScalar(1 + progress * nr.speed * 0.38);
      nr.mesh.position.z += dt * 16;
      const mat = nr.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, (1 - progress) * 0.95);
      if (nr.life <= 0) {
        this.scene.remove(nr.mesh);
        this.disposeObject3D(nr.mesh);
        this.activeNovaRings.splice(i, 1);
      }
    }

    // Recycle distant floating islands ahead
    for (const isl of this.distantIslands) {
      if (isl.position.z < heroZ - 80) {
        isl.position.z += 14 * 45;
      }
    }

    // 1. Rotate & bob collectibles
    for (const c of this.collectibles) {
      if (!c.collected) {
        c.mesh.rotation.y += dt * 3.0;
      }
    }

    // 2. Update active burst spark particles (Single InstancedMesh update pass) & shock rings
    if (this.activeParticles.length > 0) {
      for (let i = this.activeParticles.length - 1; i >= 0; i--) {
        const p = this.activeParticles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particleInstanced.setMatrixAt(p.index, _zeroMatrix);
          this.activeParticles.splice(i, 1);
        } else {
          p.pos.addScaledVector(p.vel, dt);
          p.vel.y -= p.gravity * dt;
          p.rot.x += p.spin.x * dt;
          p.rot.y += p.spin.y * dt;
          p.rot.z += p.spin.z * dt;
          const alpha = Math.max(0.05, p.life / p.maxLife);
          _pDummy.position.copy(p.pos);
          _pDummy.rotation.copy(p.rot);
          _pDummy.scale.copy(p.scaleVec).multiplyScalar(alpha * 1.15);
          _pDummy.updateMatrix();
          this.particleInstanced.setMatrixAt(p.index, _pDummy.matrix);
        }
      }
      this.particleInstanced.instanceMatrix.needsUpdate = true;
    }

    // 2b. Update hyper-speed Neon Ribbon Streaks (Single InstancedMesh update pass)
    if (this.activeNeonStreaks.length > 0) {
      for (let i = this.activeNeonStreaks.length - 1; i >= 0; i--) {
        const s = this.activeNeonStreaks[i];
        s.life -= dt;
        if (s.life <= 0) {
          this.neonStreakInstanced.setMatrixAt(s.index, _zeroMatrix);
          this.activeNeonStreaks.splice(i, 1);
        } else {
          s.pos.addScaledVector(s.vel, dt);
          s.rot.z += s.spin.z * dt;
          const alpha = Math.max(0.05, s.life / s.maxLife);
          _pDummy.position.copy(s.pos);
          _pDummy.rotation.copy(s.rot);
          _pDummy.scale.set(
            s.scaleVec.x * alpha,
            s.scaleVec.y * alpha,
            s.scaleVec.z * (0.55 + alpha * 0.8)
          );
          _pDummy.updateMatrix();
          this.neonStreakInstanced.setMatrixAt(s.index, _pDummy.matrix);
        }
      }
      this.neonStreakInstanced.instanceMatrix.needsUpdate = true;
    }

    // 2c. Update multi-layered 3D Rift Dash Explosion Shockwaves
    for (let i = this.activeDashShockwaves.length - 1; i >= 0; i--) {
      const sw = this.activeDashShockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        sw.group.visible = false;
        this.activeDashShockwaves.splice(i, 1);
      } else {
        const progress = 1 - sw.life / sw.maxLife;
        const eased = 1 - Math.pow(1 - progress, 2.6);
        const scale = 0.65 + eased * sw.maxScale;
        sw.group.scale.setScalar(scale);
        sw.group.position.z += dt * 4.5;
        sw.torusMesh.rotation.z += dt * 5.2;

        const fade = Math.max(0, 1 - progress);
        (sw.torusMesh.material as THREE.MeshBasicMaterial).opacity = fade * 0.92;
        (sw.groundRingMesh.material as THREE.MeshBasicMaterial).opacity = fade * 0.85;
        (sw.coreHaloMesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - progress * 1.65);
        sw.coreHaloMesh.scale.setScalar(0.8 + progress * 0.9);
      }
    }

    for (let i = this.activeSparkRings.length - 1; i >= 0; i--) {
      const r = this.activeSparkRings[i];
      r.life -= dt;
      if (r.life <= 0) {
        r.mesh.visible = false;
        this.activeSparkRings.splice(i, 1);
      } else {
        const t = 1 - r.life / r.maxLife;
        const scale = 0.5 + t * r.maxScale;
        r.mesh.scale.setScalar(scale);
        r.mesh.lookAt(this.camera.position);
        (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.9;
      }
    }

    // 3. Animate obstacles (including patrolling Sweeper Drones & oscillating Pulse Barriers)
    for (const obs of this.obstacles) {
      if (!obs.isActive) continue;
      if (obs.type === 'blade') {
        obs.mesh.rotation.y += dt * (obs.rotationSpeed || 4);
      } else if (obs.type === 'roller') {
        obs.mesh.rotation.x += dt * (obs.rotationSpeed || 5);
      } else if (obs.type === 'rift_gate') {
        obs.mesh.position.y = 1.8 + Math.sin(now * 3 + obs.z * 0.1) * 0.12;
      } else if (obs.type === 'sweeper_drone') {
        const patrolX =
          Math.sin(now * (obs.motionSpeed || 2.4) + (obs.motionPhase || 0)) *
          (obs.motionRange || 2.5);
        const hoverY = (obs.baseY ?? 1.35) + Math.sin(now * 4.5 + obs.z * 0.2) * 0.16;
        obs.mesh.position.x = patrolX;
        obs.mesh.position.y = hoverY;
        obs.mesh.rotation.y += dt * (obs.rotationSpeed || 5.2);
        if (obs.boxHalfSize) {
          obs.box.min.set(
            patrolX - obs.boxHalfSize.x,
            hoverY - obs.boxHalfSize.y,
            obs.z - obs.boxHalfSize.z
          );
          obs.box.max.set(
            patrolX + obs.boxHalfSize.x,
            hoverY + obs.boxHalfSize.y,
            obs.z + obs.boxHalfSize.z
          );
        }
      } else if (obs.type === 'pulse_barrier') {
        const pulseY =
          (obs.baseY ?? 1.2) +
          Math.sin(now * (obs.motionSpeed || 3.0) + (obs.motionPhase || 0)) *
            (obs.motionRange || 0.68);
        const beamChild = obs.mesh.children[2];
        if (beamChild) {
          beamChild.position.y = pulseY - (obs.baseY ?? 1.2);
        }
        if (obs.boxHalfSize) {
          const cx = obs.baseX ?? obs.mesh.position.x;
          obs.box.min.set(cx - obs.boxHalfSize.x, pulseY - obs.boxHalfSize.y, obs.z - obs.boxHalfSize.z);
          obs.box.max.set(cx + obs.boxHalfSize.x, pulseY + obs.boxHalfSize.y, obs.z + obs.boxHalfSize.z);
        }
      } else if (obs.type === 'crusher_piston') {
        const pistonY =
          (obs.baseY ?? 2.35) +
          Math.sin(now * (obs.motionSpeed || 2.55) + (obs.motionPhase || 0)) *
            (obs.motionRange || 1.42);
        const headChild = obs.mesh.children[0];
        if (headChild) {
          headChild.position.y = pistonY;
        }
        const padChild = obs.mesh.children[1];
        if (padChild) {
          const warningScale = pistonY < 1.85 ? 1.32 : 0.88;
          padChild.scale.setScalar(warningScale);
        }
        if (obs.boxHalfSize) {
          const cx = obs.baseX ?? obs.mesh.position.x;
          obs.box.min.set(cx - obs.boxHalfSize.x, pistonY - obs.boxHalfSize.y, obs.z - obs.boxHalfSize.z);
          obs.box.max.set(cx + obs.boxHalfSize.x, pistonY + obs.boxHalfSize.y, obs.z + obs.boxHalfSize.z);
        }
      } else if (obs.type === 'shock_ring') {
        const ringX =
          (obs.baseX ?? 0) +
          Math.sin(now * (obs.motionSpeed || 2.35) + (obs.motionPhase || 0)) *
            (obs.motionRange || 2.3);
        const clampedX = Math.max(-2.7, Math.min(2.7, ringX));
        const ringY = obs.baseY ?? 1.38;
        obs.mesh.position.x = clampedX;
        obs.mesh.rotation.z += dt * (obs.rotationSpeed || 4.8);
        if (obs.boxHalfSize) {
          obs.box.min.set(clampedX - obs.boxHalfSize.x, ringY - obs.boxHalfSize.y, obs.z - obs.boxHalfSize.z);
          obs.box.max.set(clampedX + obs.boxHalfSize.x, ringY + obs.boxHalfSize.y, obs.z + obs.boxHalfSize.z);
        }
      } else if (obs.type === 'plasma_mine') {
        const mineY =
          (obs.baseY ?? 1.35) +
          Math.sin(now * (obs.motionSpeed || 2.6) + (obs.motionPhase || 0)) *
            (obs.motionRange || 0.45);
        obs.mesh.position.y = mineY;
        obs.mesh.rotation.y += dt * (obs.rotationSpeed || 5.2);
        obs.mesh.rotation.x += dt * 2.1;
        if (obs.boxHalfSize) {
          const cx = obs.baseX ?? obs.mesh.position.x;
          obs.box.min.set(cx - obs.boxHalfSize.x, mineY - obs.boxHalfSize.y, obs.z - obs.boxHalfSize.z);
          obs.box.max.set(cx + obs.boxHalfSize.x, mineY + obs.boxHalfSize.y, obs.z + obs.boxHalfSize.z);
        }
      } else if (obs.type === 'surge_ring') {
        obs.mesh.rotation.z += dt * (obs.rotationSpeed || 3.4);
        const pulse = 1 + Math.sin(now * 5 + obs.z * 0.1) * 0.08;
        obs.mesh.scale.setScalar(pulse);
      }
    }

    // 4. Update moving & collapsing platforms
    for (const p of this.platforms) {
      if (p.isMoving && p.initialPos) {
        const offset = Math.sin(now * (p.moveSpeed || 1.5)) * (p.moveRange || 1.8);
        if (p.moveAxis === 'x') {
          p.mesh.position.x = p.initialPos.x + offset;
        } else {
          p.mesh.position.y = p.initialPos.y + offset;
        }
        p.box.setFromObject(p.mesh);
      }

      if (p.isCollapsible && !p.isCollapsed && p.collapseTimer && p.collapseTimer > 0) {
        p.collapseTimer -= dt;
        const baseX = p.initialPos ? p.initialPos.x : 0;
        p.mesh.position.x = baseX + (Math.random() - 0.5) * 0.28;
        p.mesh.position.y = (Math.random() - 0.5) * 0.1;
        if (p.collapseTimer <= 0) {
          p.collapseTimer = 0;
          p.isCollapsed = true;
          p.box.makeEmpty();
          soundManager.playGlassShatter();
          this.spawnGlassShatterShards(p.mesh.position);
        }
      } else if (p.isCollapsible && p.isCollapsed) {
        if (p.mesh.position.y > -120) {
          p.mesh.position.y -= dt * 32;
          p.mesh.rotation.x += dt * 0.55;
        }
      }
    }

    // 5. Rotate finish portal rings
    if (this.finishPortal) {
      this.finishPortal.children[1].rotation.z += dt * 1.5;
      this.finishPortal.children[2].rotation.z -= dt * 2.0;
    }

    // 6. Multi-Phase Elemental Boss Pursuit AI & Dynamic Arena Hazards
    if (this.boss && this.boss.state.active) {
      const b = this.boss;
      const spec = getBossArchetype(b.archetypeIndex);

      // Keep Boss hovering menacingly ahead of runner across Boss Rush / Elite Boss / Campaign Boss Gauntlet
      const targetBossZ = heroZ + 13.5;
      b.group.position.z = THREE.MathUtils.damp(b.group.position.z, targetBossZ, 12, dt);
      b.group.position.x = Math.sin(now * (0.9 + b.state.phase * 0.35)) * 2.3;
      b.group.position.y = 6.2 + Math.sin(now * 2.1) * 0.65;
      b.bodyMesh.rotation.y += dt * (0.55 + b.state.phase * 0.25);
      if (b.crownRing) {
        b.crownRing.rotation.z += dt * (1.2 + b.state.phase * 0.45);
        b.crownRing.rotation.y += dt * 0.6;
      }
      if (b.leftWing && b.rightWing) {
        const flap = Math.sin(now * 4.2) * 0.14;
        b.leftWing.rotation.z = 0.45 + flap;
        b.rightWing.rotation.z = -0.45 - flap;
      }

      // Update Boss Rush / Elite sky aura smoothly to match current Elemental Guardian
      if (
        this.activeLevelConfig?.id === BOSS_RUSH_LEVEL_ID ||
        this.activeLevelConfig?.id === ELITE_BOSS_LEVEL_ID
      ) {
        const blend = Math.min(1, dt * 1.8);
        this.skyUniforms.uTopColor.value.lerp(_targetSkyColor.setHex(spec.skyTopHex), blend);
        this.skyUniforms.uHorizonColor.value.lerp(
          _targetHorizonColor.setHex(spec.skyHorizonHex),
          blend
        );
      }

      // Animate Aegis Shield dome & shootable Weak-Point Pylons
      if (b.shieldMesh) {
        b.shieldMesh.visible = Boolean(b.state.shieldActive);
        if (b.state.shieldActive) {
          b.shieldMesh.rotation.y += dt * 1.4;
          b.shieldMesh.rotation.x += dt * 0.7;
          const pulse = 1.0 + Math.sin(now * 5.2) * 0.04;
          b.shieldMesh.scale.setScalar(pulse);
        }
      }
      for (const wp of b.weakPointNodes) {
        const isTarget = Boolean(b.state.weakPointActive && b.state.weakPointLane === wp.lane);
        wp.group.visible = isTarget || b.state.phase >= 1;
        wp.ringMesh.visible = isTarget;
        const coreMat = wp.coreMesh.material as THREE.MeshBasicMaterial;
        const ringMat = wp.ringMesh.material as THREE.MeshBasicMaterial;
        if (isTarget) {
          coreMat.color.setHex(0xf43f5e);
          ringMat.color.setHex(0xfde047);
          const pulseScale = 1.18 + Math.sin(now * 11) * 0.16;
          wp.group.scale.setScalar(pulseScale);
          wp.ringMesh.rotation.z += dt * 5.5;
          wp.coreMesh.rotation.y += dt * 4.5;
        } else {
          coreMat.color.setHex(0x334155);
          wp.group.scale.setScalar(0.68);
        }
      }

      // Evaluate Multi-Phase threshold transitions (Phase 1 -> Phase 2 -> Phase 3)
      const hpRatio = b.state.currentHealth / Math.max(1, b.state.maxHealth);
      const targetPhase = hpRatio <= 0.33 ? 3 : hpRatio <= 0.66 ? 2 : 1;
      if (targetPhase > b.state.phase) {
        b.state.phase = targetPhase;
        b.state.isStunned = false;
        b.state.attackTimer = 0.6;
        this.activateBossWeakPointAndShield(true);
        soundManager.playBossPhaseShift(targetPhase);
        this.spawnBossHitExplosion(b.group.position, b.coreColorHex, false);
        const burstSw = b.shockwaves.find((s) => !s.active);
        if (burstSw) {
          burstSw.active = true;
          burstSw.radius = 1;
          burstSw.mesh.visible = true;
          burstSw.mesh.position.set(b.group.position.x, 0.25, b.group.position.z - 2);
        }
      }

      // Deterministic hand slam recovery timer (zero setTimeout usage)
      if (b.handSlamTimer > 0) {
        b.handSlamTimer -= dt;
        if (b.handSlamTimer <= 0) {
          b.leftHand.position.y = -1.0;
          b.rightHand.position.y = -1.0;
        }
      }

      if (b.state.isStunned) {
        b.state.stunTimer -= dt;
        b.state.attackPatternLabel = 'Core Exposed · 2.5x Crit!';
        (b.coreMesh.material as THREE.MeshBasicMaterial).color.setHex(0xfde047);
        b.coreMesh.scale.setScalar(1.25 + Math.sin(now * 16) * 0.15);
        if (b.state.stunTimer <= 0) {
          b.state.isStunned = false;
          b.coreMesh.scale.setScalar(1.0);
          (b.coreMesh.material as THREE.MeshBasicMaterial).color.setHex(b.coreColorHex);
          if (!b.state.weakPointActive) {
            this.activateBossWeakPointAndShield(false);
          }
        }
      } else {
        b.coreMesh.scale.setScalar(1.0);
        b.state.attackPatternLabel =
          b.state.phase === 3
            ? b.state.isElite
              ? 'Phase 3 · Laser Matrix + Dual Counter'
              : 'Phase 3 · Overheat Finale'
            : b.state.phase === 2
            ? b.state.isElite
              ? 'Phase 2 · Staggered Lasers & Counter'
              : 'Phase 2 · Dual Hazard Barrage'
            : b.state.isElite
            ? 'Phase 1 · Laser Dodge & Sword Parry'
            : 'Phase 1 · Shockwave & Laser Lock';

        b.state.attackTimer += dt;
        const isBossRushMode = this.activeLevelConfig?.id === BOSS_RUSH_LEVEL_ID;
        const bossNum = b.state.bossNumber || 1;
        const rushCadenceBoost = isBossRushMode ? Math.min(0.85, (bossNum - 1) * 0.12) : 0;
        const projFreqMult = getDifficultyTuning(this.difficultyMode).projectileFreqMult;
        const baseBossInterval =
          (b.state.phase === 3 ? 1.85 : b.state.phase === 2 ? 2.35 : 2.85) - rushCadenceBoost;
        const attackInterval = Math.max(0.75, baseBossInterval / projFreqMult);
        if (b.state.attackTimer >= attackInterval) {
          b.state.attackTimer = 0;
          b.salvoCount += 1;
          b.leftHand.position.y = -4.0;
          if (b.state.phase >= 2) {
            b.rightHand.position.y = -4.0;
          }
          b.handSlamTimer = 0.38;
          soundManager.playBossAttack();

          const freeSw = b.shockwaves.find((s) => !s.active);
          if (freeSw) {
            freeSw.active = true;
            freeSw.radius = 1;
            freeSw.mesh.visible = true;
            freeSw.mesh.position.set(b.group.position.x, 0.25, b.group.position.z - 2.5);
          }

          // Spawn Multi-Phase Laser Grid Dodges & Counter-Orb Strikes with guaranteed open corridor
          const lanes: (-2.6 | 0 | 2.6)[] = [-2.6, 0, 2.6];
          const safeLane = lanes[(b.salvoCount + Math.floor(this.nextRand() * 3)) % lanes.length];
          const dangerLanes = lanes.filter((l) => l !== safeLane);
          const hazardZ = heroZ + 29;
          this.spawnCounter++;
          const orbSpeedScale = 0.86 + 0.14 * projFreqMult;

          if (b.state.phase === 1) {
            if (b.salvoCount % 2 === 0 || b.state.isElite || (isBossRushMode && bossNum >= 2)) {
              this.spawnLaserGrid(dangerLanes[0], 1.4, hazardZ);
              if ((isBossRushMode && bossNum >= 3) || projFreqMult >= 1.45) {
                this.spawnRotatingBlade(dangerLanes[1], 1.3, hazardZ + 2.0);
              }
            } else {
              this.spawnRotatingBlade(dangerLanes[0], 1.3, hazardZ);
            }
            this.spawnEnergyOrb(safeLane, 1.35, hazardZ);
            if (b.state.isElite || b.salvoCount % 2 === 1 || isBossRushMode || projFreqMult >= 1.4) {
              const orbSpeed = Math.min(34, (22 + (bossNum - 1) * 0.8) * orbSpeedScale);
              this.spawnCounterOrb(safeLane, 1.35, b.group.position.z - 1.5, orbSpeed);
            }
          } else if (b.state.phase === 2) {
            // Phase 2: Dual-lane staggered Laser Matrix leaving 1 clear dodge corridor + Counter-Orb
            this.spawnLaserGrid(dangerLanes[0], 1.4, hazardZ);
            if (b.state.isElite || isBossRushMode || projFreqMult >= 1.4) {
              this.spawnLaserGrid(dangerLanes[1], 1.4, hazardZ + (isBossRushMode ? 1.8 : 2.2));
            } else {
              this.spawnRotatingBlade(dangerLanes[1], 1.3, hazardZ + 1.5);
            }
            if ((isBossRushMode && bossNum >= 2 && b.salvoCount % 2 === 0) || projFreqMult >= 1.8) {
              this.spawnSweeperDrone(0, 1.35, hazardZ + 4.5, 2.4, 2.6);
            }
            this.spawnCoinLine(safeLane, 1.0, hazardZ - 1, 3);
            const orbSpeed = Math.min(36, (24 + (bossNum - 1) * 0.9) * orbSpeedScale);
            this.spawnCounterOrb(safeLane, 1.35, b.group.position.z - 1.5, orbSpeed);
          } else {
            // Phase 3: Interlocking Laser Grid Matrix + Twin Counter-Orbs + Overheat Core Stun
            this.spawnLaserGrid(dangerLanes[0], 1.4, hazardZ);
            this.spawnLaserGrid(dangerLanes[1], 1.4, hazardZ + 3.0);
            if ((isBossRushMode && bossNum >= 2) || projFreqMult >= 1.45) {
              this.spawnPulseBarrier(dangerLanes[0], 1.2, hazardZ + 5.2, 3.2);
            }
            if (b.salvoCount % 2 === 0) {
              this.spawnSpikedRoller(safeLane === 0 ? 1.8 : 0, 1.25, hazardZ + 6.2);
            }
            this.spawnEnergyOrb(safeLane, 1.35, hazardZ - 4);
            const orbSpeed = Math.min(38, (26 + (bossNum - 1) * 1.0) * orbSpeedScale);
            this.spawnCounterOrb(safeLane, 1.35, b.group.position.z - 1.2, orbSpeed);
            if (b.state.isElite || (isBossRushMode && bossNum >= 2) || projFreqMult >= 1.45) {
              this.spawnCounterOrb(dangerLanes[0], 1.35, b.group.position.z + 2.2, orbSpeed - 1);
            }
            if (b.salvoCount % 3 === 0) {
              b.state.isStunned = true;
              b.state.stunTimer = 2.4;
            }
          }
        }
      }

      for (const sw of b.shockwaves) {
        if (sw.active) {
          sw.radius += dt * (13 + b.state.phase * 1.5);
          sw.mesh.scale.set(sw.radius, sw.radius, 1);
          const mat = sw.mesh.material as THREE.MeshBasicMaterial;
          mat.opacity = Math.max(0, 1 - sw.radius / sw.maxRadius);
          if (sw.radius >= sw.maxRadius) {
            sw.active = false;
            sw.mesh.visible = false;
          }
        }
      }
    }
  }

  public dispose() {
    this.platforms.forEach((p) => this.disposeObject3D(p.mesh));
    this.skyRails.forEach((r) => this.disposeObject3D(r.mesh));
    this.glideZones.forEach((g) => this.disposeObject3D(g.mesh));
    this.obstacles.forEach((o) => this.disposeObject3D(o.mesh));
    this.collectibles.forEach((c) => this.disposeObject3D(c.mesh));
    this.tutorialGuides.forEach((g) => this.disposeObject3D(g));
    this.portalGates.forEach((pg) => this.disposeObject3D(pg.mesh));
    this.energyZiplines.forEach((ez) => this.disposeObject3D(ez.mesh));
    this.jetpackRings.forEach((jr) => this.disposeObject3D(jr.mesh));
    this.activeMeteors.forEach((m) => this.disposeObject3D(m.mesh));
    this.activeNovaRings.forEach((nr) => this.disposeObject3D(nr.mesh));
    this.disposePursuitBoss();
    if (this.finishPortal) this.disposeObject3D(this.finishPortal);
    this.disposeCurrentBoss();

    this.scene.remove(this.particleInstanced);
    (this.particleInstanced.material as THREE.Material).dispose();
    this.particleInstanced.dispose();

    this.scene.remove(this.neonStreakInstanced);
    (this.neonStreakInstanced.material as THREE.Material).dispose();
    this.neonStreakInstanced.dispose();

    this.sparkRingPool.forEach((r) => {
      this.scene.remove(r.mesh);
      (r.mesh.material as THREE.Material).dispose();
    });
    this.dashShockwavePool.forEach((sw) => {
      this.scene.remove(sw.group);
      (sw.torusMesh.material as THREE.Material).dispose();
      (sw.groundRingMesh.material as THREE.Material).dispose();
      (sw.coreHaloMesh.material as THREE.Material).dispose();
    });
    this.bladeWaves.forEach((w) => {
      this.scene.remove(w.mesh);
      (w.mesh.material as THREE.Material).dispose();
    });

    this.sharedGeometries.forEach((g) => g.dispose());
    this.sharedMaterials.forEach((m) => m.dispose());
    this.cloudsInstanced.geometry.dispose();
    (this.cloudsInstanced.material as THREE.Material).dispose();
    this.cloudWispsInstanced.geometry.dispose();
    this.cloudWispMat.dispose();
    this.skyDome.geometry.dispose();
    (this.skyDome.material as THREE.ShaderMaterial).dispose();
    this.weatherPoints.geometry.dispose();
    this.weatherMaterial.dispose();
    this.weatherSpriteTexture?.dispose();
    this.auroraTexture?.dispose();
    this.nebulaTexture?.dispose();
    this.scene.remove(this.stormCloudGroup);
    this.scene.remove(this.auroraCurtainGroup);
    this.scene.remove(this.nebulaClusterGroup);
    this.stoneDeckTexture?.dispose();
    this.stoneBumpTexture?.dispose();
    this.stoneRoughTexture?.dispose();
    this.templeDeckTexture?.dispose();
    this.templeBumpTexture?.dispose();
    this.templeRoughTexture?.dispose();
    this.redGlassTexture?.dispose();
    this.disposeComposer();
    this.renderer.dispose();
  }
}
