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
  TrailCosmetic,
} from '../types/game';
import {
  ENDLESS_LEVEL_ID,
  BOSS_RUSH_LEVEL_ID,
  TRAIL_COSMETICS,
  isBossLevel,
  getBossArchetype,
} from './levels';
import { soundManager } from './audio';

// Software WebGL detection per Three.js skill
export const isSoftwareGl = (() => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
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

export interface InteractiveObstacle {
  id: string;
  z: number;
  type: 'blade' | 'roller' | 'laser' | 'rift_gate' | 'speed_pad' | 'jump_pad';
  mesh: THREE.Object3D;
  box: THREE.Box3;
  rotationSpeed?: number;
  requiresDash?: boolean;
  isActive: boolean;
  clearedCounted?: boolean;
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
}

export interface SkyBoss {
  group: THREE.Group;
  bodyMesh: THREE.Mesh;
  coreMesh: THREE.Mesh;
  leftHand: THREE.Group;
  rightHand: THREE.Group;
  state: BossState;
  shockwaves: Array<{ mesh: THREE.Mesh; radius: number; maxRadius: number; active: boolean }>;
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

const PARTICLE_POOL_SIZE = 192;
const IS_LOW_HARDWARE_DEVICE =
  typeof navigator !== 'undefined' &&
  typeof navigator.hardwareConcurrency === 'number' &&
  navigator.hardwareConcurrency > 0 &&
  navigator.hardwareConcurrency <= 4;

const _dummy = new THREE.Object3D();
const _pDummy = new THREE.Object3D();
const _pColor = new THREE.Color();
const _zeroMatrix = new THREE.Matrix4().makeScale(0, 0, 0);

export type WeatherKind = 'clear' | 'rain' | 'embers' | 'snow';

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
  // 0: Dawn
  {
    top: 0x1e3a8a,
    horizon: 0xfdba74,
    bottom: 0x0f172a,
    fog: 0xfed7aa,
    sun: 0xfde68a,
    sunDir: [0.55, 0.24, 0.79],
    sunIntensity: 1.1,
    starOpacity: 0.18,
    dirIntensity: 2.25,
    hemiSky: 0xffedd5,
    hemiGround: 0x1e3a8a,
  },
  // 1: Day
  {
    top: 0x0369a1,
    horizon: 0x7dd3fc,
    bottom: 0x0c4a6e,
    fog: 0xbae6fd,
    sun: 0xfffbeb,
    sunDir: [0.22, 0.72, 0.65],
    sunIntensity: 1.0,
    starOpacity: 0.0,
    dirIntensity: 2.45,
    hemiSky: 0xe0f2fe,
    hemiGround: 0x0284c7,
  },
  // 2: Dusk
  {
    top: 0x3b0764,
    horizon: 0xf97316,
    bottom: 0x1e1b4b,
    fog: 0xfb923c,
    sun: 0xfca5a5,
    sunDir: [-0.48, 0.22, 0.85],
    sunIntensity: 1.25,
    starOpacity: 0.38,
    dirIntensity: 2.0,
    hemiSky: 0xfecdd3,
    hemiGround: 0x4c1d95,
  },
  // 3: Night
  {
    top: 0x030712,
    horizon: 0x1e1b4b,
    bottom: 0x020617,
    fog: 0x1e1b4b,
    sun: 0xe0f2fe,
    sunDir: [-0.25, 0.56, 0.79],
    sunIntensity: 0.75,
    starOpacity: 0.95,
    dirIntensity: 1.75,
    hemiSky: 0x6366f1,
    hemiGround: 0x090d24,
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
    fogDensity: 0.0028,
    sun: 0xfffbeb,
    sunDir: [0.52, 0.26, 0.81],
    sunIntensity: 1.05,
    starOpacity: 0.12,
    dirIntensity: 2.55,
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
    fogDensity: 0.0032,
    sun: 0xfdba74,
    sunDir: [-0.45, 0.2, 0.87],
    sunIntensity: 1.25,
    starOpacity: 0.32,
    dirIntensity: 2.45,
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
    fogDensity: 0.0042,
    sun: 0x93c5fd,
    sunDir: [0.15, 0.6, 0.78],
    sunIntensity: 0.35,
    starOpacity: 0.08,
    dirIntensity: 1.85,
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
    fogDensity: 0.0034,
    sun: 0xa5f3fc,
    sunDir: [-0.28, 0.56, 0.78],
    sunIntensity: 0.75,
    starOpacity: 0.96,
    dirIntensity: 2.05,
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
    fogDensity: 0.0032,
    sun: 0xa7f3d0,
    sunDir: [0.35, 0.48, 0.8],
    sunIntensity: 0.85,
    starOpacity: 0.65,
    dirIntensity: 2.3,
    hemiSky: 0x99f6e4,
    hemiGround: 0x134e4a,
    particleColor: 0xecfeff,
    particleSize: 0.34,
    particleOpacity: 0.8,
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
  uniform float uTime;

  varying vec3 vWorldDir;

  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float h = dir.y;

    // Vertical gradient: lower void -> horizon band -> zenith sky
    vec3 skyCol = mix(uHorizonColor, uTopColor, smoothstep(0.0, 0.55, max(h, 0.0)));
    skyCol = mix(uBottomColor, skyCol, smoothstep(-0.35, 0.06, h));

    // Soft glowing horizon band
    float horizonGlow = pow(1.0 - abs(h), 5.0);
    skyCol += uHorizonColor * horizonGlow * 0.25;

    // Stylized upper-sky aurora / cloud ribbons
    float wave = sin(dir.x * 5.5 + uTime * 0.18) * cos(dir.z * 4.5 - uTime * 0.12);
    float ribbon = smoothstep(0.15, 0.85, wave) * smoothstep(0.05, 0.6, h) * 0.09;
    skyCol += mix(uHorizonColor, uSunColor, 0.5) * ribbon;

    // Sun / Moon disc & atmospheric halo
    float sunDot = max(dot(dir, normalize(uSunDirection)), 0.0);
    float sunHalo = pow(sunDot, 12.0) * 0.35 * uSunIntensity;
    float sunDisc = smoothstep(0.9965, 0.9992, sunDot) * 1.45 * uSunIntensity;
    skyCol += uSunColor * (sunHalo + sunDisc);

    // Procedural twinkling starfield (visible during dawn/dusk/night)
    if (uStarOpacity > 0.01 && h > 0.02) {
      vec3 starGrid = floor(dir * 165.0);
      float rnd = hash31(starGrid);
      if (rnd > 0.992) {
        float twinkle = 0.55 + 0.45 * sin(uTime * 3.2 + rnd * 120.0);
        float horizonFade = smoothstep(0.02, 0.28, h);
        skyCol += vec3(0.92, 0.96, 1.0) * twinkle * uStarOpacity * horizonFade * 1.1;
      }
    }

    gl_FragColor = vec4(skyCol, 1.0);
  }
`;

// Ultra-HD Perceptual Contrast-Adaptive Sharpening (CAS) & Micro-Contrast Shader (runs post-OutputPass in sRGB space)
const ULTRA_HD_CLARITY_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uSharpness: { value: 0.56 },
    uContrast: { value: 1.03 },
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
    uTime: { value: number };
  };
  public cloudsInstanced: THREE.InstancedMesh;
  private cloudData: Array<{ x: number; y: number; z: number; scale: number }> = [];
  public floatingIslands: THREE.Group;
  private distantIslands: THREE.Group[] = [];
  public finishPortal: THREE.Group | null = null;
  public finishPortalBox: THREE.Box3 = new THREE.Box3();

  // Dynamic Streaming, Adaptive Difficulty & Weather / Time-of-Day State
  private activeLevelConfig: LevelConfig | null = null;
  private adaptiveDensityFactor: number = 1.0;
  private nextSpawnZ: number = 75;
  private portalSpawned: boolean = false;
  private spawnCounter: number = 0;
  private manualAtmosphereOffset: number = 0;
  private currentAtmosphereIndex: number = 0;
  private currentAtmosphereLabel: string = '';
  private currentWeatherType: WeatherKind = 'clear';
  private weatherPoints: THREE.Points;
  private weatherPositions: Float32Array;
  private weatherMaterial: THREE.PointsMaterial;

  // Random Gameplay Weather Cycle ('Clear Sky' | 'Thunderstorm' | 'Golden Hour')
  private dynamicWeather: GameplayWeatherKind = 'Clear Sky';
  private dynamicWeatherTimer: number = 22;
  private lightningCooldown: number = 5.5;
  private lightningFlashIntensity: number = 0;
  private weatherWindGustPhase: number = 0;

  // Interactive Tutorial 3D Hologram Guides
  private tutorialGuides: THREE.Group[] = [];

  // Optional Post-Processing Ultra-HD Bloom + Clarity Composer & Adaptive Performance
  private composer: EffectComposer | null = null;
  private composerTarget: THREE.WebGLRenderTarget | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private sharpenPass: ShaderPass | null = null;
  private qualitySetting: GraphicQuality = 'high';
  private adaptivePerfTier: 0 | 1 | 2 = 0;
  private particleComplexityScale: number = 1.0;
  private activeWeatherCount: number = WEATHER_PARTICLE_COUNT;
  private maxAnisotropyValue: number = 1;
  private currentBloomStrength: number = 0.16;
  private contextLost: boolean = false;
  private stoneDeckTexture: THREE.CanvasTexture | null = null;
  private stoneBumpTexture: THREE.CanvasTexture | null = null;
  private stoneRoughTexture: THREE.CanvasTexture | null = null;
  private templeDeckTexture: THREE.CanvasTexture | null = null;
  private templeBumpTexture: THREE.CanvasTexture | null = null;
  private templeRoughTexture: THREE.CanvasTexture | null = null;

  // Dynamic Level Items
  public platforms: PlatformSegment[] = [];
  public obstacles: InteractiveObstacle[] = [];
  public collectibles: CollectibleItem[] = [];
  public boss: SkyBoss | null = null;
  public bladeWaves: BladeWaveProjectile[] = [];

  // Single-draw-call InstancedMesh particle pool & shock rings + active customizable particle trail
  private particleInstanced!: THREE.InstancedMesh;
  private particlePool: BurstParticle[] = [];
  private activeParticles: BurstParticle[] = [];
  private sparkRingPool: SparkRing[] = [];
  private activeSparkRings: SparkRing[] = [];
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
  private sparkRingGeo: THREE.RingGeometry;
  private bladeWaveGeo: THREE.TorusGeometry;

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
  private powerRingGeo: THREE.TorusGeometry;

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
    this.renderer.toneMappingExposure = 1.22;
    this.renderer.setPixelRatio(
      isSoftwareGl
        ? 1
        : Math.min(
            window.devicePixelRatio || 1,
            quality === 'high' ? 2.0 : quality === 'medium' ? 1.5 : 1.0
          )
    );
    this.renderer.shadowMap.enabled = !isSoftwareGl && quality !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // 2. Camera
    this.camera = new THREE.PerspectiveCamera(
      65,
      Math.max(1, canvas.clientWidth) / Math.max(1, canvas.clientHeight),
      0.1,
      800
    );
    this.camera.position.set(0, 3.8, -6.8);

    // 3. Scene & Minimal Crisp Fog
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x93c5fd, 0.0032);

    // 4. Studio Environment Reflection Map via PMREMGenerator (guarded for strict WebGL drivers)
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    } catch {
      // Fallback lighting handles illumination cleanly without PMREM
    }

    // 5. Balanced 3-Point Lighting Rig
    this.dirLight = new THREE.DirectionalLight(0xfffaed, 2.55);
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

    this.hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x0369a1, 1.1);
    this.scene.add(this.hemiLight);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    this.scene.add(ambientLight);

    // 6. Shared Geometries & High-Definition Crisp Textures/Materials
    this.coinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.1, 16);
    this.coinGeo.rotateX(Math.PI / 2);

    this.crystalGeo = new THREE.OctahedronGeometry(0.6);
    this.crystalCoreGeo = new THREE.SphereGeometry(0.22, 8, 8);
    this.orbGeo = new THREE.SphereGeometry(0.38, 12, 12);
    this.particleGeo = new THREE.OctahedronGeometry(0.15);
    this.sparkRingGeo = new THREE.RingGeometry(0.35, 0.55, 24);
    this.bladeWaveGeo = new THREE.TorusGeometry(0.75, 0.14, 8, 20, Math.PI);
    this.bladeWaveGeo.rotateX(Math.PI / 2);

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
      roughness: 0.24,
      metalness: 0.72,
      emissive: 0x0284c7,
      emissiveIntensity: 0.55,
    });

    this.laneMarkerMaterial = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.85,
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
      emissiveIntensity: 0.6,
    });

    // Register shared reusable geometries & materials so dynamic cleanup never frees them prematurely
    [
      this.coinGeo,
      this.crystalGeo,
      this.crystalCoreGeo,
      this.orbGeo,
      this.particleGeo,
      this.sparkRingGeo,
      this.powerRingGeo,
      this.bladeWaveGeo,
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
      });
    }

    // 8. Clouds Instancing (recycled infinitely)
    const cloudGeo = new THREE.DodecahedronGeometry(9, 1);
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.05,
      transparent: true,
      opacity: 0.75,
    });
    const cloudCount = 45;
    this.cloudsInstanced = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudCount);
    this.cloudsInstanced.frustumCulled = false;
    for (let i = 0; i < cloudCount; i++) {
      const data = {
        x: (Math.random() - 0.5) * 320,
        y: -16 - Math.random() * 45,
        z: i * 18 - 40,
        scale: 1.2 + Math.random() * 2.8,
      };
      this.cloudData.push(data);
      _dummy.position.set(data.x, data.y, data.z);
      _dummy.scale.set(data.scale * 1.8, data.scale * 0.75, data.scale * 1.8);
      _dummy.updateMatrix();
      this.cloudsInstanced.setMatrixAt(i, _dummy.matrix);
    }
    this.cloudsInstanced.instanceMatrix.needsUpdate = true;
    this.scene.add(this.cloudsInstanced);

    // 9. Distant Floating Sky Islands (recycled infinitely)
    this.floatingIslands = new THREE.Group();
    this.buildDistantIslands();
    this.scene.add(this.floatingIslands);

    // 10. Pooled Dynamic Weather Particle System (Zero-GC per frame)
    this.weatherPositions = new Float32Array(WEATHER_PARTICLE_COUNT * 3);
    for (let i = 0; i < WEATHER_PARTICLE_COUNT; i++) {
      this.weatherPositions[i * 3] = (Math.random() - 0.5) * 34;
      this.weatherPositions[i * 3 + 1] = -2 + Math.random() * 20;
      this.weatherPositions[i * 3 + 2] = -8 + Math.random() * 52;
    }
    const weatherGeo = new THREE.BufferGeometry();
    weatherGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(this.weatherPositions, 3)
    );
    this.weatherMaterial = new THREE.PointsMaterial({
      color: 0xbae6fd,
      size: 0.25,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    this.weatherPoints = new THREE.Points(weatherGeo, this.weatherMaterial);
    this.weatherPoints.frustumCulled = false;
    this.weatherPoints.visible = false;
    this.scene.add(this.weatherPoints);

    // 11. GLSL Shader-Based Skybox Dome (Dawn / Day / Dusk / Night)
    this.skyUniforms = {
      uTopColor: { value: new THREE.Color(0x1d4ed8) },
      uHorizonColor: { value: new THREE.Color(0x7dd3fc) },
      uBottomColor: { value: new THREE.Color(0x0f172a) },
      uSunColor: { value: new THREE.Color(0xfffbeb) },
      uSunDirection: { value: new THREE.Vector3(0.3, 0.55, 0.78).normalize() },
      uSunIntensity: { value: 1.0 },
      uStarOpacity: { value: 0.0 },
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

    // 12. Optional Post-Processing Bloom for high-impact Rift Dash & Emissives + Low-End Auto Scaling
    this.qualitySetting = quality;
    this.applyEffectiveRenderTuning();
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
    const size = !isSoftwareGl && quality !== 'low' ? 1024 : 512;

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
          ctx.strokeStyle = 'rgba(255,255,255,0.045)';
          ctx.lineWidth = Math.max(1, scale);
          for (let g = 14 * scale; g < cellW - 10 * scale; g += 18 * scale) {
            ctx.beginPath();
            ctx.moveTo(x + g, y + 6 * scale);
            ctx.lineTo(x + 6 * scale, y + g);
            ctx.stroke();
          }

          // Crisp bevel highlight
          ctx.strokeStyle = 'rgba(255,255,255,0.2)';
          ctx.lineWidth = 2 * scale;
          ctx.strokeRect(x + 5 * scale, y + 5 * scale, cellW - 10 * scale, cellH - 10 * scale);

          // Inner micro-frame
          ctx.strokeStyle = 'rgba(15,23,42,0.28)';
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
      ctx.globalAlpha = 0.34;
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

  private setupPostProcessing(width: number, height: number, quality: GraphicQuality) {
    if (isSoftwareGl || quality === 'low' || this.adaptivePerfTier >= 2) {
      this.disposeComposer();
      return;
    }

    if (this.composer) {
      if (this.sharpenPass) {
        this.sharpenPass.enabled = this.adaptivePerfTier === 0;
        this.sharpenPass.uniforms.uSharpness.value = quality === 'high' ? 0.58 : 0.36;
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

      // Hardware-safe MSAA WebGLRenderTarget (guarded for Android GPUs without HalfFloat renderbuffer support)
      let composer: EffectComposer;
      try {
        const isWebGL2 = Boolean(this.renderer.capabilities?.isWebGL2);
        const hasFloatColorBuffer =
          this.renderer.extensions.has('EXT_color_buffer_float') ||
          this.renderer.extensions.has('EXT_color_buffer_half_float');
        const maxSamples = this.renderer.capabilities?.maxSamples ?? 0;
        const targetSamples =
          isWebGL2 && hasFloatColorBuffer && maxSamples > 0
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
        0.14, // Tight selective glow at rest so hero armor & track edges remain razor-sharp
        0.28,
        0.9
      );
      composer.addPass(bloomPass);

      const outputPass = new OutputPass();
      composer.addPass(outputPass);

      const sharpenPass = new ShaderPass(ULTRA_HD_CLARITY_SHADER);
      sharpenPass.uniforms.uResolution.value.set(
        Math.max(1, safeW * pixelRatio),
        Math.max(1, safeH * pixelRatio)
      );
      sharpenPass.uniforms.uSharpness.value = quality === 'high' ? 0.58 : 0.36;
      sharpenPass.uniforms.uContrast.value = 1.03;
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

  private applyEffectiveRenderTuning() {
    const tier = this.adaptivePerfTier;
    const quality = this.qualitySetting;

    // 1. Pixel ratio cap
    const qualityMaxDpr = quality === 'high' ? 2.0 : quality === 'medium' ? 1.5 : 1.0;
    const tierMaxDpr = tier === 2 ? 1.15 : tier === 1 ? 1.4 : qualityMaxDpr;
    this.renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, Math.min(qualityMaxDpr, tierMaxDpr))
    );

    // 2. Particle complexity & weather vertex budget (auto-scaled for low-core mobile/Android GPUs)
    const hardwareFactor = quality === 'low' ? 0.5 : IS_LOW_HARDWARE_DEVICE ? 0.72 : 1.0;
    this.particleComplexityScale =
      (tier === 0 ? 1.0 : tier === 1 ? 0.55 : 0.25) * hardwareFactor;
    const baseWeather = Math.round(WEATHER_PARTICLE_COUNT * hardwareFactor);
    this.activeWeatherCount =
      tier === 0 ? baseWeather : tier === 1 ? Math.min(88, baseWeather) : 40;
    this.weatherPoints.geometry.setDrawRange(0, this.activeWeatherCount);

    // 3. Shadow resolution & enablement
    const allowShadows = !isSoftwareGl && quality !== 'low' && tier < 2;
    this.renderer.shadowMap.enabled = allowShadows;
    this.dirLight.castShadow = allowShadows;

    if (allowShadows) {
      const targetShadowSize =
        tier === 1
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
    const w = Math.max(1, this.renderer.domElement.clientWidth || window.innerWidth);
    const h = Math.max(1, this.renderer.domElement.clientHeight || window.innerHeight);
    this.setupPostProcessing(w, h, quality);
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
    const pixelRatio = this.renderer.getPixelRatio();
    this.camera.aspect = safeW / safeH;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(safeW, safeH);
    if (this.composer) {
      try {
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

    if (
      this.composer &&
      this.bloomPass &&
      !isSoftwareGl &&
      this.qualitySetting !== 'low' &&
      this.adaptivePerfTier < 2
    ) {
      try {
        const targetBloom = isDashing ? 0.85 : 0.14;
        const targetRadius = isDashing ? 0.65 : 0.28;
        const targetThreshold = isDashing ? 0.48 : 0.9;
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

  private emitSparkRing(pos: THREE.Vector3, colorHex: number, maxScale: number = 2.8, duration: number = 0.36) {
    const ring = this.sparkRingPool.find((r) => r.life <= 0);
    if (!ring) return;
    ring.life = duration;
    ring.maxLife = duration;
    ring.maxScale = maxScale;
    ring.mesh.position.copy(pos);
    ring.mesh.scale.setScalar(0.5);
    (ring.mesh.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
    (ring.mesh.material as THREE.MeshBasicMaterial).opacity = 0.95;
    ring.mesh.visible = true;
    this.activeSparkRings.push(ring);
  }

  // Spawn 3D sparkle burst at collected coin / crystal / gate position (InstancedMesh single draw call)
  public spawnPickupBurst(
    pos: THREE.Vector3,
    colorHex: number,
    sparkCount: number = 10,
    withRing: boolean = false,
    ringColorHex?: number
  ) {
    const scaledCount = Math.max(2, Math.round(sparkCount * this.particleComplexityScale));
    let spawned = 0;
    _pColor.setHex(colorHex);
    for (let i = 0; i < this.particlePool.length && spawned < scaledCount; i++) {
      const p = this.particlePool[i];
      if (p.life <= 0) {
        const life = 0.38 + Math.random() * 0.2;
        p.life = life;
        p.maxLife = life;
        p.gravity = 9 + Math.random() * 5;
        p.pos.copy(pos);
        p.rot.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
        const s = 0.8 + Math.random() * 0.6;
        p.scaleVec.set(s, s, s);

        _pDummy.position.copy(p.pos);
        _pDummy.rotation.copy(p.rot);
        _pDummy.scale.copy(p.scaleVec);
        _pDummy.updateMatrix();
        this.particleInstanced.setMatrixAt(p.index, _pDummy.matrix);
        this.particleInstanced.setColorAt(p.index, _pColor);

        const angle = (spawned / scaledCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        const speed = 3.2 + Math.random() * 3.4;
        p.vel.set(
          Math.cos(angle) * speed,
          2.8 + Math.random() * 4.2,
          Math.sin(angle) * speed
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

    if (withRing && this.adaptivePerfTier < 2) {
      this.emitSparkRing(pos, ringColorHex ?? colorHex, 2.8, 0.36);
    }
  }

  public spawnCoinSparks(pos: THREE.Vector3) {
    this.spawnPickupBurst(pos, 0xfacc15, 10, true, 0xfef08a);
  }

  public spawnCrystalSparks(pos: THREE.Vector3) {
    const palette = [0x38bdf8, 0xe879f9, 0xfde047, 0xa5f3fc];
    const scaledCount = Math.max(6, Math.round(20 * this.particleComplexityScale));
    let spawned = 0;
    for (let i = 0; i < this.particlePool.length && spawned < scaledCount; i++) {
      const p = this.particlePool[i];
      if (p.life <= 0) {
        const life = 0.42 + Math.random() * 0.24;
        p.life = life;
        p.maxLife = life;
        p.gravity = 7.5 + Math.random() * 4.5;
        p.pos.copy(pos);
        p.rot.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
        const s = 0.95 + Math.random() * 0.7;
        p.scaleVec.set(s, s * 1.4, s);

        _pColor.setHex(palette[spawned % palette.length]);
        _pDummy.position.copy(p.pos);
        _pDummy.rotation.copy(p.rot);
        _pDummy.scale.copy(p.scaleVec);
        _pDummy.updateMatrix();
        this.particleInstanced.setMatrixAt(p.index, _pDummy.matrix);
        this.particleInstanced.setColorAt(p.index, _pColor);

        const angle = (spawned / scaledCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
        const speed = 3.8 + Math.random() * 4.2;
        p.vel.set(
          Math.cos(angle) * speed,
          3.4 + Math.random() * 4.8,
          Math.sin(angle) * speed
        );
        p.spin.set(
          (Math.random() - 0.5) * 18,
          (Math.random() - 0.5) * 18,
          (Math.random() - 0.5) * 18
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

    this.emitSparkRing(pos, 0xe879f9, 3.6, 0.38);
    if (this.adaptivePerfTier < 2) {
      this.emitSparkRing(pos, 0x38bdf8, 2.3, 0.26);
    }
  }

  public setTrailCosmetic(trail: TrailCosmetic) {
    this.activeTrail = trail;
  }

  /**
   * Dazzling customizable particle trails behind the hero during runs, high-speed dashes,
   * speed boosts, Rift jumps, and double-jump flips.
   */
  public spawnTrailParticleBurst(
    heroPos: THREE.Vector3,
    kind: 'run' | 'dash' | 'jump' | 'double_jump' | 'speed',
    isBurstStart: boolean = false
  ) {
    const trail = this.activeTrail;
    const colors = trail.colors.length > 0 ? trail.colors : [0x38bdf8, 0x22d3ee, 0xe0f2fe];
    const isRainbow = trail.style === 'rainbow';
    const isFlame = trail.style === 'flame';
    const isPrism = trail.style === 'prism';

    const rawCount =
      kind === 'run'
        ? 2
        : kind === 'double_jump'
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

    const yOffset =
      kind === 'run' ? 0.45 : kind === 'jump' || kind === 'double_jump' ? 0.18 : 0.72;
    _trailCenter.set(heroPos.x, heroPos.y + yOffset, heroPos.z - (kind === 'run' ? 0.32 : 0.15));

    let spawned = 0;
    for (let i = 0; i < this.particlePool.length && spawned < sparkCount; i++) {
      const p = this.particlePool[i];
      if (p.life <= 0) {
        const life =
          kind === 'run'
            ? 0.24 + Math.random() * 0.12
            : kind === 'double_jump'
            ? 0.42 + Math.random() * 0.16
            : kind === 'jump'
            ? 0.28 + Math.random() * 0.12
            : isBurstStart
            ? 0.42 + Math.random() * 0.16
            : 0.28 + Math.random() * 0.14;

        p.life = life;
        p.maxLife = life;
        p.gravity = isFlame ? -2.4 : kind === 'double_jump' ? 3.5 : kind === 'run' ? 0.4 : -0.6;

        // Twin ribbon offset during dash/speed/run sprints
        const laneSide = spawned % 2 === 0 ? -0.26 : 0.26;
        const spreadX =
          kind === 'run'
            ? laneSide * 0.7 + (Math.random() - 0.5) * 0.18
            : kind === 'dash' || kind === 'speed'
            ? laneSide + (Math.random() - 0.5) * 0.24
            : (Math.random() - 0.5) * 0.5;
        const spreadY =
          kind === 'run'
            ? Math.random() * 0.35
            : kind === 'dash' || kind === 'speed'
            ? (Math.random() - 0.3) * 0.65
            : Math.random() * 0.25;

        p.pos.set(
          _trailCenter.x + spreadX,
          _trailCenter.y + spreadY,
          _trailCenter.z + (Math.random() - 0.5) * 0.3
        );
        p.rot.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);

        const thick =
          kind === 'run'
            ? (isPrism ? 0.55 : 0.42) + Math.random() * 0.25
            : isPrism
            ? 0.78 + Math.random() * 0.45
            : 0.56 + Math.random() * 0.4;
        const streak =
          kind === 'run'
            ? 1.05 + Math.random() * 0.5
            : kind === 'dash' || kind === 'speed'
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
        if (kind === 'run') {
          p.vel.set(
            (Math.random() - 0.5) * 1.1,
            (isFlame ? 1.5 : 0.5) + Math.random() * 1.0,
            -3.2 - Math.random() * 2.2
          );
        } else if (kind === 'double_jump') {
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
    } else if (isBurstStart) {
      this.emitSparkRing(_trailCenter, trail.ringColor, 4.1, 0.36);
      if (this.adaptivePerfTier < 2) {
        this.emitSparkRing(_trailCenter, 0xffffff, 2.5, 0.25);
      }
    }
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
    pos: THREE.Vector3,
    powerType: 'powerup_magnet' | 'powerup_shield' | 'powerup_multiplier' | 'energy'
  ) {
    const palettes: Record<typeof powerType, { colors: number[]; ringOuter: number; ringInner: number; count: number }> = {
      powerup_magnet: {
        colors: [0xd946ef, 0xf0abfc, 0x38bdf8],
        ringOuter: 0xd946ef,
        ringInner: 0x38bdf8,
        count: 18,
      },
      powerup_shield: {
        colors: [0x34d399, 0x6ee7b7, 0xffffff],
        ringOuter: 0x34d399,
        ringInner: 0xa7f3d0,
        count: 18,
      },
      powerup_multiplier: {
        colors: [0xfbbf24, 0xfef08a, 0xf97316],
        ringOuter: 0xfbbf24,
        ringInner: 0xfef08a,
        count: 22,
      },
      energy: {
        colors: [0x22d3ee, 0xe0f2fe, 0x38bdf8],
        ringOuter: 0x22d3ee,
        ringInner: 0xe0f2fe,
        count: 14,
      },
    };

    const cfg = palettes[powerType];
    const scaledCount = Math.max(4, Math.round(cfg.count * this.particleComplexityScale));
    let spawned = 0;
    for (let i = 0; i < this.particlePool.length && spawned < scaledCount; i++) {
      const p = this.particlePool[i];
      if (p.life <= 0) {
        const life = 0.42 + Math.random() * 0.24;
        p.life = life;
        p.maxLife = life;
        p.gravity = 7 + Math.random() * 4;
        p.pos.copy(pos);
        p.rot.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
        const s = 1.05 + Math.random() * 0.65;
        p.scaleVec.set(s, s * 1.35, s);

        _pColor.setHex(cfg.colors[spawned % cfg.colors.length]);
        _pDummy.position.copy(p.pos);
        _pDummy.rotation.copy(p.rot);
        _pDummy.scale.copy(p.scaleVec);
        _pDummy.updateMatrix();
        this.particleInstanced.setMatrixAt(p.index, _pDummy.matrix);
        this.particleInstanced.setColorAt(p.index, _pColor);

        const angle = (spawned / scaledCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
        const speed = 3.8 + Math.random() * 4.4;
        p.vel.set(
          Math.cos(angle) * speed,
          3.4 + Math.random() * 4.8,
          Math.sin(angle) * speed
        );
        p.spin.set(
          (Math.random() - 0.5) * 18,
          (Math.random() - 0.5) * 18,
          (Math.random() - 0.5) * 18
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

    this.emitSparkRing(pos, cfg.ringOuter, 3.6, 0.4);
    if (this.adaptivePerfTier < 2) {
      this.emitSparkRing(pos, cfg.ringInner, 2.2, 0.28);
    }
  }

  /**
   * Explosive neon particle burst + concentric rings on 10x / 25x / 50x combo milestones.
   */
  public spawnComboMilestoneBurst(pos: THREE.Vector3, tier: 10 | 25 | 50) {
    const palette =
      tier >= 50
        ? [0xfde047, 0xe879f9, 0x22d3ee, 0xf43f5e]
        : tier >= 25
        ? [0xe879f9, 0x38bdf8, 0xfbbf24]
        : [0x22d3ee, 0x34d399, 0xbae6fd];

    const rawCount = tier >= 50 ? 40 : tier >= 25 ? 28 : 20;
    const scaledCount = Math.max(6, Math.round(rawCount * this.particleComplexityScale));
    let spawned = 0;

    for (let i = 0; i < this.particlePool.length && spawned < scaledCount; i++) {
      const p = this.particlePool[i];
      if (p.life <= 0) {
        const life = 0.48 + Math.random() * 0.26;
        p.life = life;
        p.maxLife = life;
        p.gravity = 6.5 + Math.random() * 4;
        p.pos.set(pos.x, pos.y + 0.9, pos.z);
        p.rot.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
        const s = (tier >= 50 ? 1.45 : tier >= 25 ? 1.25 : 1.05) + Math.random() * 0.6;
        p.scaleVec.set(s, s * 1.4, s);

        _pColor.setHex(palette[spawned % palette.length]);
        _pDummy.position.copy(p.pos);
        _pDummy.rotation.copy(p.rot);
        _pDummy.scale.copy(p.scaleVec);
        _pDummy.updateMatrix();
        this.particleInstanced.setMatrixAt(p.index, _pDummy.matrix);
        this.particleInstanced.setColorAt(p.index, _pColor);

        const angle = (spawned / scaledCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
        const speed = (tier >= 50 ? 6.2 : 4.6) + Math.random() * 4.5;
        p.vel.set(
          Math.cos(angle) * speed,
          4.2 + Math.random() * 5.2,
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
    this.emitSparkRing(_trailCenter, palette[0], tier >= 50 ? 5.2 : 3.8, 0.42);
    if (this.adaptivePerfTier < 2) {
      this.emitSparkRing(_trailCenter, palette[1], tier >= 50 ? 3.8 : 2.6, 0.3);
      if (tier >= 25) {
        this.emitSparkRing(_trailCenter, palette[2], 6.4, 0.52);
      }
    }
  }

  public launchBladeWave(
    heroPos: THREE.Vector3,
    colorHex: number = 0x38bdf8,
    damageMultiplier: number = 1.0
  ) {
    const wave = this.bladeWaves.find((w) => !w.active);
    if (!wave) return;

    wave.active = true;
    wave.speed = 62;
    wave.damageMultiplier = damageMultiplier;
    wave.life = 0.72;
    wave.pos.set(heroPos.x, heroPos.y + 1.25, heroPos.z + 1.2);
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

  private disposeCurrentBoss() {
    if (!this.boss) return;
    this.scene.remove(this.boss.group);
    this.disposeObject3D(this.boss.group);
    this.boss.shockwaves.forEach((sw) => {
      this.scene.remove(sw.mesh);
      this.disposeObject3D(sw.mesh);
    });
    this.boss = null;
  }

  // Generate initial safe zone + lookahead chunks
  public generateLevel(levelConfig: LevelConfig, adaptiveDensityFactor: number = 1.0) {
    // Clear previous items completely and dispose non-shared geometries/materials
    this.platforms.forEach((p) => {
      this.scene.remove(p.mesh);
      this.disposeObject3D(p.mesh);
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
    this.disposeCurrentBoss();

    this.platforms = [];
    this.obstacles = [];
    this.collectibles = [];
    this.tutorialGuides = [];
    this.finishPortal = null;
    this.activeLevelConfig = levelConfig;
    this.adaptiveDensityFactor = Math.max(0.75, Math.min(1.3, adaptiveDensityFactor));
    this.portalSpawned = false;
    this.spawnCounter = 0;
    this.levelRngState =
      levelConfig.id === ENDLESS_LEVEL_ID || levelConfig.id === BOSS_RUSH_LEVEL_ID
        ? ((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0) || 1
        : ((levelConfig.id * 2654435761 + 1013904223) >>> 0) || 1;
    this.manualAtmosphereOffset = 0;
    this.currentAtmosphereIndex = 0;
    this.dynamicWeather = 'Clear Sky';
    this.dynamicWeatherTimer = 18 + Math.random() * 10;
    this.lightningCooldown = 4.5;
    this.lightningFlashIntensity = 0;

    // Reset active instanced particles, spark rings & blade waves
    if (this.activeParticles.length > 0) {
      for (const p of this.activeParticles) {
        p.life = 0;
        this.particleInstanced.setMatrixAt(p.index, _zeroMatrix);
      }
      this.activeParticles = [];
      this.particleInstanced.instanceMatrix.needsUpdate = true;
    }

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

    // Reset distant scenery Z positions cleanly
    this.cloudData.forEach((c, i) => {
      c.z = i * 18 - 40;
      _dummy.position.set(c.x, c.y, c.z);
      _dummy.scale.set(c.scale * 1.8, c.scale * 0.75, c.scale * 1.8);
      _dummy.updateMatrix();
      this.cloudsInstanced.setMatrixAt(i, _dummy.matrix);
    });
    this.cloudsInstanced.instanceMatrix.needsUpdate = true;

    this.distantIslands.forEach((isl, i) => {
      isl.position.z = i * 45;
    });

    // Apply initial shader skybox, fog, and lighting colors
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
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.color.setHex(initialPreset.fog);
        this.scene.fog.density = initialPreset.fogDensity;
      }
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
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.color.set(levelConfig.skyColors.fog);
        this.scene.fog.density = 0.0032;
      }
      this.dirLight.color.set(levelConfig.skyColors.sun);
      this.dirLight.intensity = 2.55;
      this.hemiLight.color.setHex(0xe0f2fe);
      this.hemiLight.groundColor.setHex(0x0369a1);
      this.weatherPoints.visible = false;
    }

    // Theme-driven luminous curb & lane guide color tuning for distinct world personality
    if (levelConfig.theme === 'neon_citadel') {
      this.curbMaterial.color.setHex(0x22d3ee);
      this.curbMaterial.emissive.setHex(0xd946ef);
      this.laneMarkerMaterial.color.setHex(0xf0abfc);
    } else if (levelConfig.theme === 'volcanic_forge') {
      this.curbMaterial.color.setHex(0xf97316);
      this.curbMaterial.emissive.setHex(0xea580c);
      this.laneMarkerMaterial.color.setHex(0xfdba74);
    } else if (levelConfig.theme === 'omega_zenith') {
      this.curbMaterial.color.setHex(0xc084fc);
      this.curbMaterial.emissive.setHex(0x9333ea);
      this.laneMarkerMaterial.color.setHex(0xfde047);
    } else {
      this.curbMaterial.color.setHex(0x38bdf8);
      this.curbMaterial.emissive.setHex(0x0284c7);
      this.laneMarkerMaterial.color.setHex(0x22d3ee);
    }

    // --- Interactive Tutorial Track (id === 0) ---
    if (levelConfig.id === 0) {
      this.buildTutorialTrack();
      return;
    }

    // --- Boss Rush Arena Start (id === BOSS_RUSH_LEVEL_ID) ---
    if (levelConfig.id === BOSS_RUSH_LEVEL_ID) {
      this.createPlatform(0, 0, 27.5, 9.2, 2, 95, false, false);
      this.spawnCoinLine(-2.6, 1.0, 12, 4);
      this.spawnCoinLine(2.6, 1.0, 12, 4);
      this.spawnEnergyOrb(0, 1.35, 18);
      this.spawnCrystal(0, 1.45, 36);
      this.nextSpawnZ = 75;
      this.spawnBoss(0, 3, 22, BOSS_RUSH_LEVEL_ID, 1);
      this.streamWorldAhead(0);
      return;
    }

    // 1. GUARANTEED 75-METER SAFE STARTING RUNWAY (z = -20 to +75)
    const safeStartLength = 95;
    this.createPlatform(0, 0, 27.5, 8.6, 2, safeStartLength, false, false);

    // Reachable Coins, Crystals & Intro Rift Orb on the safe starting runway
    this.spawnCoinLine(0, 1.0, 10, 5);
    this.spawnCoinArc(-2.6, 1.0, 28, 4);
    this.spawnCoinArc(2.6, 1.0, 44, 4);
    this.spawnCrystal(0, 1.35, 58);
    this.spawnPowerUp(0, 1.4, 68, 'powerup_multiplier');

    this.nextSpawnZ = 75;

    // 2. Stream initial lookahead chunks up to 220m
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
    // Full solid 210m safe sky-academy deck (zero bottomless fall hazards in Tutorial)
    this.createPlatform(0, 0, 95, 9.2, 2, 230, false, false);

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

    // Step 4: Rift Dash Tunnel before Energy Gate
    this.spawnEnergyOrb(0, 1.2, 102);
    this.spawnTutorialHologramGuide(0, 1.7, 108, 0x38bdf8, 'dash_chevron');
    this.spawnRiftGate(0, 1.8, 118);

    // Step 5: Sword Slash Hologram Target + 2x-5x Rift Orb Preview
    this.spawnTutorialHologramGuide(0, 1.45, 138, 0xf43f5e, 'attack_target');
    this.spawnRotatingBlade(0, 1.35, 144);
    this.spawnPowerUp(0, 1.35, 156, 'powerup_multiplier');
    this.spawnCrystal(0, 1.4, 166);

    // Finish Portal
    this.createFinishPortal(0, 1.5, 185);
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
    const isCampaignBossStage = !isEndless && !isBossRush && isBossLevel(levelConfig.id);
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
      // Dedicated wide continuous boss pursuit deck during Boss Rush or active Boss Fight
      if (isBossRush || (this.boss && this.boss.state.active)) {
        const segLen = 28;
        this.createPlatform(0, 0, this.nextSpawnZ + segLen / 2, 9.2, 2, segLen, false, false);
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
      const campaignTierBoost =
        !isEndless && levelConfig.id > 8
          ? Math.min(2.0, Math.floor((levelConfig.id - 1) / 50) * 0.1)
          : 0;
      const tierSteps = Math.floor(distanceMeters / 500) + campaignTierBoost;
      const adaptiveMult = this.adaptiveDensityFactor;
      const obstacleFrequency = Math.min(0.97, (0.55 + tierSteps * 0.14) * adaptiveMult);
      const extraObstacleChance = Math.min(0.8, (tierSteps * 0.18 + 0.08) * adaptiveMult);
      const baseSegmentLen = Math.max(13, 24 - tierSteps * 2.0 - (adaptiveMult - 1) * 4);
      const segmentLen = baseSegmentLen + this.nextRand() * 6;

      this.spawnCounter++;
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
        const isMoving = this.nextRand() > 0.55;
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
          1.8,
          1.5 + tierSteps * 0.15
        );

        if (this.nextRand() < obstacleFrequency) {
          const chosenLane = lanes[Math.floor(this.nextRand() * lanes.length)];
          this.spawnLaserGrid(chosenLane, 1.4, this.nextSpawnZ + segmentLen * 0.5);

          if (this.nextRand() < extraObstacleChance) {
            const otherLanes = lanes.filter((l) => l !== chosenLane);
            const secondLane = otherLanes[Math.floor(this.nextRand() * otherLanes.length)];
            this.spawnRotatingBlade(secondLane, 1.35, this.nextSpawnZ + segmentLen * 0.8);
          }

          const safeLanes = lanes.filter((l) => l !== chosenLane);
          this.spawnCrystal(safeLanes[0], 1.5, this.nextSpawnZ + segmentLen * 0.5);
        } else {
          this.spawnCoinArc(0, 1.0, this.nextSpawnZ + 3, 4);
        }

        this.nextSpawnZ += segmentLen + 3.5;
      } else if (theme === 'ancient_temple') {
        const isCollapse = this.nextRand() > 0.55;
        this.createPlatform(0, 0, this.nextSpawnZ + segmentLen / 2, 8.2, 2, segmentLen, isCollapse);

        const bladeLane = lanes[Math.floor(this.nextRand() * lanes.length)];
        if (this.nextRand() < obstacleFrequency) {
          this.spawnRotatingBlade(bladeLane, 1.35, this.nextSpawnZ + segmentLen * 0.5);
        }

        const openLanes = lanes.filter((l) => l !== bladeLane);
        const coinLane = openLanes[Math.floor(this.nextRand() * openLanes.length)];

        if (this.nextRand() > 0.45) {
          this.spawnSpeedPad(coinLane, 0.05, this.nextSpawnZ + 3);
        }

        if (this.nextRand() < 0.3 + tierSteps * 0.08) {
          this.spawnRiftGate(0, 1.8, this.nextSpawnZ + segmentLen * 0.85);
          this.spawnEnergyOrb(coinLane, 1.3, this.nextSpawnZ + segmentLen * 0.3);
        }

        this.spawnCoinLine(coinLane, 1.0, this.nextSpawnZ + 5, 4);
        this.nextSpawnZ += segmentLen + 2;
      } else if (theme === 'crystal_cave') {
        this.createPlatform(0, 0, this.nextSpawnZ + segmentLen / 2, 8.2, 2, segmentLen, false);

        const safeLane = lanes[Math.floor(this.nextRand() * lanes.length)];
        if (this.nextRand() < obstacleFrequency) {
          const rollerX = safeLane === 0 ? 2.0 : safeLane === -2.6 ? 1.3 : -1.3;
          this.spawnSpikedRoller(rollerX, 1.25, this.nextSpawnZ + segmentLen * 0.5);
        }

        if (this.nextRand() > 0.5) {
          this.spawnJumpPad(safeLane, 0.05, this.nextSpawnZ + 3);
        }

        this.spawnCrystal(safeLane, 1.5, this.nextSpawnZ + segmentLen * 0.5);
        this.spawnCoinLine(safeLane, 1.0, this.nextSpawnZ + 2, 3);
        this.nextSpawnZ += segmentLen + 2.5;
      } else if (theme === 'neon_citadel') {
        this.createPlatform(0, 0, this.nextSpawnZ + segmentLen / 2, 8.4, 2, segmentLen, false);

        const safeLane = lanes[Math.floor(this.nextRand() * lanes.length)];
        const hazardLanes = lanes.filter((l) => l !== safeLane);

        this.spawnSpeedPad(safeLane, 0.05, this.nextSpawnZ + 3.2);
        this.spawnCoinLine(safeLane, 1.0, this.nextSpawnZ + 6, 4);
        this.spawnLaserGrid(hazardLanes[0], 1.4, this.nextSpawnZ + segmentLen * 0.45);
        if (this.nextRand() < 0.72) {
          this.spawnLaserGrid(hazardLanes[1], 1.4, this.nextSpawnZ + segmentLen * 0.65);
        }
        if (this.spawnCounter % 2 === 0) {
          this.spawnRiftGate(0, 1.8, this.nextSpawnZ + segmentLen * 0.85);
          this.spawnEnergyOrb(safeLane, 1.35, this.nextSpawnZ + segmentLen * 0.25);
        } else {
          this.spawnCrystal(safeLane, 1.5, this.nextSpawnZ + segmentLen * 0.75);
        }

        this.nextSpawnZ += segmentLen + 2.2;
      } else if (theme === 'volcanic_forge') {
        const isCollapse = this.spawnCounter % 2 === 0;
        this.createPlatform(0, 0, this.nextSpawnZ + segmentLen / 2, 8.2, 2, segmentLen, isCollapse);

        const openLane = lanes[Math.floor(this.nextRand() * lanes.length)];
        const dangerLanes = lanes.filter((l) => l !== openLane);

        this.spawnRotatingBlade(dangerLanes[0], 1.35, this.nextSpawnZ + segmentLen * 0.45);
        if (this.nextRand() < 0.68) {
          this.spawnRotatingBlade(dangerLanes[1], 1.35, this.nextSpawnZ + segmentLen * 0.72);
        }
        if (this.nextRand() > 0.45) {
          this.spawnJumpPad(openLane, 0.05, this.nextSpawnZ + 2.8);
          this.spawnCoinArc(openLane, 1.8, this.nextSpawnZ + 5, 4);
        } else {
          this.spawnCoinLine(openLane, 1.0, this.nextSpawnZ + 4, 4);
        }
        this.spawnCrystal(openLane, 1.5, this.nextSpawnZ + segmentLen * 0.65);

        this.nextSpawnZ += segmentLen + 2.6;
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
        this.spawnRotatingBlade(blocked[0], 1.35, this.nextSpawnZ + segmentLen * 0.4);
        this.spawnLaserGrid(blocked[1], 1.4, this.nextSpawnZ + segmentLen * 0.62);
        if (this.spawnCounter % 2 === 1) {
          this.spawnRiftGate(0, 1.8, this.nextSpawnZ + segmentLen * 0.86);
          this.spawnEnergyOrb(heroLane, 1.35, this.nextSpawnZ + segmentLen * 0.22);
        }
        this.spawnCrystal(heroLane, 1.5, this.nextSpawnZ + segmentLen * 0.55);
        this.spawnCoinArc(heroLane, 1.2, this.nextSpawnZ + 4, 4);

        this.nextSpawnZ += segmentLen + 3.0;
      } else {
        this.createPlatform(0, 0, this.nextSpawnZ + segmentLen / 2, 8.2, 2, segmentLen, false);

        if (this.nextRand() < obstacleFrequency) {
          const obsLane = lanes[Math.floor(this.nextRand() * lanes.length)];
          this.spawnRotatingBlade(obsLane, 1.35, this.nextSpawnZ + segmentLen * 0.5);

          if (this.nextRand() < extraObstacleChance) {
            const remaining = lanes.filter((l) => l !== obsLane);
            this.spawnLaserGrid(remaining[0], 1.4, this.nextSpawnZ + segmentLen * 0.8);
          }

          const freeLanes = lanes.filter((l) => l !== obsLane);
          this.spawnCoinLine(freeLanes[0], 1.0, this.nextSpawnZ + 4, 4);
          if (this.nextRand() > 0.4) {
            this.spawnCrystal(freeLanes[freeLanes.length - 1], 1.4, this.nextSpawnZ + segmentLen * 0.5);
          }
        } else {
          this.spawnCoinArc(0, 1.0, this.nextSpawnZ + 4, 4);
          this.spawnCrystal(0, 1.4, this.nextSpawnZ + segmentLen * 0.6);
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

    const topGeo = new THREE.BoxGeometry(w, 0.4, d);
    const topMesh = new THREE.Mesh(
      topGeo,
      isCollapsible ? this.hazardMaterial : this.stoneMaterial
    );
    topMesh.position.y = y;
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    group.add(topMesh);

    const curbGeo = new THREE.BoxGeometry(0.3, 0.25, d);
    const leftCurb = new THREE.Mesh(curbGeo, this.curbMaterial);
    leftCurb.position.set(-w / 2 + 0.15, y + 0.2, 0);
    group.add(leftCurb);

    const rightCurb = new THREE.Mesh(curbGeo, this.curbMaterial);
    rightCurb.position.set(w / 2 - 0.15, y + 0.2, 0);
    group.add(rightCurb);

    const lineGeo = new THREE.PlaneGeometry(0.12, d);
    lineGeo.rotateX(-Math.PI / 2);
    const leftLine = new THREE.Mesh(lineGeo, this.laneMarkerMaterial);
    leftLine.position.set(-1.3, y + 0.21, 0);
    group.add(leftLine);

    const rightLine = new THREE.Mesh(lineGeo, this.laneMarkerMaterial);
    rightLine.position.set(1.3, y + 0.21, 0);
    group.add(rightLine);

    const baseGeo = new THREE.ConeGeometry(w * 0.55, h * 3, 6);
    baseGeo.rotateX(Math.PI);
    const baseMesh = new THREE.Mesh(baseGeo, this.stoneMaterial);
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
      isMoving,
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

  public ensureSafePlatformAt(z: number) {
    const hasPlatformUnder = this.platforms.some(
      (p) => !p.isCollapsed && z >= p.box.min.z && z <= p.box.max.z
    );
    if (!hasPlatformUnder) {
      this.createPlatform(0, 0, z + 8, 8.6, 2, 24, false, false);
    }
  }

  // --- Obstacles ---
  public spawnRotatingBlade(x: number, y: number, z: number) {
    const group = new THREE.Group();
    const centerGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.2, 12);
    const center = new THREE.Mesh(centerGeo, this.stoneMaterial);
    group.add(center);

    const bladeGeo = new THREE.BoxGeometry(2.2, 0.08, 0.28);
    const blade1 = new THREE.Mesh(bladeGeo, this.hazardMaterial);
    const blade2 = new THREE.Mesh(bladeGeo, this.hazardMaterial);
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
    const pillarGeo = new THREE.BoxGeometry(0.5, 3.2, 0.5);
    const leftP = new THREE.Mesh(pillarGeo, this.stoneMaterial);
    leftP.position.x = -3.0;
    const rightP = new THREE.Mesh(pillarGeo, this.stoneMaterial);
    rightP.position.x = 3.0;
    group.add(leftP);
    group.add(rightP);

    const energyGeo = new THREE.PlaneGeometry(5.6, 3.0);
    const energyMesh = new THREE.Mesh(
      energyGeo,
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
      })
    );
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
    const beamGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.5, 8);
    beamGeo.rotateZ(Math.PI / 2);
    const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: 0xef4444 }));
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
    const cylGeo = new THREE.CylinderGeometry(0.4, 0.4, 4.8, 12);
    cylGeo.rotateZ(Math.PI / 2);
    const roller = new THREE.Mesh(cylGeo, this.hazardMaterial);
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
    const padGeo = new THREE.PlaneGeometry(2.4, 2.5);
    padGeo.rotateX(-Math.PI / 2);
    const padMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.8,
    });
    const padMesh = new THREE.Mesh(padGeo, padMat);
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
    const padGeo = new THREE.CylinderGeometry(1.0, 1.2, 0.2, 16);
    const padMesh = new THREE.Mesh(
      padGeo,
      new THREE.MeshStandardMaterial({
        color: 0xa855f7,
        emissive: 0x7e22ce,
        emissiveIntensity: 0.6,
      })
    );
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
    const vortexMat = new THREE.MeshBasicMaterial({
      color: 0x0284c7,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    const vortex = new THREE.Mesh(vortexGeo, vortexMat);
    group.add(vortex);

    group.position.set(x, y + 2.5, z);
    this.scene.add(group);

    this.finishPortal = group;
    this.finishPortalBox.setFromCenterAndSize(
      new THREE.Vector3(x, y + 2.5, z),
      new THREE.Vector3(5.5, 5.5, 3.5)
    );
  }

  // --- Multi-Phase Elemental Boss Encounter (Campaign every 5 levels & Nonstop Boss Rush) ---
  public spawnBoss(
    x: number,
    y: number,
    z: number,
    levelId: number = 5,
    bossNumber: number = 1
  ) {
    this.disposeCurrentBoss();

    const isBossRush = levelId === BOSS_RUSH_LEVEL_ID;
    const archetypeIndex = isBossRush
      ? bossNumber - 1
      : levelId === 8
      ? 4
      : Math.max(0, Math.floor(levelId / 5) - 1);
    const spec = getBossArchetype(archetypeIndex);
    const isOmega = spec.element === 'omega' || levelId === 8 || (!isBossRush && levelId % 10 === 0);

    const group = new THREE.Group();

    const bodyGeo = new THREE.DodecahedronGeometry(2.8, 1);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: spec.bodyHex,
      emissive: spec.emissiveHex,
      emissiveIntensity: 0.45,
      metalness: 0.85,
      roughness: 0.22,
    });
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.castShadow = true;
    group.add(bodyMesh);

    const coreGeo = new THREE.OctahedronGeometry(1.2);
    const coreMesh = new THREE.Mesh(
      coreGeo,
      new THREE.MeshBasicMaterial({ color: spec.coreHex })
    );
    coreMesh.position.set(0, 0, -1.9);
    group.add(coreMesh);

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

    if (isOmega) {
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
        maxRadius: isOmega ? 22 : 19,
        active: false,
      });
    }

    const hp = isBossRush
      ? Math.round(280 * (1 + (bossNumber - 1) * 0.22))
      : (isOmega ? 420 : 280) + Math.min(340, Math.floor(Math.max(0, levelId - 5) / 35) * 14);

    const bossName = isBossRush
      ? `Guardian #${bossNumber} · ${spec.title}`
      : `${spec.title} · Stage ${levelId}`;

    this.boss = {
      group,
      bodyMesh,
      coreMesh,
      leftHand,
      rightHand,
      shockwaves,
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
        attackPatternLabel: 'Phase 1 · Shockwave & Laser Lock',
        attackTimer: 0.8,
        isStunned: false,
        stunTimer: 0,
      },
    };
  }

  public spawnNextBossRushGuardian(heroZ: number, bossNumber: number) {
    this.ensureSafePlatformAt(heroZ + 8);
    this.spawnBoss(0, 3, heroZ + 18, BOSS_RUSH_LEVEL_ID, bossNumber);
    soundManager.playBossSpawn();
    if (this.boss) {
      this.spawnBossHitExplosion(this.boss.group.position, this.boss.coreColorHex, false);
    }
  }

  public cycleEndlessAtmosphere(): void {
    this.manualAtmosphereOffset = (this.manualAtmosphereOffset + 1) % ENDLESS_ATMOSPHERES.length;
    const pool: GameplayWeatherKind[] = ['Clear Sky', 'Thunderstorm', 'Golden Hour'];
    const idx = (pool.indexOf(this.dynamicWeather) + 1) % pool.length;
    this.dynamicWeather = pool[idx];
    this.dynamicWeatherTimer = 24;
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
    if (this.dynamicWeather === 'Thunderstorm') {
      return {
        weatherKind: 'Thunderstorm',
        windForceX: Math.sin(this.weatherWindGustPhase) * 0.45,
        speedMult: 0.97,
        gravityMult: 1.06,
        lightningFlash: this.lightningFlashIntensity > 0.25,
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
    if (kind === 'clear') {
      this.weatherPoints.visible = false;
      return;
    }

    this.weatherPoints.visible = true;
    this.weatherMaterial.color.setHex(color);
    this.weatherMaterial.size = size;
    this.weatherMaterial.opacity = opacity;

    const minZ = heroZ - 8;
    const maxZ = heroZ + 44;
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
      }

      if (arr[idx + 1] < -2) {
        arr[idx + 1] = 17 + Math.random() * 3;
        arr[idx] = (Math.random() - 0.5) * 34;
      } else if (arr[idx + 1] > 19) {
        arr[idx + 1] = -1.5;
        arr[idx] = (Math.random() - 0.5) * 34;
      }

      if (arr[idx] < -18) arr[idx] = 18;
      if (arr[idx] > 18) arr[idx] = -18;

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

    this.weatherWindGustPhase += dt * 2.2;
    this.dynamicWeatherTimer -= dt;
    if (this.dynamicWeatherTimer <= 0) {
      const pool: GameplayWeatherKind[] = ['Clear Sky', 'Thunderstorm', 'Golden Hour'];
      const candidates = pool.filter((w) => w !== this.dynamicWeather);
      this.dynamicWeather = candidates[Math.floor(Math.random() * candidates.length)];
      this.dynamicWeatherTimer = 20 + Math.random() * 14;
    }

    if (this.lightningFlashIntensity > 0) {
      this.lightningFlashIntensity = Math.max(0, this.lightningFlashIntensity - dt * 5.2);
    }

    if (this.dynamicWeather === 'Thunderstorm') {
      this.currentWeatherType = 'rain';
      this.lightningCooldown -= dt;
      if (this.lightningCooldown <= 0) {
        this.lightningFlashIntensity = 1.0;
        this.lightningCooldown = 3.5 + Math.random() * 4.5;
      }
      if (this.lightningFlashIntensity > 0.15) {
        this.dirLight.intensity = 2.4 + this.lightningFlashIntensity * 3.5;
      }
      if (this.activeLevelConfig.id !== ENDLESS_LEVEL_ID) {
        this.currentAtmosphereLabel = 'Thunderstorm · Rain';
        this.updateWeatherParticles(dt, heroZ, now, 'rain', 0xbae6fd, 0.24, 0.78);
      }
    } else if (this.dynamicWeather === 'Golden Hour') {
      this.currentWeatherType = 'embers';
      if (this.activeLevelConfig.id !== ENDLESS_LEVEL_ID) {
        this.currentAtmosphereLabel = 'Golden Hour · Embers';
        this.skyUniforms.uHorizonColor.value.lerp(_targetHorizonColor.setHex(0xfb923c), dt * 0.9);
        this.updateWeatherParticles(dt, heroZ, now, 'embers', 0xfde047, 0.3, 0.78);
      }
    } else {
      this.currentWeatherType = 'clear';
      if (this.activeLevelConfig.id !== ENDLESS_LEVEL_ID) {
        this.currentAtmosphereLabel = 'Clear Sky · Tailwind';
        this.updateWeatherParticles(dt, heroZ, now, 'clear', 0xffffff, 0.25, 0);
      }
    }
  }

  private updateAdventureDayCycle(dt: number, heroZ: number) {
    if (
      !this.activeLevelConfig ||
      this.activeLevelConfig.id === ENDLESS_LEVEL_ID ||
      this.activeLevelConfig.id === BOSS_RUSH_LEVEL_ID
    ) {
      return;
    }

    const progress = THREE.MathUtils.clamp(
      heroZ / Math.max(200, this.activeLevelConfig.trackLength),
      0,
      1
    );
    const scaled = progress * (DAY_CYCLE_KEYFRAMES.length - 1);
    const idxA = Math.min(DAY_CYCLE_KEYFRAMES.length - 1, Math.floor(scaled));
    const idxB = Math.min(DAY_CYCLE_KEYFRAMES.length - 1, idxA + 1);
    const alpha = scaled - idxA;
    const kfA = DAY_CYCLE_KEYFRAMES[idxA];
    const kfB = DAY_CYCLE_KEYFRAMES[idxB];

    const blend = Math.min(1, dt * 2.0);

    // Blend level signature color with progressive Dawn -> Day -> Dusk -> Night skybox
    _lerpA.setHex(kfA.top);
    _lerpB.setHex(kfB.top);
    _targetSkyColor.copy(_lerpA).lerp(_lerpB, alpha);
    _lerpA.set(this.activeLevelConfig.skyColors.top);
    _targetSkyColor.lerp(_lerpA, 0.28);

    _lerpA.setHex(kfA.horizon);
    _lerpB.setHex(kfB.horizon);
    _targetHorizonColor.copy(_lerpA).lerp(_lerpB, alpha);
    _lerpA.set(this.activeLevelConfig.skyColors.bottom);
    _targetHorizonColor.lerp(_lerpA, 0.25);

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
    _targetFogColor.lerp(_lerpA, 0.3);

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
    if (this.scene.fog instanceof THREE.FogExp2) {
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
    this.currentWeatherType = preset.weather;

    const blend = Math.min(1, dt * 1.35);

    _targetSkyColor.setHex(preset.skyTop);
    _targetHorizonColor.setHex(preset.skyHorizon);
    _targetBottomColor.setHex(preset.skyBottom);
    _targetSunColor.setHex(preset.sun);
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
      preset.starOpacity,
      blend
    );

    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.lerp(_targetSkyColor, blend);
    }
    if (this.scene.fog instanceof THREE.FogExp2) {
      _targetFogColor.setHex(preset.fog);
      this.scene.fog.color.lerp(_targetFogColor, blend);
      this.scene.fog.density = THREE.MathUtils.lerp(
        this.scene.fog.density,
        preset.fogDensity,
        blend
      );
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

    const activeKind: WeatherKind =
      this.dynamicWeather === 'Thunderstorm'
        ? 'rain'
        : this.dynamicWeather === 'Golden Hour'
        ? 'embers'
        : preset.weather;

    const pColor =
      activeKind === 'rain' ? 0xbae6fd : activeKind === 'embers' ? 0xfdba74 : preset.particleColor;
    const pSize =
      activeKind === 'rain' ? 0.24 : activeKind === 'embers' ? 0.31 : preset.particleSize;
    const pOpacity =
      activeKind === 'clear' ? 0 : activeKind === 'rain' ? 0.78 : preset.particleOpacity || 0.8;

    this.updateWeatherParticles(dt, heroZ, now, activeKind, pColor, pSize, pOpacity);
  }

  // --- Dynamic World Tick Update ---
  public update(dt: number, heroZ: number) {
    // 0. Stream new segments ahead & recycle passed scenery
    this.streamWorldAhead(heroZ);
    this.cleanupBehind(heroZ);

    const now = performance.now() * 0.001;
    this.skyUniforms.uTime.value = now;
    this.skyDome.position.copy(this.camera.position);
    this.updateAdventureDayCycle(dt, heroZ);
    this.updateDynamicGameplayWeather(dt, heroZ, now);
    this.updateEndlessAtmosphere(dt, heroZ, now);

    // Animate Tutorial semi-transparent hologram guides
    for (const guide of this.tutorialGuides) {
      guide.position.y += Math.sin(now * 3.5 + guide.position.z) * dt * 0.35;
      guide.rotation.y += dt * 1.1;
    }

    // Recycle clouds ahead
    let cloudChanged = false;
    for (let i = 0; i < this.cloudData.length; i++) {
      const c = this.cloudData[i];
      if (c.z < heroZ - 60) {
        c.z += 45 * 18;
        _dummy.position.set(c.x, c.y, c.z);
        _dummy.scale.set(c.scale * 1.8, c.scale * 0.75, c.scale * 1.8);
        _dummy.updateMatrix();
        this.cloudsInstanced.setMatrixAt(i, _dummy.matrix);
        cloudChanged = true;
      }
    }
    if (cloudChanged) {
      this.cloudsInstanced.instanceMatrix.needsUpdate = true;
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

    // 3. Animate obstacles
    for (const obs of this.obstacles) {
      if (!obs.isActive) continue;
      if (obs.type === 'blade') {
        obs.mesh.rotation.y += dt * (obs.rotationSpeed || 4);
      } else if (obs.type === 'roller') {
        obs.mesh.rotation.x += dt * (obs.rotationSpeed || 5);
      } else if (obs.type === 'rift_gate') {
        obs.mesh.position.y = 1.8 + Math.sin(now * 3 + obs.z * 0.1) * 0.12;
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

      if (p.isCollapsible && p.collapseTimer && p.collapseTimer > 0) {
        p.collapseTimer -= dt;
        p.mesh.position.x = (Math.random() - 0.5) * 0.2;
        if (p.collapseTimer <= 0) {
          p.isCollapsed = true;
          p.mesh.position.y -= dt * 22;
          p.box.makeEmpty();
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

      // Keep Boss hovering menacingly ahead of runner across Boss Rush / Campaign Boss Gauntlet
      const targetBossZ = heroZ + 13.5;
      b.group.position.z = THREE.MathUtils.damp(b.group.position.z, targetBossZ, 12, dt);
      b.group.position.x = Math.sin(now * (0.9 + b.state.phase * 0.35)) * 2.3;
      b.group.position.y = 6.2 + Math.sin(now * 2.1) * 0.65;
      b.bodyMesh.rotation.y += dt * (0.55 + b.state.phase * 0.25);

      // Update Boss Rush sky aura smoothly to match current Elemental Guardian
      if (this.activeLevelConfig?.id === BOSS_RUSH_LEVEL_ID) {
        const blend = Math.min(1, dt * 1.8);
        this.skyUniforms.uTopColor.value.lerp(_targetSkyColor.setHex(spec.skyTopHex), blend);
        this.skyUniforms.uHorizonColor.value.lerp(
          _targetHorizonColor.setHex(spec.skyHorizonHex),
          blend
        );
      }

      // Evaluate Multi-Phase threshold transitions (Phase 1 -> Phase 2 -> Phase 3)
      const hpRatio = b.state.currentHealth / Math.max(1, b.state.maxHealth);
      const targetPhase = hpRatio <= 0.33 ? 3 : hpRatio <= 0.66 ? 2 : 1;
      if (targetPhase > b.state.phase) {
        b.state.phase = targetPhase;
        b.state.isStunned = false;
        b.state.attackTimer = 0.6;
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
        b.state.attackPatternLabel = 'Core Exposed · 2.2x Crit!';
        (b.coreMesh.material as THREE.MeshBasicMaterial).color.setHex(0xfde047);
        b.coreMesh.scale.setScalar(1.25 + Math.sin(now * 16) * 0.15);
        if (b.state.stunTimer <= 0) {
          b.state.isStunned = false;
          b.coreMesh.scale.setScalar(1.0);
          (b.coreMesh.material as THREE.MeshBasicMaterial).color.setHex(b.coreColorHex);
        }
      } else {
        b.coreMesh.scale.setScalar(1.0);
        b.state.attackPatternLabel =
          b.state.phase === 3
            ? 'Phase 3 · Overheat Finale'
            : b.state.phase === 2
            ? 'Phase 2 · Dual Hazard Barrage'
            : 'Phase 1 · Shockwave & Laser Lock';

        b.state.attackTimer += dt;
        const attackInterval = b.state.phase === 3 ? 1.95 : b.state.phase === 2 ? 2.45 : 3.0;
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

          // Spawn Phase-Unique Arena Hazards safely 26m ahead with guaranteed open escape route
          const lanes: (-2.6 | 0 | 2.6)[] = [-2.6, 0, 2.6];
          const safeLane = lanes[(b.salvoCount + Math.floor(this.nextRand() * 3)) % lanes.length];
          const dangerLanes = lanes.filter((l) => l !== safeLane);
          const hazardZ = heroZ + 28;
          this.spawnCounter++;

          if (b.state.phase === 1) {
            // Phase 1: Single targeted hazard + clear lane coins
            if (b.salvoCount % 2 === 0) {
              this.spawnLaserGrid(dangerLanes[0], 1.4, hazardZ);
            } else {
              this.spawnRotatingBlade(dangerLanes[0], 1.3, hazardZ);
            }
            this.spawnEnergyOrb(safeLane, 1.35, hazardZ);
          } else if (b.state.phase === 2) {
            // Phase 2: Dual-lane hazard barrage leaving 1 open speed lane
            this.spawnLaserGrid(dangerLanes[0], 1.4, hazardZ);
            this.spawnRotatingBlade(dangerLanes[1], 1.3, hazardZ + 1.5);
            this.spawnCoinLine(safeLane, 1.0, hazardZ - 1, 3);
          } else {
            // Phase 3: Overheat gauntlet + periodic core overheat stun window!
            this.spawnSpikedRoller(safeLane === 0 ? 1.8 : 0, 1.25, hazardZ);
            this.spawnRotatingBlade(dangerLanes[0], 1.3, hazardZ + 4);
            this.spawnEnergyOrb(safeLane, 1.35, hazardZ - 4);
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
    this.obstacles.forEach((o) => this.disposeObject3D(o.mesh));
    this.collectibles.forEach((c) => this.disposeObject3D(c.mesh));
    this.tutorialGuides.forEach((g) => this.disposeObject3D(g));
    if (this.finishPortal) this.disposeObject3D(this.finishPortal);
    this.disposeCurrentBoss();

    this.scene.remove(this.particleInstanced);
    (this.particleInstanced.material as THREE.Material).dispose();
    this.particleInstanced.dispose();
    this.sparkRingPool.forEach((r) => {
      (r.mesh.material as THREE.Material).dispose();
    });
    this.bladeWaves.forEach((w) => {
      this.scene.remove(w.mesh);
      (w.mesh.material as THREE.Material).dispose();
    });

    this.sharedGeometries.forEach((g) => g.dispose());
    this.sharedMaterials.forEach((m) => m.dispose());
    this.cloudsInstanced.geometry.dispose();
    (this.cloudsInstanced.material as THREE.Material).dispose();
    this.skyDome.geometry.dispose();
    (this.skyDome.material as THREE.ShaderMaterial).dispose();
    this.weatherPoints.geometry.dispose();
    this.weatherMaterial.dispose();
    this.stoneDeckTexture?.dispose();
    this.stoneBumpTexture?.dispose();
    this.stoneRoughTexture?.dispose();
    this.templeDeckTexture?.dispose();
    this.templeBumpTexture?.dispose();
    this.templeRoughTexture?.dispose();
    this.disposeComposer();
    this.renderer.dispose();
  }
}
