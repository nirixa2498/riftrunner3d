/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import {
  ArmorCosmetic,
  HeroAnimationState,
  HeroArchetype,
  HeroCharacterConfig,
  SwordCosmetic,
} from '../types/game';
import { CompanionDroneConfig } from './drones';
import { SkyPetDefinition } from './skyPets';

// Pre-allocated math variables for zero-GC in render loop
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();

export class HeroCharacter {
  public group: THREE.Group;
  public shadowDisc: THREE.Mesh;

  // Body parts for articulation
  public torso: THREE.Mesh;
  public chestCore: THREE.Mesh;
  public headGroup: THREE.Group;
  public helmet: THREE.Mesh;
  public visor: THREE.Mesh;
  public leftShoulder: THREE.Mesh;
  public rightShoulder: THREE.Mesh;
  public leftArm: THREE.Group;
  public rightArm: THREE.Group;
  public leftLeg: THREE.Group;
  public rightLeg: THREE.Group;
  public leftShin: THREE.Mesh;
  public rightShin: THREE.Mesh;
  public capeMesh: THREE.Mesh;
  public capeGeometry: THREE.PlaneGeometry;

  // Weapon & FX
  public swordGroup: THREE.Group;
  public swordBlade: THREE.Mesh;
  public swordGlow: THREE.Mesh;
  public swordTrailParticles: THREE.Points;
  public swordTrailPositions: Float32Array;
  public swordTrailLifetimes: Float32Array;

  // Dash ghosting & Streak Vanity Aura
  public dashGhosts: THREE.Group[] = [];
  private vanityAuraRing: THREE.Mesh;
  private vanityAuraHalo: THREE.Mesh;
  private vanityAuraMaterial: THREE.MeshBasicMaterial;
  private hasVanityAura: boolean = false;

  // Material & sharp texture references for live cosmetic swapping
  private armorMaterial: THREE.MeshStandardMaterial;
  private accentMaterial: THREE.MeshStandardMaterial;
  private glowMaterial: THREE.MeshBasicMaterial;
  private swordBladeMaterial: THREE.MeshStandardMaterial;
  private swordGlowMaterial: THREE.MeshBasicMaterial;
  private capeMaterial: THREE.MeshStandardMaterial;
  private armorAlbedoMap: THREE.CanvasTexture;
  private armorRoughnessMap: THREE.CanvasTexture;
  private armorBumpMap: THREE.CanvasTexture;
  private capeWeaveMap: THREE.CanvasTexture;

  // Character Archetype 3D Attachments (Kael, Nyx, Valkyrie-X, Titan-09)
  private currentArchetype: HeroArchetype = 'vanguard';
  private vanguardCrest: THREE.Mesh;
  private assassinGroup: THREE.Group;
  private assassinScarfLeft: THREE.Mesh;
  private assassinScarfRight: THREE.Mesh;
  private seraphGroup: THREE.Group;
  private seraphWingLeft: THREE.Mesh;
  private seraphWingRight: THREE.Mesh;
  private seraphHalo: THREE.Mesh;
  private roninGroup: THREE.Group;
  private roninPauldronLeft: THREE.Mesh;
  private roninPauldronRight: THREE.Mesh;
  private wingGlowMaterial: THREE.MeshBasicMaterial;

  // Hover-Glide Holographic Wings & Rail Grind Aura
  private glideWingsGroup: THREE.Group;
  private leftGlideWing: THREE.Mesh;
  private rightGlideWing: THREE.Mesh;
  private glideWingExpand: number = 0;
  private railSparkAura: THREE.Mesh;

  // Orbiting Flying Companion Drone Rig
  private droneGroup: THREE.Group;
  private droneCore: THREE.Mesh;
  private droneDiamond: THREE.Mesh;
  private droneRing: THREE.Mesh;
  private droneWingLeft: THREE.Mesh;
  private droneWingRight: THREE.Mesh;
  private droneCrown: THREE.Mesh;
  private droneBodyMat: THREE.MeshStandardMaterial;
  private droneGlowMat: THREE.MeshBasicMaterial;
  private droneWingMat: THREE.MeshBasicMaterial;

  // Hover-Bike Turbo Transformation Rig
  private hoverBikeGroup: THREE.Group;
  private hoverBikeFlameLeft: THREE.Mesh;
  private hoverBikeFlameRight: THREE.Mesh;

  // Flying Sky Pet Companion Rig (left shoulder opposite drone)
  private skyPetGroup: THREE.Group;
  private skyPetWingLeft: THREE.Mesh;
  private skyPetWingRight: THREE.Mesh;
  private skyPetTail: THREE.Mesh;
  private skyPetHalo: THREE.Mesh;
  private skyPetCrest: THREE.Mesh;
  private skyPetBodyMat: THREE.MeshStandardMaterial;
  private skyPetWingMat: THREE.MeshStandardMaterial;
  private skyPetGlowMat: THREE.MeshBasicMaterial;
  private skyPetLevel: number = 1;
  private skyPetEquipped: boolean = false;

  // Overhead Zipline Hook Beam
  private ziplineHookBeam: THREE.Mesh;
  private phantomAuraRing: THREE.Mesh;
  private isZipliningVisual: boolean = false;
  private isPhantomActive: boolean = false;

  // Animation timeline state
  public animState: HeroAnimationState = 'idle';
  private animTimer: number = 0;
  private runCycle: number = 0;
  private attackPhase: number = 0;
  private attackDuration: number = 0.28;

  private createArmorTextureSet(): {
    map: THREE.CanvasTexture;
    roughnessMap: THREE.CanvasTexture;
    bumpMap: THREE.CanvasTexture;
  } {
    const size = 512;

    const mapCanvas = document.createElement('canvas');
    mapCanvas.width = size;
    mapCanvas.height = size;
    const mCtx = mapCanvas.getContext('2d');

    const roughCanvas = document.createElement('canvas');
    roughCanvas.width = size;
    roughCanvas.height = size;
    const rCtx = roughCanvas.getContext('2d');

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bCtx = bumpCanvas.getContext('2d');

    if (mCtx && rCtx && bCtx) {
      // Base neutral bright albedo so armor tint colors stay faithful and punchy
      mCtx.fillStyle = '#e2e8f0';
      mCtx.fillRect(0, 0, size, size);

      rCtx.fillStyle = '#5a5a5a';
      rCtx.fillRect(0, 0, size, size);

      bCtx.fillStyle = '#808080';
      bCtx.fillRect(0, 0, size, size);

      // Fine brushed metallic micro-grain
      for (let y = 0; y < size; y += 4) {
        const shade = y % 8 === 0 ? 242 : 220;
        mCtx.fillStyle = `rgb(${shade},${shade + 2},${shade + 4})`;
        mCtx.fillRect(0, y, size, 2);
      }

      // Crisp tactical carbon-diamond weave pattern
      mCtx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
      mCtx.lineWidth = 2;
      rCtx.strokeStyle = '#9a9a9a';
      rCtx.lineWidth = 2;
      bCtx.strokeStyle = '#505050';
      bCtx.lineWidth = 2;

      const step = 32;
      for (let i = -size; i < size * 2; i += step) {
        mCtx.beginPath();
        mCtx.moveTo(i, 0);
        mCtx.lineTo(i + size, size);
        mCtx.moveTo(i + size, 0);
        mCtx.lineTo(i, size);
        mCtx.stroke();

        rCtx.beginPath();
        rCtx.moveTo(i, 0);
        rCtx.lineTo(i + size, size);
        rCtx.stroke();

        bCtx.beginPath();
        bCtx.moveTo(i, 0);
        bCtx.lineTo(i + size, size);
        bCtx.stroke();
      }

      // Sharp segmented armor plate borders, machined bevel highlights & corner rivets
      const panels = 2;
      const pSize = size / panels;
      for (let row = 0; row < panels; row++) {
        for (let col = 0; col < panels; col++) {
          const px = col * pSize;
          const py = row * pSize;

          mCtx.strokeStyle = 'rgba(15, 23, 42, 0.58)';
          mCtx.lineWidth = 6;
          mCtx.strokeRect(px + 6, py + 6, pSize - 12, pSize - 12);

          mCtx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
          mCtx.lineWidth = 3;
          mCtx.strokeRect(px + 12, py + 12, pSize - 24, pSize - 24);

          // Corner armor rivets for crisp silhouette detail
          mCtx.fillStyle = 'rgba(255, 255, 255, 0.82)';
          const rOff = 22;
          const rivets = [
            [px + rOff, py + rOff],
            [px + pSize - rOff, py + rOff],
            [px + rOff, py + pSize - rOff],
            [px + pSize - rOff, py + pSize - rOff],
          ];
          rivets.forEach(([rx, ry]) => {
            mCtx.beginPath();
            mCtx.arc(rx, ry, 4, 0, Math.PI * 2);
            mCtx.fill();
          });

          rCtx.strokeStyle = '#1e1e1e';
          rCtx.lineWidth = 5;
          rCtx.strokeRect(px + 10, py + 10, pSize - 20, pSize - 20);

          bCtx.strokeStyle = '#181818';
          bCtx.lineWidth = 6;
          bCtx.strokeRect(px + 6, py + 6, pSize - 12, pSize - 12);

          bCtx.strokeStyle = '#e5e5e5';
          bCtx.lineWidth = 3;
          bCtx.strokeRect(px + 12, py + 12, pSize - 24, pSize - 24);
        }
      }
    }

    const map = new THREE.CanvasTexture(mapCanvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.magFilter = THREE.LinearFilter;
    map.needsUpdate = true;

    const roughnessMap = new THREE.CanvasTexture(roughCanvas);
    roughnessMap.wrapS = THREE.RepeatWrapping;
    roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.minFilter = THREE.LinearMipmapLinearFilter;
    roughnessMap.magFilter = THREE.LinearFilter;
    roughnessMap.needsUpdate = true;

    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.minFilter = THREE.LinearMipmapLinearFilter;
    bumpMap.magFilter = THREE.LinearFilter;
    bumpMap.needsUpdate = true;

    return { map, roughnessMap, bumpMap };
  }

  private createCapeTexture(): THREE.CanvasTexture {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, 0, size);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.78, '#cbd5e1');
      grad.addColorStop(1, '#38bdf8');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.lineWidth = 2;
      for (let i = -size; i < size * 2; i += 16) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + size, size);
        ctx.stroke();
      }
      // Crisp lower trim stripe
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.fillRect(0, size - 22, size, 4);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }

  constructor() {
    this.group = new THREE.Group();

    const armorTex = this.createArmorTextureSet();
    this.armorAlbedoMap = armorTex.map;
    this.armorRoughnessMap = armorTex.roughnessMap;
    this.armorBumpMap = armorTex.bumpMap;
    this.capeWeaveMap = this.createCapeTexture();

    // 1. Base Materials with crisp PBR surface detail & varying roughness/metalness
    this.armorMaterial = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      map: this.armorAlbedoMap,
      roughnessMap: this.armorRoughnessMap,
      bumpMap: this.armorBumpMap,
      bumpScale: 0.018,
      metalness: 0.86,
      roughness: 0.4,
      envMapIntensity: 1.55,
    });

    this.accentMaterial = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      map: this.armorAlbedoMap,
      bumpMap: this.armorBumpMap,
      bumpScale: 0.012,
      metalness: 0.72,
      roughness: 0.32,
      envMapIntensity: 1.38,
    });

    this.glowMaterial = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
    });

    this.swordBladeMaterial = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.85,
      metalness: 0.92,
      roughness: 0.1,
    });

    this.swordGlowMaterial = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
    });

    // 2. Contact Ground Shadow & Streak Milestone Vanity Aura
    const shadowGeo = new THREE.CircleGeometry(0.7, 24);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    this.shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
    this.shadowDisc.position.y = 0.02; // prevent z-fighting
    this.group.add(this.shadowDisc);

    this.vanityAuraMaterial = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const auraRingGeo = new THREE.TorusGeometry(0.88, 0.045, 8, 32);
    auraRingGeo.rotateX(Math.PI / 2);
    this.vanityAuraRing = new THREE.Mesh(auraRingGeo, this.vanityAuraMaterial);
    this.vanityAuraRing.position.y = 0.08;
    this.vanityAuraRing.visible = false;
    this.group.add(this.vanityAuraRing);

    const auraHaloGeo = new THREE.TorusGeometry(0.72, 0.03, 8, 28);
    this.vanityAuraHalo = new THREE.Mesh(auraHaloGeo, this.vanityAuraMaterial);
    this.vanityAuraHalo.position.set(0, 1.15, -0.15);
    this.vanityAuraHalo.visible = false;
    this.group.add(this.vanityAuraHalo);

    // 3. Torso (Primary silhouette)
    const torsoGeo = new THREE.BoxGeometry(0.55, 0.65, 0.35);
    this.torso = new THREE.Mesh(torsoGeo, this.armorMaterial);
    this.torso.position.y = 1.15;
    this.torso.castShadow = true;
    this.torso.receiveShadow = true;
    this.group.add(this.torso);

    // Chest energy core (accent detail)
    const coreGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.38, 16);
    coreGeo.rotateX(Math.PI / 2);
    this.chestCore = new THREE.Mesh(coreGeo, this.glowMaterial);
    this.chestCore.position.set(0, 1.25, 0.02);
    this.group.add(this.chestCore);

    // 4. Head & Helmet (Secondary silhouette)
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 1.62, 0);

    const helmetGeo = new THREE.BoxGeometry(0.36, 0.38, 0.38);
    this.helmet = new THREE.Mesh(helmetGeo, this.armorMaterial);
    this.helmet.castShadow = true;
    this.headGroup.add(this.helmet);

    // Aerodynamic helmet crest (Vanguard default)
    const crestGeo = new THREE.ConeGeometry(0.08, 0.3, 4);
    crestGeo.rotateX(-Math.PI / 4);
    this.vanguardCrest = new THREE.Mesh(crestGeo, this.accentMaterial);
    this.vanguardCrest.position.set(0, 0.22, -0.05);
    this.headGroup.add(this.vanguardCrest);

    // Glowing Visor slit (accent detail)
    const visorGeo = new THREE.BoxGeometry(0.3, 0.08, 0.05);
    this.visor = new THREE.Mesh(visorGeo, this.glowMaterial);
    this.visor.position.set(0, 0.02, 0.18);
    this.headGroup.add(this.visor);

    this.group.add(this.headGroup);

    // --- Archetype Silhouette Modules ---
    this.wingGlowMaterial = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    // A) Assassin (Nyx · Cyber Shadow): Twin fox-crest helmet fins + twin cyber-scarf ribbons
    this.assassinGroup = new THREE.Group();
    const earGeo = new THREE.ConeGeometry(0.06, 0.28, 4);
    const leftEar = new THREE.Mesh(earGeo, this.accentMaterial);
    leftEar.position.set(-0.14, 1.84, -0.02);
    leftEar.rotation.set(-0.25, 0, 0.28);
    const rightEar = new THREE.Mesh(earGeo, this.accentMaterial);
    rightEar.position.set(0.14, 1.84, -0.02);
    rightEar.rotation.set(-0.25, 0, -0.28);
    this.assassinGroup.add(leftEar, rightEar);

    const scarfGeo = new THREE.BoxGeometry(0.11, 0.04, 0.72);
    scarfGeo.translate(0, 0, -0.36);
    this.assassinScarfLeft = new THREE.Mesh(scarfGeo, this.wingGlowMaterial);
    this.assassinScarfLeft.position.set(-0.14, 1.44, -0.15);
    this.assassinScarfRight = new THREE.Mesh(scarfGeo, this.wingGlowMaterial);
    this.assassinScarfRight.position.set(0.14, 1.44, -0.15);
    this.assassinGroup.add(this.assassinScarfLeft, this.assassinScarfRight);
    this.assassinGroup.visible = false;
    this.group.add(this.assassinGroup);

    // B) Seraph (Valkyrie-X · Seraph): Dual translucent thruster wings + glowing halo crown
    this.seraphGroup = new THREE.Group();
    const wingGeo = new THREE.BoxGeometry(0.76, 0.28, 0.04);
    wingGeo.translate(0.42, 0.08, 0);
    this.seraphWingLeft = new THREE.Mesh(wingGeo, this.wingGlowMaterial);
    this.seraphWingLeft.position.set(-0.12, 1.32, -0.22);
    this.seraphWingLeft.rotation.set(0.18, 2.75, 0.24);
    this.seraphWingRight = new THREE.Mesh(wingGeo, this.wingGlowMaterial);
    this.seraphWingRight.position.set(0.12, 1.32, -0.22);
    this.seraphWingRight.rotation.set(0.18, -0.39, 0.24);

    const haloGeo = new THREE.TorusGeometry(0.24, 0.028, 8, 24);
    haloGeo.rotateX(Math.PI / 2);
    this.seraphHalo = new THREE.Mesh(haloGeo, this.glowMaterial);
    this.seraphHalo.position.set(0, 1.94, -0.04);
    this.seraphGroup.add(this.seraphWingLeft, this.seraphWingRight, this.seraphHalo);
    this.seraphGroup.visible = false;
    this.group.add(this.seraphGroup);

    // C) Ronin (Titan-09 · Nova Ronin): Horned oni crest + dorsal reactor fins + heavy angular pauldrons
    this.roninGroup = new THREE.Group();
    const hornGeo = new THREE.ConeGeometry(0.055, 0.34, 4);
    const leftHorn = new THREE.Mesh(hornGeo, this.glowMaterial);
    leftHorn.position.set(-0.18, 1.85, 0.14);
    leftHorn.rotation.set(0.42, 0, 0.55);
    const rightHorn = new THREE.Mesh(hornGeo, this.glowMaterial);
    rightHorn.position.set(0.18, 1.85, 0.14);
    rightHorn.rotation.set(0.42, 0, -0.55);

    const dorsalGeo = new THREE.BoxGeometry(0.08, 0.42, 0.24);
    const dorsalLeft = new THREE.Mesh(dorsalGeo, this.accentMaterial);
    dorsalLeft.position.set(-0.16, 1.48, -0.24);
    dorsalLeft.rotation.set(-0.35, 0, 0.2);
    const dorsalRight = new THREE.Mesh(dorsalGeo, this.accentMaterial);
    dorsalRight.position.set(0.16, 1.48, -0.24);
    dorsalRight.rotation.set(-0.35, 0, -0.2);

    const heavyPauldronGeo = new THREE.BoxGeometry(0.32, 0.24, 0.34);
    this.roninPauldronLeft = new THREE.Mesh(heavyPauldronGeo, this.accentMaterial);
    this.roninPauldronLeft.position.set(-0.44, 1.44, 0);
    this.roninPauldronLeft.rotation.z = 0.22;
    this.roninPauldronRight = new THREE.Mesh(heavyPauldronGeo, this.accentMaterial);
    this.roninPauldronRight.position.set(0.44, 1.44, 0);
    this.roninPauldronRight.rotation.z = -0.22;

    this.roninGroup.add(
      leftHorn,
      rightHorn,
      dorsalLeft,
      dorsalRight,
      this.roninPauldronLeft,
      this.roninPauldronRight
    );
    this.roninGroup.visible = false;
    this.group.add(this.roninGroup);

    // 5. Pauldrons (Shoulder armor plates)
    const pauldronGeo = new THREE.BoxGeometry(0.22, 0.18, 0.26);
    this.leftShoulder = new THREE.Mesh(pauldronGeo, this.accentMaterial);
    this.leftShoulder.position.set(-0.38, 1.4, 0);
    this.group.add(this.leftShoulder);

    this.rightShoulder = new THREE.Mesh(pauldronGeo, this.accentMaterial);
    this.rightShoulder.position.set(0.38, 1.4, 0);
    this.group.add(this.rightShoulder);

    // 6. Articulated Arms
    // Left Arm
    this.leftArm = new THREE.Group();
    this.leftArm.position.set(-0.35, 1.35, 0);
    const armGeo = new THREE.CylinderGeometry(0.08, 0.07, 0.5, 8);
    const leftArmMesh = new THREE.Mesh(armGeo, this.armorMaterial);
    leftArmMesh.position.y = -0.25;
    leftArmMesh.castShadow = true;
    this.leftArm.add(leftArmMesh);
    this.group.add(this.leftArm);

    // Right Arm (holds weapon)
    this.rightArm = new THREE.Group();
    this.rightArm.position.set(0.35, 1.35, 0);
    const rightArmMesh = new THREE.Mesh(armGeo, this.armorMaterial);
    rightArmMesh.position.y = -0.25;
    rightArmMesh.castShadow = true;
    this.rightArm.add(rightArmMesh);

    // 7. Energy Sword
    this.swordGroup = new THREE.Group();
    this.swordGroup.position.set(0, -0.48, 0.12);
    this.swordGroup.rotation.x = Math.PI / 3;

    // Hilt & Guard
    const hiltGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.28, 8);
    const hiltMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.95, roughness: 0.2 });
    const hiltMesh = new THREE.Mesh(hiltGeo, hiltMat);
    this.swordGroup.add(hiltMesh);

    const guardGeo = new THREE.BoxGeometry(0.24, 0.04, 0.08);
    const guardMesh = new THREE.Mesh(guardGeo, this.accentMaterial);
    guardMesh.position.y = 0.14;
    this.swordGroup.add(guardMesh);

    // Energy Blade
    const bladeGeo = new THREE.BoxGeometry(0.08, 1.05, 0.03);
    bladeGeo.translate(0, 0.65, 0);
    this.swordBlade = new THREE.Mesh(bladeGeo, this.swordBladeMaterial);
    this.swordBlade.castShadow = false;
    this.swordGroup.add(this.swordBlade);

    // Blade Energy Sheath Glow
    const bladeGlowGeo = new THREE.BoxGeometry(0.12, 1.1, 0.06);
    bladeGlowGeo.translate(0, 0.65, 0);
    this.swordGlow = new THREE.Mesh(bladeGlowGeo, this.swordGlowMaterial);
    this.swordGroup.add(this.swordGlow);

    this.rightArm.add(this.swordGroup);
    this.group.add(this.rightArm);

    // 8. Articulated Legs
    const legGeo = new THREE.CylinderGeometry(0.11, 0.09, 0.45, 8);
    const shinGeo = new THREE.BoxGeometry(0.16, 0.48, 0.24);

    // Left Leg
    this.leftLeg = new THREE.Group();
    this.leftLeg.position.set(-0.16, 0.85, 0);
    const leftThigh = new THREE.Mesh(legGeo, this.armorMaterial);
    leftThigh.position.y = -0.22;
    leftThigh.castShadow = true;
    this.leftLeg.add(leftThigh);

    this.leftShin = new THREE.Mesh(shinGeo, this.accentMaterial);
    this.leftShin.position.set(0, -0.62, 0.03);
    this.leftShin.castShadow = true;
    this.leftLeg.add(this.leftShin);
    this.group.add(this.leftLeg);

    // Right Leg
    this.rightLeg = new THREE.Group();
    this.rightLeg.position.set(0.16, 0.85, 0);
    const rightThigh = new THREE.Mesh(legGeo, this.armorMaterial);
    rightThigh.position.y = -0.22;
    rightThigh.castShadow = true;
    this.rightLeg.add(rightThigh);

    this.rightShin = new THREE.Mesh(shinGeo, this.accentMaterial);
    this.rightShin.position.set(0, -0.62, 0.03);
    this.rightShin.castShadow = true;
    this.rightLeg.add(this.rightShin);
    this.group.add(this.rightLeg);

    // 9. Flowing Cape (attached behind torso) with crisp tactical weave texture
    this.capeGeometry = new THREE.PlaneGeometry(0.48, 0.85, 4, 6);
    this.capeGeometry.translate(0, -0.42, 0);
    this.capeMaterial = new THREE.MeshStandardMaterial({
      color: 0x0369a1,
      map: this.capeWeaveMap,
      roughness: 0.62,
      metalness: 0.18,
      side: THREE.DoubleSide,
    });
    this.capeMesh = new THREE.Mesh(this.capeGeometry, this.capeMaterial);
    this.capeMesh.position.set(0, 1.45, -0.2);
    this.capeMesh.rotation.x = 0.15;
    this.group.add(this.capeMesh);

    // 10. Sword Trail Particles
    const trailCount = 60;
    const trailGeo = new THREE.BufferGeometry();
    this.swordTrailPositions = new Float32Array(trailCount * 3);
    this.swordTrailLifetimes = new Float32Array(trailCount);
    trailGeo.setAttribute('position', new THREE.BufferAttribute(this.swordTrailPositions, 3));
    const trailMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.16,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.swordTrailParticles = new THREE.Points(trailGeo, trailMat);
    this.group.add(this.swordTrailParticles);

    // 11. Deployable Holographic Hover-Glide Wings
    this.glideWingsGroup = new THREE.Group();
    this.glideWingsGroup.position.set(0, 1.38, -0.22);
    const gliderSpanGeo = new THREE.BoxGeometry(1.18, 0.04, 0.42);
    gliderSpanGeo.translate(0.62, 0, -0.06);

    const gliderMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.leftGlideWing = new THREE.Mesh(gliderSpanGeo, gliderMat);
    this.leftGlideWing.rotation.set(0.08, Math.PI - 0.28, -0.08);
    this.rightGlideWing = new THREE.Mesh(gliderSpanGeo, gliderMat);
    this.rightGlideWing.rotation.set(0.08, 0.28, 0.08);

    const thrusterCoreGeo = new THREE.BoxGeometry(0.46, 0.14, 0.16);
    const thrusterCore = new THREE.Mesh(thrusterCoreGeo, this.accentMaterial);
    this.glideWingsGroup.add(thrusterCore, this.leftGlideWing, this.rightGlideWing);
    this.glideWingsGroup.scale.setScalar(0.001);
    this.glideWingsGroup.visible = false;
    this.group.add(this.glideWingsGroup);

    // 12. Sky-Rail Grind Under-Boot Spark Ring
    const grindAuraGeo = new THREE.RingGeometry(0.24, 0.48, 16);
    grindAuraGeo.rotateX(-Math.PI / 2);
    const grindAuraMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.railSparkAura = new THREE.Mesh(grindAuraGeo, grindAuraMat);
    this.railSparkAura.position.set(0, 0.08, 0);
    this.railSparkAura.visible = false;
    this.group.add(this.railSparkAura);

    // Flying Companion Drone Rig (hovers beside hero's upper-right shoulder)
    this.droneGroup = new THREE.Group();
    this.droneGroup.position.set(0.95, 2.05, 0.2);

    this.droneBodyMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.35,
      metalness: 0.72,
    });
    this.droneGlowMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.95,
    });
    this.droneWingMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });

    this.droneCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 14, 14),
      this.droneBodyMat
    );
    this.droneGroup.add(this.droneCore);

    const droneEye = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 10, 10),
      this.droneGlowMat
    );
    droneEye.position.set(0, 0, 0.16);
    this.droneGroup.add(droneEye);

    this.droneDiamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      this.droneBodyMat
    );
    this.droneDiamond.visible = false;
    this.droneGroup.add(this.droneDiamond);

    this.droneRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.032, 8, 24),
      this.droneGlowMat
    );
    this.droneRing.rotation.x = Math.PI * 0.4;
    this.droneGroup.add(this.droneRing);

    const droneWingGeo = new THREE.BoxGeometry(0.38, 0.035, 0.16);
    this.droneWingLeft = new THREE.Mesh(droneWingGeo, this.droneWingMat);
    this.droneWingLeft.position.set(-0.34, 0.04, -0.02);
    this.droneWingLeft.rotation.z = 0.25;
    this.droneGroup.add(this.droneWingLeft);

    this.droneWingRight = new THREE.Mesh(droneWingGeo, this.droneWingMat);
    this.droneWingRight.position.set(0.34, 0.04, -0.02);
    this.droneWingRight.rotation.z = -0.25;
    this.droneGroup.add(this.droneWingRight);

    this.droneCrown = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.028, 6, 12),
      this.droneWingMat
    );
    this.droneCrown.position.y = 0.28;
    this.droneCrown.rotation.x = Math.PI * 0.5;
    this.droneCrown.visible = false;
    this.droneGroup.add(this.droneCrown);

    this.group.add(this.droneGroup);

    // Flying Sky Pet Companion Rig (mythical winged spirit opposite drone on left shoulder)
    this.skyPetGroup = new THREE.Group();
    this.skyPetGroup.position.set(-1.05, 2.15, 0.25);
    this.skyPetGroup.visible = false;

    this.skyPetBodyMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a8a,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.45,
      roughness: 0.28,
      metalness: 0.4,
    });
    this.skyPetWingMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x67e8f9,
      emissiveIntensity: 0.65,
      roughness: 0.22,
      metalness: 0.25,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    });
    this.skyPetGlowMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9 });

    const petBody = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), this.skyPetBodyMat);
    petBody.scale.set(0.95, 0.85, 1.32);
    this.skyPetGroup.add(petBody);

    const petHead = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), this.skyPetBodyMat);
    petHead.position.set(0, 0.14, 0.28);
    this.skyPetGroup.add(petHead);

    const petEyeGeo = new THREE.SphereGeometry(0.036, 6, 6);
    const petEyeL = new THREE.Mesh(petEyeGeo, this.skyPetGlowMat);
    petEyeL.position.set(-0.075, 0.18, 0.42);
    const petEyeR = new THREE.Mesh(petEyeGeo, this.skyPetGlowMat);
    petEyeR.position.set(0.075, 0.18, 0.42);
    this.skyPetGroup.add(petEyeL, petEyeR);

    this.skyPetCrest = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 5), this.skyPetGlowMat);
    this.skyPetCrest.position.set(0, 0.34, 0.25);
    this.skyPetCrest.rotation.x = -0.35;
    this.skyPetGroup.add(this.skyPetCrest);

    const petWingGeo = new THREE.BoxGeometry(0.62, 0.04, 0.34);
    petWingGeo.translate(-0.31, 0, -0.05);
    this.skyPetWingLeft = new THREE.Mesh(petWingGeo, this.skyPetWingMat);
    this.skyPetWingLeft.position.set(-0.18, 0.08, 0.04);
    this.skyPetGroup.add(this.skyPetWingLeft);

    const petWingRightGeo = new THREE.BoxGeometry(0.62, 0.04, 0.34);
    petWingRightGeo.translate(0.31, 0, -0.05);
    this.skyPetWingRight = new THREE.Mesh(petWingRightGeo, this.skyPetWingMat);
    this.skyPetWingRight.position.set(0.18, 0.08, 0.04);
    this.skyPetGroup.add(this.skyPetWingRight);

    this.skyPetTail = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.56, 6), this.skyPetWingMat);
    this.skyPetTail.rotation.x = -Math.PI * 0.5;
    this.skyPetTail.position.set(0, -0.03, -0.45);
    this.skyPetGroup.add(this.skyPetTail);

    this.skyPetHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.34, 0.025, 6, 20),
      new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.72 })
    );
    this.skyPetHalo.rotation.x = Math.PI * 0.5;
    this.skyPetHalo.position.set(0, 0.38, 0);
    this.skyPetGroup.add(this.skyPetHalo);

    this.group.add(this.skyPetGroup);

    // Overhead Zipline Hook Beam (visible when latched onto an inter-island plasma zipline)
    this.ziplineHookBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 1.45, 8),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 })
    );
    this.ziplineHookBeam.position.set(0, 2.38, 0);
    this.ziplineHookBeam.visible = false;
    this.group.add(this.ziplineHookBeam);

    // Phantom Surge / Ultimate Aura Ring
    this.phantomAuraRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.06, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.85 })
    );
    this.phantomAuraRing.rotation.x = Math.PI * 0.5;
    this.phantomAuraRing.position.set(0, 1.05, 0);
    this.phantomAuraRing.visible = false;
    this.group.add(this.phantomAuraRing);

    // Hover-Bike Turbo Transformation Rig (appears beneath hero during Hover-Bike segments)
    this.hoverBikeGroup = new THREE.Group();
    const bikeDeckMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0x0369a1,
      emissiveIntensity: 0.65,
      roughness: 0.25,
      metalness: 0.85,
    });
    const bikeNeonMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const bikeDeck = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 2.55), bikeDeckMat);
    bikeDeck.position.set(0, 0.26, 0.15);
    this.hoverBikeGroup.add(bikeDeck);

    const bikeNose = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.85, 6), bikeNeonMat);
    bikeNose.rotation.x = Math.PI * 0.5;
    bikeNose.position.set(0, 0.32, 1.65);
    this.hoverBikeGroup.add(bikeNose);

    const railTrimGeo = new THREE.BoxGeometry(0.1, 0.08, 2.45);
    const leftTrim = new THREE.Mesh(railTrimGeo, bikeNeonMat);
    leftTrim.position.set(-0.48, 0.34, 0.12);
    this.hoverBikeGroup.add(leftTrim);
    const rightTrim = new THREE.Mesh(railTrimGeo, bikeNeonMat);
    rightTrim.position.set(0.48, 0.34, 0.12);
    this.hoverBikeGroup.add(rightTrim);

    const flameGeo = new THREE.ConeGeometry(0.16, 1.25, 8);
    const flameMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
    });
    this.hoverBikeFlameLeft = new THREE.Mesh(flameGeo, flameMat);
    this.hoverBikeFlameLeft.rotation.x = -Math.PI * 0.5;
    this.hoverBikeFlameLeft.position.set(-0.28, 0.28, -1.6);
    this.hoverBikeGroup.add(this.hoverBikeFlameLeft);

    this.hoverBikeFlameRight = new THREE.Mesh(flameGeo, flameMat);
    this.hoverBikeFlameRight.rotation.x = -Math.PI * 0.5;
    this.hoverBikeFlameRight.position.set(0.28, 0.28, -1.6);
    this.hoverBikeGroup.add(this.hoverBikeFlameRight);

    this.hoverBikeGroup.visible = false;
    this.group.add(this.hoverBikeGroup);
  }

  // Live cosmetic customization
  public applyHeroCharacter(heroCfg: HeroCharacterConfig) {
    this.currentArchetype = heroCfg.archetype;
    this.vanguardCrest.visible = heroCfg.archetype === 'vanguard';
    this.assassinGroup.visible = heroCfg.archetype === 'assassin';
    this.seraphGroup.visible = heroCfg.archetype === 'seraph';
    this.roninGroup.visible = heroCfg.archetype === 'ronin';

    this.leftShoulder.visible = heroCfg.archetype !== 'ronin';
    this.rightShoulder.visible = heroCfg.archetype !== 'ronin';
    this.capeMesh.visible = heroCfg.archetype === 'vanguard' || heroCfg.archetype === 'ronin';

    // Subtle body proportion personality per Pro Max hero
    if (heroCfg.archetype === 'assassin') {
      this.torso.scale.set(0.88, 1.0, 0.88);
      this.group.scale.set(0.96, 1.0, 0.96);
    } else if (heroCfg.archetype === 'seraph') {
      this.torso.scale.set(0.92, 1.04, 0.92);
      this.group.scale.set(1.0, 1.03, 1.0);
    } else if (heroCfg.archetype === 'ronin') {
      this.torso.scale.set(1.14, 1.05, 1.12);
      this.group.scale.set(1.06, 1.05, 1.06);
    } else {
      this.torso.scale.set(1, 1, 1);
      this.group.scale.set(1, 1, 1);
    }

    this.wingGlowMaterial.color.set(heroCfg.emissiveColor);
    this.armorMaterial.color.set(heroCfg.primaryColor);
    this.accentMaterial.color.set(heroCfg.accentColor);
    this.capeMaterial.color.set(heroCfg.accentColor);
    this.glowMaterial.color.set(heroCfg.emissiveColor);
  }

  public getArchetype(): HeroArchetype {
    return this.currentArchetype;
  }

  public applyArmorCosmetic(armor: ArmorCosmetic) {
    this.armorMaterial.color.set(armor.primaryColor);
    this.accentMaterial.color.set(armor.accentColor);
    this.capeMaterial.color.set(armor.accentColor);
    this.glowMaterial.color.set(armor.emissiveColor);
    this.wingGlowMaterial.color.set(armor.emissiveColor);
  }

  public applyTextureSharpness(anisotropy: number) {
    const clampedAniso = Math.max(1, Math.min(16, anisotropy || 1));
    [
      this.armorAlbedoMap,
      this.armorRoughnessMap,
      this.armorBumpMap,
      this.capeWeaveMap,
    ].forEach((tex) => {
      tex.anisotropy = clampedAniso;
      tex.needsUpdate = true;
    });
  }

  public dispose() {
    this.armorAlbedoMap.dispose();
    this.armorRoughnessMap.dispose();
    this.armorBumpMap.dispose();
    this.capeWeaveMap.dispose();
    this.group.traverse((child) => {
      const obj = child as THREE.Mesh;
      obj.geometry?.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
  }

  public applySwordCosmetic(sword: SwordCosmetic) {
    this.swordBladeMaterial.color.set(sword.bladeColor);
    this.swordBladeMaterial.emissive.set(sword.glowColor);
    this.swordGlowMaterial.color.set(sword.glowColor);
    (this.swordTrailParticles.material as THREE.PointsMaterial).color.set(sword.trailColor);
  }

  public applyVanityAura(colorHex?: string) {
    if (!colorHex) {
      this.hasVanityAura = false;
      this.vanityAuraRing.visible = false;
      this.vanityAuraHalo.visible = false;
      return;
    }
    this.hasVanityAura = true;
    this.vanityAuraMaterial.color.set(colorHex);
    this.vanityAuraRing.visible = true;
    this.vanityAuraHalo.visible = true;
  }

  public applyDroneCosmetic(drone: CompanionDroneConfig) {
    this.droneBodyMat.color.set(drone.bodyColor);
    this.droneGlowMat.color.set(drone.glowColor);
    this.droneWingMat.color.set(drone.wingColor);
    this.droneCore.visible = drone.shape !== 'diamond';
    this.droneDiamond.visible = drone.shape === 'diamond';
    this.droneRing.visible = drone.shape === 'orb' || drone.shape === 'halo' || drone.shape === 'crown';
    this.droneWingLeft.visible = drone.shape !== 'halo';
    this.droneWingRight.visible = drone.shape !== 'halo';
    this.droneCrown.visible = drone.shape === 'crown';
  }

  public applyCustomNeonColors(accentHex?: string, glowHex?: string) {
    if (accentHex) {
      this.accentMaterial.color.set(accentHex);
      this.capeMaterial.color.set(accentHex);
    }
    if (glowHex) {
      this.glowMaterial.color.set(glowHex);
      this.wingGlowMaterial.color.set(glowHex);
    }
  }

  public setHoverBikeActive(active: boolean) {
    this.hoverBikeGroup.visible = active;
    if (active) {
      const flick = 0.85 + Math.sin(this.animTimer * 36) * 0.25;
      this.hoverBikeFlameLeft.scale.set(1, flick, 1);
      this.hoverBikeFlameRight.scale.set(1, flick, 1);
    }
  }

  public applySkyPet(pet: SkyPetDefinition | null, level: number = 1) {
    if (!pet || level < 1) {
      this.skyPetEquipped = false;
      this.skyPetGroup.visible = false;
      return;
    }
    this.skyPetEquipped = true;
    this.skyPetLevel = Math.max(1, Math.min(5, level));
    this.skyPetGroup.visible = true;
    this.skyPetBodyMat.color.set(pet.bodyColor);
    this.skyPetBodyMat.emissive.set(pet.glowColor);
    this.skyPetWingMat.color.set(pet.wingColor);
    this.skyPetWingMat.emissive.set(pet.glowColor);
    this.skyPetGlowMat.color.set(pet.accentColor);
    const scaleBoost = 0.92 + (this.skyPetLevel - 1) * 0.08;
    this.skyPetGroup.scale.setScalar(scaleBoost);
    this.skyPetHalo.visible = this.skyPetLevel >= 2 || pet.rarity === 'epic' || pet.rarity === 'legendary';
    this.skyPetCrest.visible = pet.species !== 'owl';
  }

  public setZipliningActive(active: boolean) {
    this.isZipliningVisual = active;
    this.ziplineHookBeam.visible = active;
  }

  public setUltimateAuraActive(active: boolean, colorHex: string = '#c084fc') {
    this.isPhantomActive = active;
    this.phantomAuraRing.visible = active;
    if (active) {
      (this.phantomAuraRing.material as THREE.MeshBasicMaterial).color.set(colorHex);
    }
  }

  public triggerAttack() {
    this.animState = 'attack';
    this.attackPhase = 0;
  }

  public update(dt: number, speedForward: number, isGrounded: boolean) {
    this.animTimer += dt;

    if (this.hasVanityAura) {
      const auraScale = 0.94 + Math.sin(this.animTimer * 4.5) * 0.08;
      this.vanityAuraRing.scale.setScalar(auraScale);
      this.vanityAuraRing.rotation.z += dt * 1.8;
      this.vanityAuraHalo.rotation.z -= dt * 2.2;
      this.vanityAuraMaterial.opacity = 0.45 + Math.sin(this.animTimer * 5) * 0.2;
    }

    // Hover & animate orbiting Flying Companion Drone
    const droneBob = Math.sin(this.animTimer * 4.2) * 0.16;
    const droneDriftX = Math.cos(this.animTimer * 1.9) * 0.12;
    this.droneGroup.position.set(0.95 + droneDriftX, 2.02 + droneBob, 0.18 + Math.sin(this.animTimer * 2.1) * 0.1);
    this.droneRing.rotation.z += dt * 2.6;
    this.droneDiamond.rotation.y += dt * 2.2;
    this.droneCrown.rotation.z -= dt * 3.0;
    const dFlap = Math.sin(this.animTimer * 11.5) * 0.22;
    this.droneWingLeft.rotation.z = 0.2 + dFlap;
    this.droneWingRight.rotation.z = -0.2 - dFlap;

    // Animate Flying Sky Pet on left shoulder
    if (this.skyPetEquipped) {
      const pBob = Math.sin(this.animTimer * 3.8 + 1.2) * 0.2;
      const pDrift = Math.sin(this.animTimer * 1.7) * 0.14;
      this.skyPetGroup.position.set(
        -1.08 + pDrift,
        2.12 + pBob,
        0.24 + Math.cos(this.animTimer * 2.0) * 0.12
      );
      const wingRate = speedForward > 10 ? 15 : 9;
      const pFlap = Math.sin(this.animTimer * wingRate) * 0.58;
      this.skyPetWingLeft.rotation.z = 0.12 + pFlap;
      this.skyPetWingRight.rotation.z = -0.12 - pFlap;
      this.skyPetTail.rotation.y = Math.sin(this.animTimer * 8) * 0.28;
      this.skyPetHalo.rotation.z += dt * (2.4 + this.skyPetLevel * 0.4);
    }

    if (this.isZipliningVisual) {
      const pulseHook = 0.88 + Math.sin(this.animTimer * 26) * 0.18;
      this.ziplineHookBeam.scale.set(pulseHook, 1, pulseHook);
    }

    if (this.isPhantomActive) {
      this.phantomAuraRing.rotation.z += dt * 7.5;
      const pScale = 0.92 + Math.sin(this.animTimer * 12) * 0.16;
      this.phantomAuraRing.scale.setScalar(pScale);
      this.phantomAuraRing.position.y = 0.8 + Math.sin(this.animTimer * 6) * 0.35;
    }

    // Pulse glowing visor and core
    const pulse = 0.85 + Math.sin(this.animTimer * 5) * 0.15;
    this.swordBladeMaterial.emissiveIntensity = 0.7 * pulse;

    // Animate Cape flutter & archetype dynamic silhouettes (wings, scarves, halo)
    const capePos = this.capeGeometry.attributes.position;
    for (let i = 0; i < capePos.count; i++) {
      const y = capePos.getY(i);
      const wave = Math.sin(this.animTimer * 12 + y * 4) * 0.12 * (speedForward > 1 ? 1.8 : 0.4);
      capePos.setZ(i, (y * 0.4) + wave);
    }
    capePos.needsUpdate = true;

    if (this.currentArchetype === 'assassin') {
      const flutter = Math.sin(this.animTimer * 14) * 0.22;
      this.assassinScarfLeft.rotation.y = 0.2 + flutter;
      this.assassinScarfRight.rotation.y = -0.2 - flutter;
      this.assassinScarfLeft.rotation.x = 0.12 + Math.cos(this.animTimer * 11) * 0.14;
      this.assassinScarfRight.rotation.x = 0.12 - Math.cos(this.animTimer * 11) * 0.14;
    } else if (this.currentArchetype === 'seraph') {
      const flap = Math.sin(this.animTimer * (isGrounded ? 6.5 : 13)) * 0.24;
      this.seraphWingLeft.rotation.z = 0.24 + flap;
      this.seraphWingRight.rotation.z = 0.24 + flap;
      this.seraphHalo.rotation.z += dt * 1.4;
      this.seraphHalo.position.y = 1.94 + Math.sin(this.animTimer * 4) * 0.03;
    }

    // Deploy / retract holographic Hover-Glide Wings cleanly
    const isGlidingNow = this.animState === 'glide';
    this.glideWingExpand = THREE.MathUtils.damp(
      this.glideWingExpand,
      isGlidingNow ? 1 : 0,
      isGlidingNow ? 16 : 12,
      dt
    );
    if (this.glideWingExpand > 0.02) {
      this.glideWingsGroup.visible = true;
      this.glideWingsGroup.scale.set(
        this.glideWingExpand,
        0.5 + 0.5 * this.glideWingExpand,
        this.glideWingExpand
      );
      const bankWobble = Math.sin(this.animTimer * 8) * 0.06;
      this.leftGlideWing.rotation.z = -0.08 + bankWobble;
      this.rightGlideWing.rotation.z = 0.08 - bankWobble;
    } else {
      this.glideWingsGroup.visible = false;
    }

    // Rail Grind energy aura under boots
    const isGrindingNow = this.animState === 'grind';
    this.railSparkAura.visible = isGrindingNow;
    if (isGrindingNow) {
      this.railSparkAura.rotation.y += dt * 16;
      const grindPulse = 0.92 + Math.sin(this.animTimer * 28) * 0.16;
      this.railSparkAura.scale.setScalar(grindPulse);
    }

    // Update animations based on state
    if (this.animState === 'attack') {
      this.attackPhase += dt;
      const progress = this.attackPhase / this.attackDuration;
      if (progress < 1) {
        // Dramatic slash swing: windup then ferocious horizontal arc
        const swing = Math.sin(progress * Math.PI);
        this.rightArm.rotation.x = -Math.PI / 4 + swing * 2.2;
        this.rightArm.rotation.y = -swing * 1.5;
        this.swordGroup.rotation.z = swing * 2.0;

        // Emit sword trail particles
        this.swordBlade.getWorldPosition(_v1);
        const idx = Math.floor(Math.random() * (this.swordTrailLifetimes.length));
        this.swordTrailPositions[idx * 3] = _v1.x + (Math.random() - 0.5) * 0.2;
        this.swordTrailPositions[idx * 3 + 1] = _v1.y + (Math.random() - 0.5) * 0.3;
        this.swordTrailPositions[idx * 3 + 2] = _v1.z + (Math.random() - 0.5) * 0.2;
        (this.swordTrailParticles.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      } else {
        this.animState = isGrounded ? 'run' : 'jump';
        this.rightArm.rotation.set(0, 0, 0);
        this.swordGroup.rotation.set(Math.PI / 3, 0, 0);
      }
    } else if (this.animState === 'grind') {
      // Balanced crouched Sky-Rail Surf pose
      this.group.rotation.x = THREE.MathUtils.damp(this.group.rotation.x, 0.08, 16, dt);
      this.torso.rotation.y = THREE.MathUtils.damp(this.torso.rotation.y, 0.45, 14, dt);
      this.torso.position.y = 0.98 + Math.sin(this.animTimer * 24) * 0.025;
      this.headGroup.position.y = 1.46;
      this.leftLeg.rotation.x = -0.45;
      this.rightLeg.rotation.x = 0.42;
      this.leftShin.rotation.x = 0.5;
      this.rightShin.rotation.x = 0.35;
      this.leftArm.rotation.x = -0.25;
      this.leftArm.rotation.z = -0.65;
      this.rightArm.rotation.x = 0.25;
      this.rightArm.rotation.z = 0.55;
    } else if (this.animState === 'glide') {
      // Streamlined soaring Hover-Glide pose with arms swept back
      this.group.rotation.x = THREE.MathUtils.damp(this.group.rotation.x, 0.32, 12, dt);
      this.torso.rotation.y = THREE.MathUtils.damp(this.torso.rotation.y, 0, 14, dt);
      this.torso.position.y = 1.12;
      this.headGroup.position.y = 1.58;
      this.leftArm.rotation.x = 0.72;
      this.leftArm.rotation.z = -0.28;
      this.rightArm.rotation.x = 0.72;
      this.rightArm.rotation.z = 0.28;
      this.leftLeg.rotation.x = 0.32;
      this.rightLeg.rotation.x = 0.18;
      this.leftShin.rotation.x = 0.22;
      this.rightShin.rotation.x = 0.12;
    } else if (this.animState === 'dash') {
      // Streamlined aerodynamic forward rocket pose
      this.torso.rotation.y = THREE.MathUtils.damp(this.torso.rotation.y, 0, 14, dt);
      this.leftArm.rotation.z = 0;
      this.rightArm.rotation.z = 0;
      this.group.rotation.x = THREE.MathUtils.damp(this.group.rotation.x, 0.4, 15, dt);
      this.leftArm.rotation.x = 0.8;
      this.rightArm.rotation.x = -0.6;
      this.leftLeg.rotation.x = 0.7;
      this.rightLeg.rotation.x = 0.8;
      this.torso.position.y = 0.95;
    } else if (this.animState === 'slide') {
      // Low dodge slide
      this.torso.rotation.y = THREE.MathUtils.damp(this.torso.rotation.y, 0, 14, dt);
      this.leftArm.rotation.z = 0;
      this.rightArm.rotation.z = 0;
      this.group.rotation.x = THREE.MathUtils.damp(this.group.rotation.x, -0.6, 15, dt);
      this.torso.position.y = 0.55;
      this.leftLeg.rotation.x = -1.2;
      this.rightLeg.rotation.x = -1.3;
      this.leftArm.rotation.x = -0.9;
      this.rightArm.rotation.x = -0.9;
    } else if (!isGrounded) {
      // In-air jump or double-jump
      this.torso.rotation.y = THREE.MathUtils.damp(this.torso.rotation.y, 0, 14, dt);
      this.leftArm.rotation.z = 0;
      this.rightArm.rotation.z = 0;
      if (this.animState === 'double_jump') {
        // High acrobatic flip
        this.group.rotation.x += dt * 14;
      } else {
        this.group.rotation.x = THREE.MathUtils.damp(this.group.rotation.x, -0.15, 8, dt);
        this.torso.position.y = 1.15;
        this.headGroup.position.y = 1.62;
      }
      this.leftLeg.rotation.x = 0.45;
      this.rightLeg.rotation.x = -0.45;
      this.leftArm.rotation.x = -0.7;
      this.rightArm.rotation.x = 0.5;
    } else if (speedForward > 0.5) {
      // Ground Running / Sprinting (normalize rotation after flip)
      this.torso.rotation.y = THREE.MathUtils.damp(this.torso.rotation.y, 0, 14, dt);
      this.leftArm.rotation.z = 0;
      this.rightArm.rotation.z = 0;
      this.group.rotation.x = this.group.rotation.x % (Math.PI * 2);
      if (this.group.rotation.x > Math.PI) this.group.rotation.x -= Math.PI * 2;
      this.group.rotation.x = THREE.MathUtils.damp(this.group.rotation.x, 0.12, 10, dt);
      this.runCycle += dt * (speedForward * 1.15);
      const legAngle = Math.sin(this.runCycle) * 0.75;
      const armAngle = -legAngle * 0.65;

      this.leftLeg.rotation.x = legAngle;
      this.rightLeg.rotation.x = -legAngle;
      this.leftShin.rotation.x = legAngle > 0 ? legAngle * 0.6 : 0;
      this.rightShin.rotation.x = -legAngle > 0 ? -legAngle * 0.6 : 0;

      this.leftArm.rotation.x = armAngle;
      this.rightArm.rotation.x = -armAngle;

      // Slight vertical bounce
      this.torso.position.y = 1.15 + Math.abs(Math.sin(this.runCycle * 2)) * 0.08;
      this.headGroup.position.y = 1.62 + Math.abs(Math.sin(this.runCycle * 2)) * 0.04;
    } else {
      // Idle breathing
      this.torso.rotation.y = THREE.MathUtils.damp(this.torso.rotation.y, 0, 14, dt);
      this.leftArm.rotation.z = 0;
      this.rightArm.rotation.z = 0;
      this.group.rotation.x = THREE.MathUtils.damp(this.group.rotation.x, 0, 10, dt);
      this.torso.position.y = 1.15 + Math.sin(this.animTimer * 2.5) * 0.03;
      this.headGroup.position.y = 1.62 + Math.sin(this.animTimer * 2.5) * 0.02;
      this.leftArm.rotation.x = Math.sin(this.animTimer * 2.5) * 0.05;
      this.rightArm.rotation.x = -Math.sin(this.animTimer * 2.5) * 0.05;
      this.leftLeg.rotation.x = 0;
      this.rightLeg.rotation.x = 0;
    }
  }
}
