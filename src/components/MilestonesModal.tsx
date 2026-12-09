/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Circle, Clock, Layers, Sparkles, Cpu, Target, Flag } from 'lucide-react';

interface MilestonesModalProps {
  onBack: () => void;
}

export const MilestonesModal: React.FC<MilestonesModalProps> = ({ onBack }) => {
  const [activeStage, setActiveStage] = useState(1);

  const stages = [
    {
      id: 1,
      title: "Phase 1: Movement & Physics",
      status: "COMPLETED (Verified in Build)",
      badgeColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/40",
      description: "Priority MVP foundation focusing on responsive 3-lane character movement physics, forgiving jumping mechanics (150ms coyote time, 120ms jump buffer), and fluid animation blending.",
      deliverables: [
        {
          name: "3-Lane Character Kinematics & Swipe Controls",
          desc: "Discrete 3-lane lateral positioning (-2.6m, 0m, +2.6m) with swipe left/right, keyboard A/D, and virtual analog joystick with deadzone filtering."
        },
        {
          name: "Forgiving Platformer Jump Physics",
          desc: "150ms coyote time window, 120ms jump input buffering, acrobatic double jump flip, and responsive gravitational fall curve."
        },
        {
          name: "Rift Dash Ability (Invulnerability)",
          desc: "High-speed 32m/s forward warp burst consuming 30 Energy, granting invulnerability frames and passing safely through rift forcefield gates."
        },
        {
          name: "Low Dodge Slide & Hitbox Shrink",
          desc: "Crouching roll that shrinks vertical collision bounding box from 1.8m to 0.7m to weave under spiked rollers and laser barriers."
        },
        {
          name: "Guaranteed Floor Snapping & Safe Spawn",
          desc: "Continuous floor height clamping ensuring the player starts flush at Y = 0.2m with zero false startup deaths."
        }
      ]
    },
    {
      id: 2,
      title: "Phase 2: Level Geometry & Obstacle Prefabs",
      status: "COMPLETED (Verified in Build)",
      badgeColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/40",
      description: "Modular level architecture with a guaranteed 75m safe starting runway, floating sky archipelagos, interactive hazard mechanics, and collectibles.",
      deliverables: [
        {
          name: "75-Meter Safe Starting Runway",
          desc: "Every run begins with an unobstructed 75-meter 3-lane sky bridge with coin arcs, giving players ample reaction time before hazards."
        },
        {
          name: "Modular Platform Generator",
          desc: "Reusable stone sky platforms with glowing curbs and lane lines, oscillating lateral moving islands, and timed crumbling bridge tiles."
        },
        {
          name: "Fair-Play Obstacle Hazard Prefabs",
          desc: "Spinning razor blades, rolling spiked cylinders, and laser barriers placed strictly in 1-2 lanes, ensuring at least one lane is always open."
        },
        {
          name: "Monumental Rift Finish Portal",
          desc: "Dual concentric rotating runic rings with swirling inner vortex and level-completion collision trigger."
        }
      ]
    },
    {
      id: 3,
      title: "Phase 3: Interaction & Feedback Systems",
      status: "COMPLETED (Verified in Build)",
      badgeColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/40",
      description: "Fast-paced sword combat combo system, sensory camera feedback, multi-level campaign gauntlet, and epic Level 5 Colossus Boss fight.",
      deliverables: [
        {
          name: "Energy Sword Slash Combo",
          desc: "Dynamic arm swing with additive blade particles that destroys nearby hazards and deals direct combat damage to bosses."
        },
        {
          name: "Ancient Sky Colossus Boss AI",
          desc: "Floating stone and crystal titan that telegraphs fist-slam shockwave rings requiring timed aerial jumps, and exposes core on stun."
        },
        {
          name: "Camera Kinematics & Dynamic FOV",
          desc: "Third-person chase camera with spring damping, screen shake on heavy impacts, and FOV expansion from 65° to 82° during Rift Dash."
        },
        {
          name: "Procedural Web Audio Synthesizer",
          desc: "Footstep thuds, ascending jump sweeps, double jump crystalline chimes, sonic boom dash bursts, metallic slash swooshes, coin pickups, and 126 BPM synth BGM."
        }
      ]
    },
    {
      id: 4,
      title: "Phase 4: UI/UX & Progression Implementation",
      status: "COMPLETED (Verified in Build)",
      badgeColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/40",
      description: "Responsive safe-area aware GameHUD, reliable finite state machine (Ready -> Countdown 3..2..1..GO! -> Running), and persistent save progression.",
      deliverables: [
        {
          name: "Adaptive Safe-Area Aware GameHUD",
          desc: "Fixed positioning with env(safe-area-inset-top/bottom) support, glowing gradient health bar, dash energy capacitor, and level progress bar."
        },
        {
          name: "Finite State Machine with 3..2..1..GO! Countdown",
          desc: "Authoritative state flow preventing startup collisions and guaranteeing 100% reliable Retry, Restart, and Run Again button execution."
        },
        {
          name: "Warrior Armory & Progression Trees",
          desc: "4 unlockable armor suits, 3 plasma swords, and upgradeable Max Health, Energy Recharge, and Magnet Radius."
        },
        {
          name: "Retention Telemetry & In-Game Feedback",
          desc: "Real-time performance FPS monitor, retention cohorts dashboard, and in-game feedback reporting system."
        }
      ]
    },
    {
      id: 5,
      title: "Phase 5: Android Build & Performance Optimization",
      status: "COMPLETED (Verified in Build)",
      badgeColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/40",
      description: "Complete Android Studio build configuration, Gradle configs, Capacitor/Unity bridge specs, and Google Play Store ASO package.",
      deliverables: [
        {
          name: "Google Play Store ASO Package",
          desc: "Keyword-optimized title, 80-char short description, rich long description with feature bullets, and content rating declarations."
        },
        {
          name: "Android Studio Gradle & Manifest Blueprint",
          desc: "Copy-pasteable build.gradle, AndroidManifest.xml landscape lock, Proguard obfuscation rules, and hardware-accelerated WebGL flags."
        },
        {
          name: "Store Asset Generators",
          desc: "High-resolution 512x512 App Icon and 1024x500 Feature Graphic SVG generators with live export."
        },
        {
          name: "60 FPS WebGL Engine & Low Memory Footprint",
          desc: "Software WebGL detection, instanced geometry batching, zero-GC per-frame loops, and full offline PWA execution."
        }
      ]
    }
  ];

  return (
    <div className="absolute inset-0 z-40 bg-slate-950/90 backdrop-blur-none flex flex-col p-4 sm:p-8 overflow-y-auto select-none pointer-events-auto">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-800 max-w-5xl mx-auto w-full">
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 hover:text-white hover:border-cyan-400 text-sm font-cyber transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Menu
        </button>

        <h2 className="font-game font-extrabold text-2xl sm:text-3xl tracking-wider uppercase text-cyan-300">
          5-Stage Project Milestone Plan
        </h2>

        <div className="w-20" />
      </div>

      <div className="max-w-5xl mx-auto w-full py-6">
        <p className="text-sm text-slate-400 mb-6 leading-relaxed">
          The engineering roadmap below outlines the 5 development milestones for <strong className="text-white">Rift Runner 3D: Sky Adventure</strong>, prioritizing the core character movement physics loop, level design metrics, and mobile production readiness.
        </p>

        {/* Stage Selector Pills */}
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 mb-8">
          {stages.map((stage) => (
            <button
              key={stage.id}
              onClick={() => setActiveStage(stage.id)}
              className={`p-3 rounded-xl border text-left transition ${
                activeStage === stage.id
                  ? 'border-cyan-400 bg-cyan-950/40 shadow-md shadow-cyan-950'
                  : 'border-slate-800 bg-slate-900/60 hover:border-slate-700 text-slate-400'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-cyber font-bold text-cyan-400">STAGE {stage.id}</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <div className="text-xs font-bold text-white truncate">
                {stage.title.split(':')[1]}
              </div>
            </button>
          ))}
        </div>

        {/* Active Stage Details */}
        {(() => {
          const current = stages.find((s) => s.id === activeStage)!;
          return (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 sm:p-8 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h3 className="font-game font-extrabold text-2xl sm:text-3xl text-white">
                  {current.title}
                </h3>
                <span className={`text-xs font-cyber font-bold px-3 py-1 rounded-full border ${current.badgeColor}`}>
                  {current.status}
                </span>
              </div>

              <p className="text-slate-300 text-sm leading-relaxed mb-6">
                {current.description}
              </p>

              <h4 className="font-cyber font-bold text-xs uppercase tracking-widest text-cyan-400 mb-4 flex items-center gap-2">
                <Flag className="w-4 h-4" />
                Key Deliverables & Acceptance Criteria
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {current.deliverables.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-slate-800 bg-slate-950/60 flex items-start gap-3"
                  >
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <h5 className="font-game font-bold text-base text-white mb-1">
                        {item.name}
                      </h5>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
};
