/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RotateCw, RotateCcw, Swords, Pause } from 'lucide-react';
import { HeroCharacter } from '../game/hero';
import { isSoftwareGl } from '../game/world';
import {
  ArmorCosmetic,
  HeroCharacterConfig,
  SwordCosmetic,
  TrailCosmetic,
} from '../types/game';
import { CompanionDroneConfig } from '../game/drones';
import { CustomNeonColors, applyNeonOverrideToTrail } from '../game/neonStudio';

interface HeroShop3DPreviewProps {
  hero: HeroCharacterConfig;
  armor: ArmorCosmetic;
  sword: SwordCosmetic;
  trail: TrailCosmetic;
  vanityAuraColor?: string;
  drone?: CompanionDroneConfig;
  customNeonColors?: CustomNeonColors;
  previewLabel: string;
  isPreviewLocked?: boolean;
  onResetToEquipped?: () => void;
}

const TRAIL_ORB_COUNT = 22;
const _tmpColor = new THREE.Color();
const _tmpMatrix = new THREE.Matrix4();
const _tmpPos = new THREE.Vector3();
const _tmpQuat = new THREE.Quaternion();
const _tmpScale = new THREE.Vector3();

export const HeroShop3DPreview: React.FC<HeroShop3DPreviewProps> = ({
  hero,
  armor,
  sword,
  trail,
  vanityAuraColor,
  drone,
  customNeonColors,
  previewLabel,
  isPreviewLocked = false,
  onResetToEquipped,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const heroInstanceRef = useRef<HeroCharacter | null>(null);
  const trailOrbMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const primaryRingMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const secondaryRingMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const pedestalRingMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const auraOuterMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const auraOuterMeshRef = useRef<THREE.Mesh | null>(null);

  const [autoRotate, setAutoRotate] = useState(true);
  const [contextLost, setContextLost] = useState(false);

  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;

  const yawRef = useRef(0.35);
  const pitchRef = useRef(0.24);
  const targetYawRef = useRef(0.35);
  const targetPitchRef = useRef(0.24);
  const zoomRef = useRef(3.85);
  const targetZoomRef = useRef(3.85);
  const draggingRef = useRef(false);
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const effectiveTrail = customNeonColors
    ? applyNeonOverrideToTrail(trail, customNeonColors)
    : trail;
  const trailRef = useRef(effectiveTrail);
  trailRef.current = effectiveTrail;
  const auraColorRef = useRef(vanityAuraColor);
  auraColorRef.current = vanityAuraColor;

  // Apply live cosmetic changes cleanly without rebuilding WebGL context
  useEffect(() => {
    const heroObj = heroInstanceRef.current;
    if (heroObj) {
      heroObj.applyHeroCharacter(hero);
      if (armor.id !== 'armor_azure') {
        heroObj.applyArmorCosmetic(armor);
      }
      heroObj.applySwordCosmetic(sword);
      heroObj.applyVanityAura(vanityAuraColor);
      if (drone) {
        heroObj.applyDroneCosmetic(drone);
      }
      if (customNeonColors?.enabled) {
        heroObj.applyCustomNeonColors(customNeonColors.heroAccentHex, customNeonColors.heroGlowHex);
      }
    }

    if (primaryRingMatRef.current) {
      primaryRingMatRef.current.color.setHex(effectiveTrail.ringColor || 0x38bdf8);
    }
    if (secondaryRingMatRef.current) {
      secondaryRingMatRef.current.color.setHex(
        effectiveTrail.colors[1] ?? effectiveTrail.colors[0] ?? effectiveTrail.ringColor ?? 0x22d3ee
      );
    }
    if (pedestalRingMatRef.current) {
      if (customNeonColors?.enabled) {
        pedestalRingMatRef.current.color.set(customNeonColors.trailColorHex);
      } else if (vanityAuraColor) {
        pedestalRingMatRef.current.color.set(vanityAuraColor);
      } else {
        pedestalRingMatRef.current.color.setHex(effectiveTrail.ringColor || 0x38bdf8);
      }
    }
    if (auraOuterMeshRef.current && auraOuterMatRef.current) {
      if (vanityAuraColor) {
        auraOuterMeshRef.current.visible = true;
        auraOuterMatRef.current.color.set(vanityAuraColor);
      } else {
        auraOuterMeshRef.current.visible = false;
      }
    }
    if (trailOrbMeshRef.current) {
      const palette = effectiveTrail.colors.length > 0 ? effectiveTrail.colors : [0x38bdf8, 0x22d3ee];
      for (let i = 0; i < TRAIL_ORB_COUNT; i++) {
        _tmpColor.setHex(palette[i % palette.length]);
        trailOrbMeshRef.current.setColorAt(i, _tmpColor);
      }
      if (trailOrbMeshRef.current.instanceColor) {
        trailOrbMeshRef.current.instanceColor.needsUpdate = true;
      }
    }
  }, [hero, armor, sword, effectiveTrail, vanityAuraColor, drone, customNeonColors]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const canvas = document.createElement('canvas');
    canvas.className = 'w-full h-full block touch-none';
    container.appendChild(canvas);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060b18);
    scene.fog = new THREE.FogExp2(0x060b18, 0.048);

    // Studio Reflection Map (PMREM + RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      42,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      50
    );

    // Lighting Setup (Key + Fill + Rim + Shadow Map)
    const hemiLight = new THREE.HemisphereLight(0x7dd3fc, 0x0f172a, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e4, 2.35);
    keyLight.position.set(3.2, 5.4, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    if (keyLight.castShadow) {
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 16;
      keyLight.shadow.camera.left = -3.2;
      keyLight.shadow.camera.right = 3.2;
      keyLight.shadow.camera.top = 3.2;
      keyLight.shadow.camera.bottom = -3.2;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.45);
    rimLight.position.set(-3.6, 3.0, -3.5);
    scene.add(rimLight);

    // Turntable Showcase Root
    const turntableGroup = new THREE.Group();
    scene.add(turntableGroup);

    // Grounded Multi-Ring Tech Pedestal (top plane sits strictly at y = 0)
    const pedestalGeo = new THREE.CylinderGeometry(1.48, 1.68, 0.24, 40);
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.72,
      roughness: 0.34,
    });
    const pedestalMesh = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestalMesh.position.y = -0.12;
    pedestalMesh.receiveShadow = !isSoftwareGl;
    turntableGroup.add(pedestalMesh);

    const deckPlateGeo = new THREE.CylinderGeometry(1.22, 1.24, 0.02, 40);
    const deckPlateMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.85,
      roughness: 0.25,
    });
    const deckPlate = new THREE.Mesh(deckPlateGeo, deckPlateMat);
    deckPlate.position.y = -0.01;
    deckPlate.receiveShadow = !isSoftwareGl;
    turntableGroup.add(deckPlate);

    const pedestalRingGeo = new THREE.TorusGeometry(1.46, 0.032, 12, 56);
    const pedestalRingMat = new THREE.MeshBasicMaterial({
      color: trailRef.current.ringColor || 0x38bdf8,
      transparent: true,
      opacity: 0.9,
    });
    pedestalRingMatRef.current = pedestalRingMat;
    const pedestalRing = new THREE.Mesh(pedestalRingGeo, pedestalRingMat);
    pedestalRing.rotation.x = Math.PI / 2;
    pedestalRing.position.y = 0.005;
    turntableGroup.add(pedestalRing);

    // Hero Character
    const heroObj = new HeroCharacter();
    heroObj.applyTextureSharpness(Math.min(8, renderer.capabilities.getMaxAnisotropy()));
    heroObj.applyHeroCharacter(hero);
    if (armor.id !== 'armor_azure') {
      heroObj.applyArmorCosmetic(armor);
    }
    heroObj.applySwordCosmetic(sword);
    heroObj.applyVanityAura(auraColorRef.current);
    heroObj.group.position.set(0, 0, 0);
    turntableGroup.add(heroObj.group);
    heroInstanceRef.current = heroObj;

    // Rotating 3D Trail Orbit FX (Orbs + Dual Ribbon Rings around the character)
    const orbitRoot = new THREE.Group();
    turntableGroup.add(orbitRoot);

    const orbGeo = new THREE.OctahedronGeometry(0.085, 1);
    const orbMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const trailOrbs = new THREE.InstancedMesh(orbGeo, orbMat, TRAIL_ORB_COUNT);
    const initPalette = trailRef.current.colors.length > 0 ? trailRef.current.colors : [0x38bdf8, 0x22d3ee];
    for (let i = 0; i < TRAIL_ORB_COUNT; i++) {
      _tmpColor.setHex(initPalette[i % initPalette.length]);
      trailOrbs.setColorAt(i, _tmpColor);
    }
    if (trailOrbs.instanceColor) trailOrbs.instanceColor.needsUpdate = true;
    orbitRoot.add(trailOrbs);
    trailOrbMeshRef.current = trailOrbs;

    const ringGeoA = new THREE.TorusGeometry(1.18, 0.022, 10, 64);
    const ringMatA = new THREE.MeshBasicMaterial({
      color: trailRef.current.ringColor || 0x38bdf8,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    primaryRingMatRef.current = ringMatA;
    const ribbonRingA = new THREE.Mesh(ringGeoA, ringMatA);
    ribbonRingA.position.y = 1.05;
    ribbonRingA.rotation.set(Math.PI * 0.42, 0.25, 0);
    orbitRoot.add(ribbonRingA);

    const ringGeoB = new THREE.TorusGeometry(0.95, 0.018, 10, 56);
    const ringMatB = new THREE.MeshBasicMaterial({
      color: trailRef.current.colors[1] ?? trailRef.current.colors[0] ?? 0x22d3ee,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    secondaryRingMatRef.current = ringMatB;
    const ribbonRingB = new THREE.Mesh(ringGeoB, ringMatB);
    ribbonRingB.position.y = 1.05;
    ribbonRingB.rotation.set(-Math.PI * 0.36, -0.3, 0);
    orbitRoot.add(ribbonRingB);

    // Dedicated Outer Rotating Vanity Aura Halo Ring
    const auraOuterGeo = new THREE.TorusGeometry(1.36, 0.028, 12, 64);
    const auraOuterMat = new THREE.MeshBasicMaterial({
      color: auraColorRef.current || 0x38bdf8,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    auraOuterMatRef.current = auraOuterMat;
    const auraOuterMesh = new THREE.Mesh(auraOuterGeo, auraOuterMat);
    auraOuterMesh.position.y = 1.02;
    auraOuterMesh.rotation.set(Math.PI * 0.5, 0.18, 0);
    auraOuterMesh.visible = Boolean(auraColorRef.current);
    orbitRoot.add(auraOuterMesh);
    auraOuterMeshRef.current = auraOuterMesh;

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    resizeObserver?.observe(container);
    handleResize();

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
      handleResize();
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    let rafId = 0;
    let timeoutId = 0;
    let disposed = false;
    let elapsed = 0;
    const clock = new THREE.Clock();

    const renderTick = () => {
      if (disposed) return;

      const rawDt = clock.getDelta();
      const dt = Math.max(0.004, Math.min(Number.isFinite(rawDt) ? rawDt : 0.016, 0.05));
      elapsed += dt;

      if (autoRotateRef.current && !draggingRef.current) {
        targetYawRef.current += dt * 0.65;
      }

      yawRef.current = THREE.MathUtils.damp(yawRef.current, targetYawRef.current, 10, dt);
      pitchRef.current = THREE.MathUtils.damp(pitchRef.current, targetPitchRef.current, 10, dt);
      zoomRef.current = THREE.MathUtils.damp(zoomRef.current, targetZoomRef.current, 10, dt);
      turntableGroup.rotation.y = yawRef.current;

      const camDist = zoomRef.current;
      const cosP = Math.cos(pitchRef.current);
      camera.position.set(
        0,
        1.08 + Math.sin(pitchRef.current) * camDist,
        cosP * camDist
      );
      camera.lookAt(0, 1.0, 0);

      // Update Hero character running/idle pose & subtle cape motion
      heroObj.update(dt, 4.2, true);

      // Animate rotating 3D trail orbs & rings around hero
      const orbMesh = trailOrbMeshRef.current;
      if (orbMesh) {
        for (let i = 0; i < TRAIL_ORB_COUNT; i++) {
          const frac = i / TRAIL_ORB_COUNT;
          const angle = frac * Math.PI * 2 + elapsed * 2.15;
          const radius = 0.92 + Math.sin(elapsed * 2.5 + frac * Math.PI * 4) * 0.22;
          const yPos = 0.28 + ((frac + elapsed * 0.28) % 1) * 1.55;
          const s = 0.65 + Math.sin(elapsed * 6 + i) * 0.35;
          _tmpPos.set(Math.cos(angle) * radius, yPos, Math.sin(angle) * radius);
          _tmpScale.setScalar(s);
          _tmpMatrix.compose(_tmpPos, _tmpQuat, _tmpScale);
          orbMesh.setMatrixAt(i, _tmpMatrix);
        }
        orbMesh.instanceMatrix.needsUpdate = true;
      }

      ribbonRingA.rotation.z += dt * 1.3;
      ribbonRingA.rotation.y += dt * 0.6;
      ribbonRingB.rotation.z -= dt * 1.6;
      ribbonRingB.rotation.x = -Math.PI * 0.36 + Math.sin(elapsed * 1.8) * 0.14;

      if (auraOuterMesh.visible) {
        const pulse = 0.96 + Math.sin(elapsed * 4.2) * 0.06;
        auraOuterMesh.scale.setScalar(pulse);
        auraOuterMesh.rotation.z += dt * 1.9;
        auraOuterMesh.rotation.y = Math.sin(elapsed * 1.4) * 0.22;
      }

      renderer.render(scene, camera);

      const scheduleNext = () => {
        if (!disposed) {
          rafId = requestAnimationFrame(renderTick);
        }
      };

      if (isSoftwareGl) {
        timeoutId = window.setTimeout(scheduleNext, 60);
      } else {
        scheduleNext();
      }
    };

    renderTick();

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (timeoutId) window.clearTimeout(timeoutId);
      resizeObserver?.disconnect();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);

      heroObj.dispose();
      pedestalGeo.dispose();
      pedestalMat.dispose();
      deckPlateGeo.dispose();
      deckPlateMat.dispose();
      pedestalRingGeo.dispose();
      pedestalRingMat.dispose();
      orbGeo.dispose();
      orbMat.dispose();
      ringGeoA.dispose();
      ringMatA.dispose();
      ringGeoB.dispose();
      ringMatB.dispose();
      auraOuterGeo.dispose();
      auraOuterMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
      heroInstanceRef.current = null;
      trailOrbMeshRef.current = null;
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastPointerRef.current.x;
    const dy = e.clientY - lastPointerRef.current.y;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    targetYawRef.current += dx * 0.014;
    targetPitchRef.current = THREE.MathUtils.clamp(targetPitchRef.current + dy * 0.008, -0.05, 0.65);
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  return (
    <div className="relative rounded-2xl border border-cyan-500/45 bg-slate-950 overflow-hidden shadow-[0_0_28px_rgba(34,211,238,0.16)]">
      {/* Isolated WebGL Viewport Container */}
      <div
        ref={mountRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="w-full h-56 sm:h-64 cursor-grab active:cursor-grabbing relative"
        aria-label="Interactive 3D hero and cosmetic turntable preview"
      >
        {contextLost && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950 text-center p-4">
            <span className="font-game font-bold text-sm text-cyan-300">
              3D Preview Standby
            </span>
            <span className="text-[11px] font-cyber text-slate-400 mt-1">
              WebGL preview paused to preserve device memory.
            </span>
          </div>
        )}
      </div>

      {/* Top Overlay Label & Status (No backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute top-2.5 left-3 right-3 flex items-center justify-between gap-2">
        <div className="bg-slate-950/90 border border-slate-700/90 rounded-xl px-2.5 py-1 flex items-center gap-2 max-w-[75%]">
          <span className="text-[10px] font-cyber font-bold uppercase tracking-wider text-cyan-300 truncate">
            {previewLabel}
          </span>
          {isPreviewLocked && (
            <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-game font-black text-[9px] uppercase whitespace-nowrap shrink-0">
              Preview
            </span>
          )}
        </div>

        {onResetToEquipped && isPreviewLocked && (
          <button
            type="button"
            onClick={onResetToEquipped}
            className="pointer-events-auto px-2 py-1 rounded-xl bg-slate-950/90 border border-slate-700 hover:border-cyan-400 text-[10px] font-cyber font-bold text-slate-200 hover:text-white transition whitespace-nowrap shrink-0"
          >
            Equipped
          </button>
        )}
      </div>

      {/* Bottom Interactive Turntable Controls (No backdrop-blur) */}
      <div className="absolute bottom-2.5 left-3 right-3 flex flex-wrap items-center justify-between gap-1.5 pointer-events-none">
        <div className="hidden sm:flex items-center gap-1 pointer-events-auto">
          {[
            { label: 'Front', yaw: 0, pitch: 0.14 },
            { label: '3/4', yaw: 0.55, pitch: 0.24 },
            { label: 'Back', yaw: Math.PI, pitch: 0.22 },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setAutoRotate(false);
                targetYawRef.current = preset.yaw;
                targetPitchRef.current = preset.pitch;
              }}
              className="px-2 py-1 rounded-lg bg-slate-950/90 border border-slate-700/90 hover:border-cyan-400 text-[9px] font-cyber font-bold uppercase text-slate-200 hover:text-white transition"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 ml-auto pointer-events-auto">
          <button
            type="button"
            onClick={() => {
              targetZoomRef.current = THREE.MathUtils.clamp(targetZoomRef.current - 0.55, 2.35, 5.2);
            }}
            className="w-7 h-7 rounded-xl bg-slate-950/92 border border-slate-700 hover:border-cyan-400 text-slate-200 font-game font-black text-xs transition shrink-0"
            title="Zoom In"
            aria-label="Zoom In"
          >
            +
          </button>
          <button
            type="button"
            onClick={() => {
              targetZoomRef.current = THREE.MathUtils.clamp(targetZoomRef.current + 0.55, 2.35, 5.2);
            }}
            className="w-7 h-7 rounded-xl bg-slate-950/92 border border-slate-700 hover:border-cyan-400 text-slate-200 font-game font-black text-xs transition shrink-0"
            title="Zoom Out"
            aria-label="Zoom Out"
          >
            −
          </button>

          <button
            type="button"
            onClick={() => heroInstanceRef.current?.triggerAttack()}
            className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-950/92 border border-amber-500/60 hover:border-amber-300 text-amber-200 text-[10px] font-game font-bold uppercase tracking-wider transition whitespace-nowrap shrink-0"
            title="Test Sword Slash Animation"
          >
            <Swords className="w-3 h-3 shrink-0" />
            <span>Slash</span>
          </button>

          <button
            type="button"
            onClick={() => setAutoRotate((prev) => !prev)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-xl border text-[10px] font-game font-bold uppercase tracking-wider transition whitespace-nowrap shrink-0 ${
              autoRotate
                ? 'bg-cyan-500/20 border-cyan-400/75 text-cyan-200'
                : 'bg-slate-950/92 border-slate-700 text-slate-300'
            }`}
            title={autoRotate ? 'Pause Turntable Rotation' : 'Resume Turntable Rotation'}
          >
            {autoRotate ? (
              <Pause className="w-3 h-3 shrink-0" />
            ) : (
              <RotateCw className="w-3 h-3 shrink-0" />
            )}
            <span>Spin</span>
          </button>

          <button
            type="button"
            onClick={() => {
              targetYawRef.current = 0.35;
              targetPitchRef.current = 0.24;
              targetZoomRef.current = 3.85;
            }}
            className="p-1.5 rounded-xl bg-slate-950/92 border border-slate-700 hover:border-cyan-400 text-slate-300 hover:text-white transition shrink-0"
            title="Reset Camera Angle"
            aria-label="Reset camera angle"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
