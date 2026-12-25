/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  Pause,
  Zap,
  Heart,
  Sparkles,
  Gem,
  Shield,
  ShieldCheck,
  Magnet,
  Compass,
  Swords,
  Flame,
  Infinity as InfinityIcon,
  Sun,
  CloudRain,
  Moon,
  Snowflake,
  GraduationCap,
  Volume2,
  VolumeX,
  Timer,
  Orbit,
  Wind,
  Anchor,
  Gift,
  ArrowUpDown,
} from 'lucide-react';
import { PlayerStats, LevelConfig, BossState, GameState, SplitTimeSnapshot } from '../types/game';
import { BOSS_RUSH_LEVEL_ID, ENDLESS_LEVEL_ID } from '../game/levels';
import { soundManager } from '../game/audio';
import { vibrationManager } from '../game/vibration';
import { ComboMeter } from './ComboMeter';
import { AnimeSpeedOverlay } from './AnimeSpeedOverlay';
import { NeonAuraOverlay } from './NeonAuraOverlay';

interface GameHUDProps {
  gameState: GameState;
  countdownValue: number; // 3, 2, 1, 0 (0 = GO!)
  playerStats: PlayerStats;
  levelConfig: LevelConfig;
  bossState?: BossState | null;
  fps: number;
  showFPS: boolean;
  spatial8dAudio?: boolean;
  selectedHeroName?: string;
  isMuted?: boolean;
  onToggleMute?: () => void;
  onPause: () => void;
  onCycleAtmosphere?: () => void;
  onSkipTutorial?: () => void;
  onTriggerUltimate?: () => void;
}

const RING_RADIUS = 14;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const PowerUpRingBadge: React.FC<{
  label: string;
  timerText: string;
  fraction: number;
  strokeColorClass: string;
  trackColorClass: string;
  cardBorderClass: string;
  icon: React.ReactNode;
  pulseRing?: boolean;
}> = ({
  label,
  timerText,
  fraction,
  strokeColorClass,
  trackColorClass,
  cardBorderClass,
  icon,
  pulseRing = false,
}) => {
  const clamped = Math.max(0, Math.min(1, fraction));
  const dashOffset = RING_CIRCUMFERENCE * (1 - clamped);

  return (
    <div
      className={`flex items-center gap-1.5 pl-1 pr-2 py-0.5 sm:gap-2 sm:pl-1.5 sm:pr-2.5 sm:py-1 rounded-xl border ${cardBorderClass} shadow-md`}
    >
      <div className="relative w-6 h-6 sm:w-8 sm:h-8 flex items-center justify-center shrink-0">
        <svg className="w-6 h-6 sm:w-8 sm:h-8 -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
          <circle
            cx="18"
            cy="18"
            r={RING_RADIUS}
            fill="none"
            strokeWidth="3"
            className={trackColorClass}
          />
          <circle
            cx="18"
            cy="18"
            r={RING_RADIUS}
            fill="none"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={RING_CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            className={`${strokeColorClass} transition-[stroke-dashoffset] duration-100 ${
              pulseRing ? 'animate-pulse' : ''
            }`}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">{icon}</div>
      </div>

      <div className="flex flex-col leading-tight">
        <span className="text-[9px] sm:text-[10px] font-cyber font-bold uppercase tracking-wider text-white whitespace-nowrap">
          {label}
        </span>
        <span className="text-[9px] sm:text-[10px] font-cyber font-bold tabular-nums text-slate-200 whitespace-nowrap">
          {timerText}
        </span>
      </div>
    </div>
  );
};

export const GameHUD: React.FC<GameHUDProps> = React.memo(({
  gameState,
  countdownValue,
  playerStats,
  levelConfig,
  bossState,
  fps,
  showFPS,
  spatial8dAudio = true,
  isMuted = false,
  onToggleMute,
  onPause,
  onCycleAtmosphere,
  onSkipTutorial,
  onTriggerUltimate,
}) => {
  const hpPercent = Math.max(0, Math.min(100, (playerStats.currentHealth / playerStats.maxHealth) * 100));
  const energyPercent = Math.max(0, Math.min(100, (playerStats.currentEnergy / playerStats.maxEnergy) * 100));
  const glideFuelPercent = Math.max(0, Math.min(100, playerStats.glideFuel ?? 100));
  const showGlideMeter =
    gameState === 'running' &&
    (Boolean(playerStats.isGliding) || !playerStats.grounded || glideFuelPercent < 99.5);
  const isLowGlideFuel = glideFuelPercent < 30;
  const isLowHp = hpPercent < 25;
  const isLowEnergy = energyPercent < 25;
  const isEndless = levelConfig.id === ENDLESS_LEVEL_ID;
  const isBossRush = levelConfig.id === BOSS_RUSH_LEVEL_ID;
  const isTutorial = levelConfig.id === 0;
  const progressPercent =
    isEndless || isBossRush
      ? Math.floor(((playerStats.distance % 500) / 500) * 100)
      : Math.min(100, Math.floor((playerStats.distance / levelConfig.trackLength) * 100));

  const [activeMilestone, setActiveMilestone] = useState<{
    count: 10 | 15 | 25 | 50;
    id: number;
  } | null>(null);

  const milestoneId = playerStats.lastComboMilestone?.id;
  const milestoneCount = playerStats.lastComboMilestone?.count;

  const [activeSupplyDrop, setActiveSupplyDrop] = useState<{
    label: string;
    tone: 'amber' | 'cyan' | 'emerald' | 'fuchsia';
    id: number;
  } | null>(null);
  const supplyDropId = playerStats.lastSupplyDropReward?.id;
  const supplyDropLabel = playerStats.lastSupplyDropReward?.label;
  const supplyDropTone = playerStats.lastSupplyDropReward?.tone;
  useEffect(() => {
    if (!supplyDropId || !supplyDropLabel || !supplyDropTone) return;
    setActiveSupplyDrop({ id: supplyDropId, label: supplyDropLabel, tone: supplyDropTone });
    const t = window.setTimeout(() => {
      setActiveSupplyDrop((prev) => (prev && prev.id === supplyDropId ? null : prev));
    }, 2600);
    return () => window.clearTimeout(t);
  }, [supplyDropId, supplyDropLabel, supplyDropTone]);

  useEffect(() => {
    if (!milestoneId || !milestoneCount || gameState !== 'running') return;
    setActiveMilestone({ count: milestoneCount, id: milestoneId });
    const timer = window.setTimeout(() => {
      setActiveMilestone((prev) => (prev?.id === milestoneId ? null : prev));
    }, 1450);
    return () => window.clearTimeout(timer);
  }, [milestoneId, milestoneCount, gameState]);

  const [activeNearMiss, setActiveNearMiss] = useState<{
    bonus: number;
    id: number;
  } | null>(null);

  const nearMissId = playerStats.lastNearMiss?.id;
  const nearMissBonus = playerStats.lastNearMiss?.bonus;

  useEffect(() => {
    if (!nearMissId || !nearMissBonus || gameState !== 'running') return;
    setActiveNearMiss({ bonus: nearMissBonus, id: nearMissId });
    const timer = window.setTimeout(() => {
      setActiveNearMiss((prev) => (prev?.id === nearMissId ? null : prev));
    }, 1150);
    return () => window.clearTimeout(timer);
  }, [nearMissId, nearMissBonus, gameState]);

  const showTierMilestone =
    gameState === 'running' &&
    !isTutorial &&
    playerStats.difficultyTier > 0 &&
    playerStats.distance % 500 < 35;

  const [crystalFlashKey, setCrystalFlashKey] = useState<number>(0);
  const [dashFlashKey, setDashFlashKey] = useState<number>(0);
  const [hudPulseBtn, setHudPulseBtn] = useState<'atmo' | 'mute' | 'pause' | null>(null);

  const crystalFlashAt = playerStats.crystalFlashAt || 0;
  const dashFlashAt = playerStats.dashFlashAt || 0;

  useEffect(() => {
    if (!crystalFlashAt || gameState !== 'running') return;
    setCrystalFlashKey(crystalFlashAt);
    const timer = window.setTimeout(() => {
      setCrystalFlashKey((prev) => (prev === crystalFlashAt ? 0 : prev));
    }, 260);
    return () => window.clearTimeout(timer);
  }, [crystalFlashAt, gameState]);

  useEffect(() => {
    if (!dashFlashAt || gameState !== 'running') return;
    setDashFlashKey(dashFlashAt);
    const timer = window.setTimeout(() => {
      setDashFlashKey((prev) => (prev === dashFlashAt ? 0 : prev));
    }, 260);
    return () => window.clearTimeout(timer);
  }, [dashFlashAt, gameState]);

  const [activeSplit, setActiveSplit] = useState<SplitTimeSnapshot | null>(null);
  const splitId = playerStats.lastSplitTime?.id;

  useEffect(() => {
    if (!splitId || !playerStats.lastSplitTime || gameState !== 'running') return;
    setActiveSplit(playerStats.lastSplitTime);
    const timer = window.setTimeout(() => {
      setActiveSplit((prev) => (prev?.id === splitId ? null : prev));
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [splitId, playerStats.lastSplitTime, gameState]);

  const [activeWorldAlert, setActiveWorldAlert] = useState<{
    title: string;
    tone: 'cyan' | 'amber' | 'rose';
    id: number;
  } | null>(null);
  const worldAlertId = playerStats.worldAlert?.id;
  const worldAlertTitle = playerStats.worldAlert?.title;
  const worldAlertTone = playerStats.worldAlert?.tone || 'cyan';

  useEffect(() => {
    if (!worldAlertId || !worldAlertTitle || gameState !== 'running') return;
    setActiveWorldAlert({
      title: worldAlertTitle,
      tone: worldAlertTone,
      id: worldAlertId,
    });
    const timer = window.setTimeout(() => {
      setActiveWorldAlert((prev) => (prev?.id === worldAlertId ? null : prev));
    }, 2900);
    return () => window.clearTimeout(timer);
  }, [worldAlertId, worldAlertTitle, worldAlertTone, gameState]);

  const [activeRingCombo, setActiveRingCombo] = useState<{
    count: number;
    bonus: number;
    id: number;
  } | null>(null);
  const ringComboId = playerStats.jetpackRingCombo?.id;
  const ringComboCount = playerStats.jetpackRingCombo?.count || 0;
  const ringComboBonus = playerStats.jetpackRingCombo?.bonus || 0;

  useEffect(() => {
    if (!ringComboId || ringComboCount <= 0 || gameState !== 'running') return;
    setActiveRingCombo({ count: ringComboCount, bonus: ringComboBonus, id: ringComboId });
    const timer = window.setTimeout(() => {
      setActiveRingCombo((prev) => (prev?.id === ringComboId ? null : prev));
    }, 1850);
    return () => window.clearTimeout(timer);
  }, [ringComboId, ringComboCount, ringComboBonus, gameState]);

  const [activeBossCallout, setActiveBossCallout] = useState<{
    label: string;
    tone: 'emerald' | 'amber' | 'cyan' | 'rose';
    id: number;
  } | null>(null);
  const bossCalloutId = bossState?.lastCombatCallout?.id;
  const bossCalloutLabel = bossState?.lastCombatCallout?.label;
  const bossCalloutTone = bossState?.lastCombatCallout?.tone || 'cyan';

  useEffect(() => {
    if (!bossCalloutId || !bossCalloutLabel || gameState !== 'running') return;
    setActiveBossCallout({
      label: bossCalloutLabel,
      tone: bossCalloutTone,
      id: bossCalloutId,
    });
    const timer = window.setTimeout(() => {
      setActiveBossCallout((prev) => (prev?.id === bossCalloutId ? null : prev));
    }, 1750);
    return () => window.clearTimeout(timer);
  }, [bossCalloutId, bossCalloutLabel, bossCalloutTone, gameState]);

  const triggerHudButtonFeedback = (kind: 'atmo' | 'mute' | 'pause') => {
    setHudPulseBtn(kind);
    window.setTimeout(() => {
      setHudPulseBtn((prev) => (prev === kind ? null : prev));
    }, 360);
    vibrationManager.vibrateCoinPickup();
    soundManager.playUiClick('tap');
  };

  const streakBonusPct = Math.round(((playerStats.streakScoreMultiplier || 1) - 1) * 100);
  const orbMult = Math.max(2, playerStats.scoreMultiplierValue || 2);

  return (
    <div className="fixed inset-0 pointer-events-none select-none z-30 flex flex-col justify-between pt-[max(0.65rem,env(safe-area-inset-top))] pb-[max(0.65rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))]">
      {/* Subtle lightning flash vignette overlay during Thunderstorm */}
      {playerStats.lightningFlash && gameState === 'running' && (
        <div className="fixed inset-0 bg-cyan-100/20 pointer-events-none transition-opacity duration-75 z-10" />
      )}

      {/* Peripheral-only crystal pickup edge vignette flash */}
      {/* Dynamic 8D Fluid Particle Aura (reacts to combo, Fever & Boss/Raid combat) */}
      {gameState === 'running' && (
        <NeonAuraOverlay
          variant={bossState?.active ? 'raid' : 'hud'}
          intensity={
            bossState?.active
              ? 0.62
              : playerStats.feverTimer > 0
              ? 0.85
              : Math.min(0.68, 0.28 + (playerStats.comboCount || 0) * 0.015)
          }
        />
      )}

      {crystalFlashKey > 0 && gameState === 'running' && (
        <div
          key={`crystal-${crystalFlashKey}`}
          aria-hidden="true"
          style={{
            boxShadow:
              'inset 0 0 65px rgba(56, 189, 248, 0.55), inset 0 0 110px rgba(232, 121, 249, 0.28)',
          }}
          className="fixed inset-0 pointer-events-none z-10 animate-flash-crystal"
        />
      )}

      {/* Peripheral-only Rift Dash edge vignette surge */}
      {dashFlashKey > 0 && gameState === 'running' && (
        <div
          key={`dash-${dashFlashKey}`}
          aria-hidden="true"
          style={{
            boxShadow:
              'inset 0 0 75px rgba(34, 211, 238, 0.65), inset 0 0 120px rgba(59, 130, 246, 0.3)',
          }}
          className="fixed inset-0 pointer-events-none z-10 animate-flash-dash"
        />
      )}

      {/* High Combo Milestone Dazzling Screen Flash Overlay (10x / 15x / 25x / 50x) */}
      {activeMilestone && gameState === 'running' && (
        <div
          key={`combo-flash-${activeMilestone.id}`}
          aria-hidden="true"
          style={{
            background:
              activeMilestone.count >= 25
                ? 'radial-gradient(circle at center, rgba(250,204,21,0.16) 0%, rgba(232,121,249,0.22) 55%, rgba(244,63,94,0.34) 100%)'
                : activeMilestone.count >= 15
                ? 'radial-gradient(circle at center, rgba(250,204,21,0.14) 0%, rgba(232,121,249,0.22) 58%, rgba(34,211,238,0.32) 100%)'
                : 'radial-gradient(circle at center, rgba(56,189,248,0.12) 0%, rgba(52,211,153,0.18) 60%, rgba(34,211,238,0.28) 100%)',
            boxShadow:
              activeMilestone.count >= 15
                ? 'inset 0 0 110px rgba(232, 121, 249, 0.72), inset 0 0 55px rgba(253, 224, 71, 0.55)'
                : 'inset 0 0 90px rgba(34, 211, 238, 0.68), inset 0 0 45px rgba(52, 211, 153, 0.45)',
          }}
          className="fixed inset-0 pointer-events-none z-20 animate-flash-combo-milestone"
        />
      )}

      {/* --- Top-Edge World Launch / Sentinel Ambush Alert --- */}
      {gameState === 'running' && activeWorldAlert && !bossState?.active && (
        <div
          key={activeWorldAlert.id}
          className={`fixed top-[max(0.5rem,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-30 pointer-events-none px-3 py-1 rounded-xl border shadow-xl animate-milestone-pop flex items-center gap-1.5 whitespace-nowrap max-w-[90vw] ${
            activeWorldAlert.tone === 'rose'
              ? 'bg-rose-950/92 border-rose-400/85 text-rose-100 shadow-rose-500/35'
              : activeWorldAlert.tone === 'amber'
              ? 'bg-amber-950/92 border-amber-400/85 text-amber-100 shadow-amber-500/35'
              : 'bg-cyan-950/92 border-cyan-400/85 text-cyan-100 shadow-cyan-500/35'
          }`}
        >
          <Flame className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span className="font-game font-black text-[10px] sm:text-xs tracking-wider uppercase truncate">
            {activeWorldAlert.title}
          </span>
        </div>
      )}

      {/* --- Top-Edge Countdown Indicator (flush top edge so center 3D runner stays clear) --- */}
      {gameState === 'countdown' && (
        <div className="absolute top-[max(0.45rem,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-3 py-0.5 rounded-xl bg-slate-950/88 border border-cyan-400/60 shadow-lg pointer-events-none z-30">
          <span className="text-[10px] font-cyber uppercase tracking-widest text-slate-300">
            Ready
          </span>
          <span
            className={`font-game font-black text-xl sm:text-3xl drop-shadow-[0_0_18px_rgba(56,189,248,0.85)] tracking-wider tabular-nums ${
              countdownValue === 0
                ? 'text-amber-300 scale-110 transition-transform'
                : 'text-cyan-300'
            }`}
          >
            {countdownValue > 0 ? countdownValue : 'GO!'}
          </span>
        </div>
      )}

      {/* --- Interactive Tutorial Bottom-Edge Prompt Card (flush bottom edge so 3D center runner stays unobstructed) --- */}
      {gameState === 'running' && isTutorial && playerStats.tutorialHint && (
        <div className="fixed bottom-[max(0.35rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-30 pointer-events-none max-w-[260px] sm:max-w-md w-[62%] sm:w-[70%]">
          <div className="rounded-xl bg-slate-950/92 border border-cyan-400/75 px-2.5 sm:px-3 py-1.5 [@media(max-height:460px)]:py-0.5 shadow-[0_0_20px_rgba(56,189,248,0.3)] text-center">
            <div className="flex items-center justify-between gap-2 text-[9px] sm:text-[10px] font-cyber font-bold text-cyan-300 uppercase tracking-wider">
              <span className="flex items-center gap-1">
                <GraduationCap className="w-3 h-3 text-amber-300" />
                <span>
                  30s Tutorial {playerStats.tutorialStep || 1}/{playerStats.tutorialTotalSteps || 6}
                </span>
              </span>
              {onSkipTutorial && (
                <button
                  type="button"
                  onClick={onSkipTutorial}
                  className="pointer-events-auto px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[9px] font-cyber font-bold text-slate-200 hover:text-white transition"
                >
                  Skip →
                </button>
              )}
            </div>
            <p className="text-[10px] sm:text-xs font-game font-bold text-white mt-0.5 leading-snug">
              {playerStats.tutorialHint}
            </p>
          </div>
        </div>
      )}

      {/* --- Top Perimeter Bar --- */}
      <div className="flex items-start justify-between gap-2 sm:gap-4 w-full animate-hud-slide-in">
        {/* Left: Health, Energy, Combo Meter & Active Power-Ups */}
        <div className="flex flex-col items-start gap-1 sm:gap-1.5">
          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-3 hud-neon-panel-cyan border rounded-xl sm:rounded-2xl p-1.5 [@media(max-height:460px)]:p-1 sm:p-2.5 backdrop-blur-none transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]">
            <div className="w-7 h-7 [@media(max-height:460px)]:w-6 [@media(max-height:460px)]:h-6 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-gradient-to-br from-cyan-300 via-sky-400 to-blue-600 flex items-center justify-center border border-cyan-100 shadow-[0_0_16px_rgba(34,211,238,0.6)] shrink-0">
              <Shield className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-slate-950" />
            </div>

            <div className="flex flex-col gap-0.5 sm:gap-1 w-20 [@media(max-height:460px)]:w-18 sm:w-36">
              <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-cyber font-bold">
                <span
                  className={`flex items-center gap-1 ${
                    isLowHp ? 'text-rose-200 animate-pulse hud-neon-text-rose' : 'text-rose-300'
                  }`}
                >
                  <Heart className="w-3 h-3 fill-rose-500 text-rose-400 drop-shadow-[0_0_6px_rgba(244,63,94,0.85)]" />
                  HP
                </span>
                <span className={`tabular-nums ${isLowHp ? 'text-rose-100 animate-pulse hud-neon-text-rose' : 'text-white'}`}>
                  {Math.ceil(playerStats.currentHealth)}/{playerStats.maxHealth}
                </span>
              </div>
              <div
                className={`relative w-full h-2 bg-slate-900/95 rounded-full overflow-hidden border transition-all duration-200 ${
                  isLowHp
                    ? 'border-rose-300 animate-hud-low-hp'
                    : 'border-emerald-500/45 shadow-[0_0_10px_rgba(16,185,129,0.28)]'
                }`}
              >
                <div
                  style={{ width: `${hpPercent}%` }}
                  className={`relative h-full overflow-hidden transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] rounded-full ${
                    hpPercent > 50
                      ? 'bg-gradient-to-r from-emerald-500 via-emerald-300 to-cyan-200 shadow-[0_0_10px_rgba(52,211,153,0.75)]'
                      : !isLowHp
                      ? 'bg-gradient-to-r from-amber-500 via-amber-300 to-yellow-200 shadow-[0_0_10px_rgba(251,191,36,0.75)]'
                      : 'bg-gradient-to-r from-rose-600 via-rose-400 to-amber-300 animate-pulse shadow-[0_0_12px_rgba(244,63,94,0.9)]'
                  }`}
                >
                  <span className="animate-hud-neon-sweep pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent" />
                </div>
              </div>

              <div className="flex items-center justify-between text-[9px] sm:text-[10px] font-cyber font-bold mt-0.5">
                <span
                  className={`flex items-center gap-1 ${
                    isLowEnergy ? 'text-cyan-100 animate-pulse hud-neon-text-cyan' : 'text-cyan-300 hud-neon-text-cyan'
                  }`}
                >
                  <Zap className="w-2.5 h-2.5 fill-cyan-300 text-cyan-300 drop-shadow-[0_0_6px_rgba(34,211,238,0.9)]" />
                  DASH
                </span>
                <span className={`tabular-nums ${isLowEnergy ? 'text-cyan-100 animate-pulse' : 'text-cyan-200'}`}>
                  {Math.floor(playerStats.currentEnergy)}%
                </span>
              </div>
              <div
                className={`relative w-full h-1.5 bg-slate-900/95 rounded-full overflow-hidden border transition-all duration-200 ${
                  isLowEnergy
                    ? 'border-cyan-200 animate-hud-low-dash'
                    : 'border-cyan-400/50 shadow-[0_0_8px_rgba(34,211,238,0.28)]'
                }`}
              >
                <div
                  style={{ width: `${energyPercent}%` }}
                  className={`relative h-full overflow-hidden transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] rounded-full ${
                    isLowEnergy
                      ? 'bg-gradient-to-r from-cyan-400 via-sky-200 to-white animate-pulse'
                      : 'bg-gradient-to-r from-sky-500 via-cyan-300 to-cyan-100 shadow-[0_0_10px_rgba(34,211,238,0.8)]'
                  }`}
                >
                  <span className="animate-hud-neon-sweep pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/50 to-transparent" />
                </div>
              </div>
            </div>
          </div>

          {/* Custom Hover-Glide Energy Depletion Meter (visible while gliding or airborne) */}
          {showGlideMeter && (
            <div
              className={`animate-hud-smooth-reveal w-[126px] sm:w-[196px] rounded-xl border px-2 py-1.5 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                playerStats.isGliding
                  ? isLowGlideFuel
                    ? 'hud-neon-panel-rose'
                    : 'hud-neon-panel-emerald'
                  : 'hud-neon-panel-cyan'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5 text-[9px] sm:text-[10px] font-cyber font-bold uppercase tracking-wider">
                <span
                  className={`flex items-center gap-1 truncate ${
                    isLowGlideFuel
                      ? 'text-rose-200 hud-neon-text-rose'
                      : playerStats.isGliding
                      ? 'text-emerald-200'
                      : 'text-cyan-200 hud-neon-text-cyan'
                  }`}
                >
                  <Wind className="w-3 h-3 shrink-0" />
                  {playerStats.isGliding
                    ? isLowGlideFuel
                      ? 'Low Wing Fuel'
                      : 'Gliding'
                    : 'Hold Jump · Glide'}
                </span>
                <span
                  className={`tabular-nums shrink-0 ${
                    isLowGlideFuel ? 'text-rose-100' : 'text-emerald-100'
                  }`}
                >
                  {Math.round(glideFuelPercent)}%
                </span>
              </div>
              <div
                aria-label={`Hover-glide energy ${Math.round(glideFuelPercent)}%`}
                className="mt-1 grid grid-cols-10 gap-0.5 h-1.5"
              >
                {Array.from({ length: 10 }, (_, segIdx) => {
                  const segThreshold = (segIdx + 1) * 10;
                  const segStart = segIdx * 10;
                  const filled = glideFuelPercent >= segThreshold;
                  const partial = !filled && glideFuelPercent > segStart;
                  return (
                    <div
                      key={segIdx}
                      className={`h-full rounded-[2px] transition-all duration-100 ease-out ${
                        filled
                          ? isLowGlideFuel
                            ? 'bg-gradient-to-t from-rose-500 to-amber-200 shadow-[0_0_6px_rgba(244,63,94,0.85)]'
                            : 'bg-gradient-to-t from-emerald-400 to-cyan-200 shadow-[0_0_6px_rgba(52,211,153,0.8)]'
                          : partial
                          ? isLowGlideFuel
                            ? 'bg-rose-400/60'
                            : 'bg-emerald-400/60'
                          : 'bg-slate-800/95'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          )}

          <ComboMeter
            comboCount={playerStats.comboCount}
            comboMultiplier={playerStats.comboMultiplier}
            comboTimer={playerStats.comboTimer}
            comboMaxTime={playerStats.comboMaxTime}
          />

          {/* Combo Milestone, Near-Miss & Mystery Supply Drop Toasts kept compact in Top-Left Perimeter */}
          {gameState === 'running' && (activeMilestone || activeNearMiss || activeSupplyDrop) && (
            <div className="flex flex-wrap items-center gap-1 max-w-[195px] sm:max-w-[340px]">
              {activeMilestone && (
                <div
                  key={activeMilestone.id}
                  className={`animate-milestone-pop px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-xl border text-left shadow-xl ${
                    activeMilestone.count >= 50
                      ? 'bg-gradient-to-r from-amber-500/95 via-fuchsia-600/95 to-rose-600/95 border-yellow-200 text-white shadow-[0_0_24px_rgba(250,204,21,0.75)]'
                      : activeMilestone.count >= 25
                      ? 'bg-gradient-to-r from-fuchsia-600/95 to-cyan-600/95 border-cyan-200 text-white shadow-[0_0_20px_rgba(217,70,239,0.65)]'
                      : activeMilestone.count >= 15
                      ? 'bg-gradient-to-r from-fuchsia-500/95 via-amber-400/95 to-cyan-400/95 border-yellow-200 text-slate-950 shadow-[0_0_22px_rgba(232,121,249,0.7)]'
                      : 'bg-gradient-to-r from-cyan-500/95 to-emerald-500/95 border-cyan-200 text-slate-950 shadow-[0_0_18px_rgba(34,211,238,0.6)]'
                  }`}
                >
                  <div className="font-game font-black text-[10px] sm:text-xs tracking-wider uppercase leading-tight tabular-nums whitespace-nowrap">
                    {activeMilestone.count}X{' '}
                    {activeMilestone.count >= 50
                      ? 'OMEGA!'
                      : activeMilestone.count >= 25
                      ? 'HYPER!'
                      : activeMilestone.count >= 15
                      ? 'NOVA FLASH!'
                      : 'SURGE!'}
                  </div>
                </div>
              )}

              {activeNearMiss && (
                <div
                  key={activeNearMiss.id}
                  className="animate-milestone-pop px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-xl border border-amber-300/80 bg-amber-950/90 text-amber-200 shadow-lg shadow-amber-500/25 flex items-center gap-1 whitespace-nowrap"
                >
                  <Zap className="w-3 h-3 text-amber-300 shrink-0" />
                  <span className="font-game font-black text-[10px] sm:text-[11px] tracking-wider uppercase tabular-nums">
                    CLOSE +{activeNearMiss.bonus}
                  </span>
                </div>
              )}

              {activeSupplyDrop && (
                <div
                  key={activeSupplyDrop.id}
                  className={`animate-milestone-pop px-2.5 py-1 rounded-xl border shadow-lg flex items-center gap-1 whitespace-nowrap ${
                    activeSupplyDrop.tone === 'cyan'
                      ? 'border-cyan-300 bg-cyan-950/95 text-cyan-200 shadow-cyan-500/30'
                      : activeSupplyDrop.tone === 'emerald'
                      ? 'border-emerald-300 bg-emerald-950/95 text-emerald-200 shadow-emerald-500/30'
                      : activeSupplyDrop.tone === 'fuchsia'
                      ? 'border-fuchsia-300 bg-fuchsia-950/95 text-fuchsia-200 shadow-fuchsia-500/30'
                      : 'border-amber-300 bg-amber-950/95 text-amber-200 shadow-amber-500/30'
                  }`}
                >
                  <Gift className="w-3 h-3 shrink-0" />
                  <span className="font-game font-black text-[10px] sm:text-[11px] tracking-wider uppercase">
                    {activeSupplyDrop.label}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Active Power-Up, 2x-5x Rift Orb Multiplier, Shield, Rail Grind, Wall-Run, Gate & Ghost Badges */}
          {(playerStats.hasShield ||
            playerStats.magnetTimer > 0 ||
            playerStats.scoreMultiplierTimer > 0 ||
            playerStats.feverTimer > 0 ||
            streakBonusPct > 0 ||
            playerStats.overdriveMode ||
            playerStats.isGrinding ||
            playerStats.isZiplining ||
            playerStats.isWallRunning ||
            playerStats.isGrappling ||
            playerStats.isGravityFlipped ||
            playerStats.isHoverBiking ||
            playerStats.activeWeatherHazard ||
            playerStats.bonusRealmState?.active ||
            (playerStats.speedGateChain || 0) > 0 ||
            playerStats.ghostActive) && (
            <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 max-w-[185px] sm:max-w-[360px]">
              {playerStats.scoreMultiplierTimer > 0 && (
                <PowerUpRingBadge
                  label={`${orbMult}X ORB`}
                  timerText={`${playerStats.scoreMultiplierTimer.toFixed(1)}s`}
                  fraction={
                    playerStats.scoreMultiplierTimer /
                    Math.max(1, playerStats.scoreMultiplierMaxTime)
                  }
                  trackColorClass="stroke-amber-950/90"
                  strokeColorClass="stroke-amber-400"
                  cardBorderClass="bg-amber-950/92 border-amber-400/80 shadow-[0_0_14px_rgba(251,191,36,0.4)]"
                  icon={<Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-300" />}
                />
              )}

              {playerStats.feverTimer > 0 && (
                <PowerUpRingBadge
                  label="FEVER 2X"
                  timerText={`${playerStats.feverTimer.toFixed(1)}s`}
                  fraction={playerStats.feverTimer / Math.max(1, playerStats.feverMaxTime)}
                  trackColorClass="stroke-rose-950/90"
                  strokeColorClass="stroke-rose-400"
                  cardBorderClass="bg-rose-950/92 border-amber-400/80 shadow-[0_0_14px_rgba(244,63,94,0.4)]"
                  icon={<Flame className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-300" />}
                />
              )}

              {playerStats.hasShield && (
                <PowerUpRingBadge
                  label="SHIELD"
                  timerText="ARMED"
                  fraction={1}
                  trackColorClass="stroke-emerald-950/90"
                  strokeColorClass="stroke-emerald-400"
                  cardBorderClass="bg-emerald-950/92 border-emerald-400/75 shadow-[0_0_14px_rgba(52,211,153,0.4)]"
                  icon={<ShieldCheck className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-300" />}
                  pulseRing
                />
              )}

              {playerStats.magnetTimer > 0 && (
                <PowerUpRingBadge
                  label="MAGNET"
                  timerText={`${playerStats.magnetTimer.toFixed(1)}s`}
                  fraction={playerStats.magnetTimer / Math.max(1, playerStats.magnetMaxTime)}
                  trackColorClass="stroke-fuchsia-950/90"
                  strokeColorClass="stroke-fuchsia-400"
                  cardBorderClass="bg-fuchsia-950/92 border-fuchsia-400/75 shadow-[0_0_14px_rgba(232,121,249,0.4)]"
                  icon={<Magnet className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-fuchsia-300" />}
                />
              )}

              {streakBonusPct > 0 && (
                <div className="hidden sm:flex items-center gap-1 px-2 py-1 rounded-xl bg-slate-950/90 border border-amber-500/50 text-amber-300 text-[10px] font-cyber font-bold uppercase whitespace-nowrap">
                  <Flame className="w-3 h-3 text-amber-400" />
                  <span>+{streakBonusPct}% Streak</span>
                </div>
              )}

              {playerStats.overdriveMode && (
                <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-rose-950/92 border border-rose-400/80 text-rose-200 text-[10px] font-game font-black uppercase whitespace-nowrap shadow-[0_0_12px_rgba(244,63,94,0.4)]">
                  <Zap className="w-3 h-3 text-amber-300" />
                  <span>OVERDRIVE +35%</span>
                </div>
              )}

              {playerStats.isGrinding && (
                <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-amber-950/92 border border-amber-300/85 text-amber-200 text-[10px] font-game font-black uppercase whitespace-nowrap shadow-[0_0_12px_rgba(250,204,21,0.45)] animate-pulse">
                  <Zap className="w-3 h-3 text-amber-300" />
                  <span>MAG-RAIL · 1.24X</span>
                </div>
              )}

              {playerStats.isZiplining && (
                <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-cyan-950/92 border border-cyan-300/90 text-cyan-100 text-[10px] font-game font-black uppercase whitespace-nowrap shadow-[0_0_14px_rgba(34,211,238,0.55)] animate-pulse">
                  <Zap className="w-3 h-3 text-amber-300" />
                  <span>ZIPLINE · BOOST</span>
                </div>
              )}

              {playerStats.isWallRunning && (
                <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-purple-950/92 border border-fuchsia-400/90 text-fuchsia-100 text-[10px] font-game font-black uppercase whitespace-nowrap shadow-[0_0_14px_rgba(232,121,249,0.55)] animate-pulse">
                  <Wind className="w-3 h-3 text-fuchsia-300" />
                  <span>WALL-RUN · 1.28X</span>
                </div>
              )}

              {playerStats.isGrappling && (
                <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-sky-950/92 border border-cyan-300/90 text-cyan-100 text-[10px] font-game font-black uppercase whitespace-nowrap shadow-[0_0_14px_rgba(34,211,238,0.55)] animate-pulse">
                  <Anchor className="w-3 h-3 text-amber-300" />
                  <span>GRAPPLE · 1.26X</span>
                </div>
              )}

              {playerStats.isGravityFlipped && (
                <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-fuchsia-950/95 border border-fuchsia-300/90 text-fuchsia-100 text-[10px] font-game font-black uppercase whitespace-nowrap shadow-[0_0_16px_rgba(232,121,249,0.65)] animate-pulse">
                  <ArrowUpDown className="w-3 h-3 text-cyan-300" />
                  <span>GRAVITY FLIP · 1.30X</span>
                </div>
              )}

              {playerStats.isHoverBiking && (
                <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-amber-950/95 border border-amber-300/95 text-amber-100 text-[10px] font-game font-black uppercase whitespace-nowrap shadow-[0_0_18px_rgba(250,204,21,0.7)] animate-pulse">
                  <Zap className="w-3 h-3 text-cyan-300" />
                  <span>HOVER-BIKE · 1.42X</span>
                </div>
              )}

              {playerStats.activeWeatherHazard && (
                <div
                  className={`flex items-center gap-1 px-2 py-1 rounded-xl border text-[10px] font-game font-black uppercase whitespace-nowrap animate-pulse ${
                    playerStats.activeWeatherHazard.kind === 'lightning'
                      ? 'bg-amber-950/95 border-amber-300 text-amber-200 shadow-[0_0_16px_rgba(250,204,21,0.6)]'
                      : 'bg-teal-950/95 border-teal-300 text-teal-100 shadow-[0_0_16px_rgba(45,212,191,0.55)]'
                  }`}
                >
                  {playerStats.activeWeatherHazard.kind === 'lightning' ? (
                    <Zap className="w-3 h-3 text-yellow-300" />
                  ) : (
                    <Wind className="w-3 h-3 text-teal-300" />
                  )}
                  <span>{playerStats.activeWeatherHazard.label}</span>
                </div>
              )}

              {playerStats.bonusRealmState?.active && (
                <PowerUpRingBadge
                  label="SKY REALM"
                  timerText={`${playerStats.bonusRealmState.timeLeft.toFixed(1)}s`}
                  fraction={
                    playerStats.bonusRealmState.timeLeft /
                    Math.max(1, playerStats.bonusRealmState.maxTime)
                  }
                  trackColorClass="stroke-amber-950/90"
                  strokeColorClass="stroke-amber-300"
                  cardBorderClass="bg-amber-950/92 border-amber-300/85 shadow-[0_0_16px_rgba(250,204,21,0.45)]"
                  icon={<Orbit className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-300" />}
                />
              )}

              {(playerStats.speedGateChain || 0) > 0 && (
                <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-cyan-950/92 border border-cyan-300/85 text-cyan-100 text-[10px] font-game font-black uppercase whitespace-nowrap shadow-[0_0_14px_rgba(34,211,238,0.45)] tabular-nums">
                  <Orbit className="w-3 h-3 text-cyan-300" />
                  <span>GATE ×{playerStats.speedGateChain}</span>
                </div>
              )}

              {playerStats.ghostActive && playerStats.ghostName && (
                <div
                  className={`flex items-center gap-1 px-2 py-1 rounded-xl border text-[10px] font-cyber font-bold uppercase whitespace-nowrap tabular-nums ${
                    (playerStats.ghostDeltaMeters || 0) >= 0
                      ? 'bg-emerald-950/92 border-emerald-400/85 text-emerald-200 shadow-[0_0_12px_rgba(52,211,153,0.4)]'
                      : 'bg-fuchsia-950/92 border-fuchsia-400/85 text-fuchsia-200 shadow-[0_0_12px_rgba(232,121,249,0.4)]'
                  }`}
                >
                  <Sparkles className="w-3 h-3 shrink-0" />
                  <span className="max-w-[78px] truncate">{playerStats.ghostName}</span>
                  <span>
                    {(playerStats.ghostDeltaMeters || 0) >= 0
                      ? `+${playerStats.ghostDeltaMeters || 0}m`
                      : `${playerStats.ghostDeltaMeters || 0}m`}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Center Spacer inside flex bar; Boss Bar sits in a non-colliding top-edge dock */}
        <div className="flex-1 pointer-events-none" />

        {bossState && bossState.active && (
          <div className="animate-hud-smooth-reveal fixed top-[max(3.1rem,calc(env(safe-area-inset-top)+2.7rem))] sm:top-[max(0.45rem,env(safe-area-inset-top))] [@media(max-height:460px)]:top-[max(0.4rem,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-30 pointer-events-auto flex flex-col items-center hud-neon-panel-rose border sm:border-2 rounded-xl sm:rounded-2xl px-2 sm:px-3 py-1 w-[min(76vw,16.5rem)] sm:w-[20.5rem] [@media(max-height:460px)]:w-[16rem] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]">
            <div className="flex items-center justify-between w-full gap-2 text-[10px] sm:text-[11px] font-cyber font-bold text-rose-200 hud-neon-text-rose">
              <span className="flex items-center gap-1.5 truncate">
                <Swords className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                {bossState.name}
              </span>
              <span className="tabular-nums font-mono text-white shrink-0">
                {bossState.currentHealth}/{bossState.maxHealth}
              </span>
            </div>
            <div className="relative w-full h-2 bg-slate-900/95 rounded-full overflow-hidden border border-rose-500/60 mt-1 shadow-[0_0_12px_rgba(244,63,94,0.35)]">
              <div
                style={{ width: `${Math.max(0, (bossState.currentHealth / bossState.maxHealth) * 100)}%` }}
                className={`relative h-full overflow-hidden transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] rounded-full ${
                  bossState.phase >= 3
                    ? 'bg-gradient-to-r from-fuchsia-500 via-rose-400 to-amber-300'
                    : bossState.phase === 2
                    ? 'bg-gradient-to-r from-orange-500 via-red-400 to-amber-300'
                    : 'bg-gradient-to-r from-rose-600 via-rose-400 to-amber-400'
                }`}
              >
                <span className="animate-hud-neon-sweep pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/40 to-transparent" />
              </div>
            </div>
            {bossState.shieldActive && (bossState.shieldMaxHealth || 0) > 0 && (
              <div className="w-full mt-1">
                <div className="flex items-center justify-between text-[8px] sm:text-[9px] font-cyber font-bold text-cyan-300 uppercase">
                  <span>Aegis Shield</span>
                  <span className="tabular-nums">
                    {bossState.shieldHealth}/{bossState.shieldMaxHealth}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden border border-cyan-800/80">
                  <div
                    style={{
                      width: `${Math.max(
                        0,
                        ((bossState.shieldHealth || 0) / Math.max(1, bossState.shieldMaxHealth || 1)) *
                          100
                      )}%`,
                    }}
                    className="h-full bg-gradient-to-r from-cyan-400 to-sky-300 transition-all duration-150 rounded-full"
                  />
                </div>
              </div>
            )}
            <div className="flex items-center justify-between w-full gap-2 mt-0.5 text-[9px] font-cyber font-bold uppercase tracking-wider">
              <span
                className={
                  (bossState.counterOrbsActive || 0) > 0
                    ? 'text-emerald-300 animate-pulse'
                    : bossState.isStunned
                    ? 'text-amber-300 animate-pulse'
                    : bossState.weakPointActive
                    ? 'text-rose-300'
                    : bossState.phase >= 3
                    ? 'text-fuchsia-300'
                    : 'text-cyan-300'
                }
              >
                {(bossState.counterOrbsActive || 0) > 0
                  ? '⚡ COUNTER ORB · SLASH TO PARRY SHIELD!'
                  : bossState.isStunned
                  ? '💥 CORE EXPOSED · 2.5X CRIT DAMAGE!'
                  : bossState.weakPointActive
                  ? `🎯 SHOOT ${
                      bossState.weakPointLane === 1
                        ? 'LEFT'
                        : bossState.weakPointLane === -1
                        ? 'RIGHT'
                        : 'CENTER'
                    } WEAK POINT!`
                  : bossState.attackPatternLabel || `Phase ${bossState.phase}/${bossState.maxPhases || 3}`}
              </span>
              <span className="text-slate-300 tabular-nums shrink-0">
                {isBossRush
                  ? `Slain: ${playerStats.bossesDefeated || 0}`
                  : `P${bossState.phase}/${bossState.maxPhases || 3}`}
              </span>
            </div>
            {activeBossCallout && (
              <div
                key={activeBossCallout.id}
                className={`mt-1 px-2 py-0.5 rounded-lg border text-[9px] font-game font-black uppercase tracking-wider animate-milestone-pop ${
                  activeBossCallout.tone === 'emerald'
                    ? 'bg-emerald-950/95 border-emerald-400 text-emerald-200'
                    : activeBossCallout.tone === 'amber'
                    ? 'bg-amber-950/95 border-amber-400 text-amber-200'
                    : activeBossCallout.tone === 'rose'
                    ? 'bg-rose-950/95 border-rose-400 text-rose-200'
                    : 'bg-cyan-950/95 border-cyan-400 text-cyan-200'
                }`}
              >
                {activeBossCallout.label}
              </div>
            )}
          </div>
        )}

        {!bossState?.active && playerStats.pursuitBossState?.active && (
          <div className="animate-hud-smooth-reveal fixed top-[max(3.1rem,calc(env(safe-area-inset-top)+2.7rem))] sm:top-[max(0.45rem,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-30 pointer-events-none flex flex-col items-center hud-neon-panel-rose border rounded-xl px-3 py-1.5 w-[min(78vw,17.5rem)] sm:w-[20.5rem]">
            <div className="flex items-center justify-between w-full gap-2 text-[10px] sm:text-[11px] font-cyber font-bold text-rose-200">
              <span className="flex items-center gap-1.5 truncate">
                <Swords className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                {playerStats.pursuitBossState.title}
              </span>
              <span className="tabular-nums text-white shrink-0">
                {playerStats.pursuitBossState.hits}/{playerStats.pursuitBossState.maxHits} Hits ·{' '}
                {playerStats.pursuitBossState.timeLeft.toFixed(1)}s
              </span>
            </div>
            <div className="w-full h-1.5 bg-slate-900/95 rounded-full overflow-hidden border border-rose-500/60 mt-1">
              <div
                style={{
                  width: `${Math.max(
                    0,
                    ((playerStats.pursuitBossState.maxHits - playerStats.pursuitBossState.hits) /
                      Math.max(1, playerStats.pursuitBossState.maxHits)) *
                      100
                  )}%`,
                }}
                className="h-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all duration-150 rounded-full"
              />
            </div>
            <div className="flex items-center justify-between w-full mt-0.5 text-[9px] font-cyber font-bold uppercase text-amber-200">
              <span>
                Target Lane:{' '}
                {playerStats.pursuitBossState.incomingLane === -1
                  ? 'Left'
                  : playerStats.pursuitBossState.incomingLane === 1
                  ? 'Right'
                  : 'Center'}
              </span>
              <span className="text-slate-300">Slash to Banish</span>
            </div>
          </div>
        )}

        {/* Jetpack Boost Ring Mid-Air Combo Pop */}
        {gameState === 'running' && activeRingCombo && (
          <div
            key={activeRingCombo.id}
            className="pointer-events-none fixed top-[max(5.5rem,calc(env(safe-area-inset-top)+4.8rem))] left-1/2 -translate-x-1/2 z-40 animate-milestone-pop"
          >
            <div className="cartoon-hud-chip border-amber-300 bg-gradient-to-r from-sky-900/95 via-indigo-900/95 to-amber-900/90 px-4 py-1.5 flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="font-cartoon text-sm sm:text-base font-bold text-white whitespace-nowrap">
                Ring Combo x{activeRingCombo.count}!
              </span>
              <span className="text-xs font-game font-black text-amber-300 tabular-nums whitespace-nowrap">
                +{activeRingCombo.bonus}
              </span>
            </div>
          </div>
        )}

        {/* Active Ultimate Ability Trigger Button (left-lower corner above controls) & Live Music Layer Badge */}
        {gameState === 'running' && playerStats.ultimateState && (
          <div className="fixed left-3 sm:left-5 bottom-[max(6.2rem,calc(env(safe-area-inset-bottom)+5.2rem))] sm:bottom-6 z-30 flex flex-col items-start gap-1.5 pointer-events-auto">
            {playerStats.musicLayerLabel && playerStats.musicLayerLabel !== 'Cruise' && (
              <div className="pointer-events-none px-2 py-0.5 rounded-lg bg-slate-950/88 border border-white/15 text-[9px] font-cyber font-bold uppercase tracking-wider text-cyan-200 flex items-center gap-1">
                <Volume2 className="w-3 h-3 text-emerald-300" />
                <span>{playerStats.musicLayerLabel}</span>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                if (playerStats.ultimateState?.isReady && onTriggerUltimate) {
                  onTriggerUltimate();
                }
              }}
              className={`relative px-3 py-2 rounded-2xl border text-left transition active:scale-95 min-w-[126px] ${
                playerStats.ultimateState.isActive
                  ? 'bg-amber-950/95 border-amber-300 shadow-[0_0_20px_rgba(250,204,21,0.6)] animate-pulse'
                  : playerStats.ultimateState.isReady
                  ? 'bg-cyan-950/95 border-cyan-300 shadow-[0_0_20px_rgba(34,211,238,0.65)] animate-pulse cursor-pointer'
                  : 'bg-slate-950/90 border-white/20 opacity-90 cursor-default'
              }`}
              style={{
                borderColor:
                  playerStats.ultimateState.isReady || playerStats.ultimateState.isActive
                    ? playerStats.ultimateState.accentHex
                    : undefined,
              }}
              title="Trigger Active Ultimate (Q / R)"
            >
              <div className="flex items-center justify-between gap-2 text-[10px] font-black uppercase tracking-wider">
                <span className="text-white truncate">{playerStats.ultimateState.label}</span>
                <span className="tabular-nums text-amber-300 shrink-0">
                  {playerStats.ultimateState.isActive
                    ? `${playerStats.ultimateState.timeLeft.toFixed(1)}s`
                    : playerStats.ultimateState.isReady
                    ? 'Q!'
                    : `${playerStats.ultimateState.charge}%`}
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
                <div
                  className="h-full rounded-full transition-all duration-150"
                  style={{
                    width: `${
                      playerStats.ultimateState.isActive
                        ? Math.max(
                            0,
                            (playerStats.ultimateState.timeLeft /
                              Math.max(0.1, playerStats.ultimateState.maxDuration)) *
                              100
                          )
                        : playerStats.ultimateState.charge
                    }%`,
                    backgroundColor: playerStats.ultimateState.accentHex,
                  }}
                />
              </div>
            </button>
          </div>
        )}

        {/* Right: Currencies, Weather, Audio, Pause & Telemetry */}
        <div className="flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-2 sm:gap-2.5">
            <div className="pointer-events-auto flex items-center gap-2 sm:gap-3 hud-neon-panel-amber border rounded-xl px-2.5 sm:px-3 py-1.5 transition-all duration-200">
              <div className="flex items-center gap-1 text-amber-300 font-cyber font-bold text-xs sm:text-sm">
                <Sparkles className="w-3.5 h-3.5 text-amber-300 drop-shadow-[0_0_6px_rgba(251,191,36,0.9)] shrink-0" />
                <span className="tabular-nums text-white hud-neon-text-amber">{playerStats.coins}</span>
              </div>

              <div className="h-3.5 w-[1px] bg-slate-700/90" />

              <div className="flex items-center gap-1 text-cyan-300 font-cyber font-bold text-xs sm:text-sm">
                <Gem className="w-3.5 h-3.5 text-cyan-300 drop-shadow-[0_0_6px_rgba(34,211,238,0.95)] shrink-0" />
                <span className="tabular-nums text-white hud-neon-text-cyan">{playerStats.crystals}</span>
              </div>
            </div>

            {!isTutorial && (
              <button
                type="button"
                onClick={() => {
                  triggerHudButtonFeedback('atmo');
                  onCycleAtmosphere?.();
                }}
                className={`relative pointer-events-auto h-10 px-2 sm:px-2.5 rounded-xl bg-slate-950/92 border border-cyan-500/55 hover:border-cyan-300 hover:shadow-[0_0_16px_rgba(34,211,238,0.45)] text-slate-200 hover:text-white active:scale-95 flex items-center justify-center gap-1.5 shadow-[0_0_12px_rgba(34,211,238,0.18)] transition-all duration-200 font-game font-bold text-xs shrink-0 ${
                  hudPulseBtn === 'atmo' ? 'animate-touch-press' : ''
                }`}
                title={`Cycle Weather: ${playerStats.atmosphereLabel || playerStats.dynamicWeather || 'Clear Sky'}`}
              >
                {hudPulseBtn === 'atmo' && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-xl border-2 border-cyan-300 animate-touch-ripple"
                  />
                )}
                {playerStats.dynamicWeather === 'Aurora Borealis' ? (
                  <Sparkles className="w-4 h-4 text-emerald-300 shrink-0" />
                ) : playerStats.weatherType === 'nebula' || playerStats.dynamicWeather === 'Neon Nebula' ? (
                  <Sparkles className="w-4 h-4 text-fuchsia-300 shrink-0" />
                ) : playerStats.weatherType === 'rain' || playerStats.dynamicWeather === 'Thunderstorm' ? (
                  <CloudRain className="w-4 h-4 text-sky-400 shrink-0" />
                ) : playerStats.weatherType === 'meteors' || playerStats.dynamicWeather === 'Meteor Shower' ? (
                  <Orbit className="w-4 h-4 text-indigo-300 shrink-0" />
                ) : playerStats.weatherType === 'solar' || playerStats.dynamicWeather === 'Solar Storm' ? (
                  <Sun className="w-4 h-4 text-orange-300 shrink-0" />
                ) : playerStats.weatherType === 'snow' ? (
                  <Snowflake className="w-4 h-4 text-teal-300 shrink-0" />
                ) : playerStats.weatherType === 'embers' || playerStats.dynamicWeather === 'Golden Hour' ? (
                  <Flame className="w-4 h-4 text-orange-400 shrink-0" />
                ) : playerStats.atmosphereLabel?.includes('Night') ? (
                  <Moon className="w-4 h-4 text-indigo-300 shrink-0" />
                ) : (
                  <Sun className="w-4 h-4 text-amber-300 shrink-0" />
                )}
                <span className="hidden xl:inline text-[10px] uppercase font-cyber truncate max-w-[125px]">
                  {playerStats.skyPhaseLabel
                    ? `${playerStats.skyPhaseLabel} · ${playerStats.dynamicWeather || 'Clear'}`
                    : playerStats.atmosphereLabel || playerStats.dynamicWeather || 'Clear'}
                </span>
              </button>
            )}

            {onToggleMute && (
              <button
                type="button"
                onClick={() => {
                  triggerHudButtonFeedback('mute');
                  onToggleMute();
                }}
                aria-pressed={isMuted}
                aria-label={isMuted ? 'Unmute game audio' : 'Mute game audio'}
                className={`relative pointer-events-auto h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl border active:scale-95 flex items-center justify-center gap-1.5 transition-all duration-200 font-game font-bold text-xs uppercase tracking-wider whitespace-nowrap shrink-0 ${
                  hudPulseBtn === 'mute' ? 'animate-touch-press' : ''
                } ${
                  isMuted
                    ? 'hud-neon-panel-rose text-rose-100 hover:border-rose-300'
                    : 'hud-neon-panel-cyan text-cyan-200 hover:text-white hover:border-cyan-200'
                }`}
                title={isMuted ? 'Sound Muted (Tap to Unmute)' : 'Quick Mute Audio & SFX'}
              >
                {hudPulseBtn === 'mute' && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-xl border-2 border-cyan-300 animate-touch-ripple"
                  />
                )}
                {isMuted ? (
                  <VolumeX className="w-4 h-4 text-rose-400 shrink-0" />
                ) : (
                  <Volume2 className="w-4 h-4 text-cyan-300 shrink-0" />
                )}
                <span className="hidden sm:inline">{isMuted ? 'Muted' : 'SFX'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                triggerHudButtonFeedback('pause');
                onPause();
              }}
              className={`relative pointer-events-auto h-9 sm:h-10 px-2.5 sm:px-3.5 rounded-xl bg-slate-950/92 border border-cyan-400/60 hover:border-cyan-200 text-white hover:shadow-[0_0_16px_rgba(34,211,238,0.45)] active:scale-95 flex items-center justify-center gap-1.5 shadow-[0_0_12px_rgba(34,211,238,0.2)] transition-all duration-200 font-game font-bold text-xs uppercase tracking-wider whitespace-nowrap shrink-0 ${
                hudPulseBtn === 'pause' ? 'animate-touch-press' : ''
              }`}
              title="Pause Game (Esc)"
            >
              {hudPulseBtn === 'pause' && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-xl border-2 border-cyan-300 animate-touch-ripple"
                />
              )}
              <Pause className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Pause</span>
            </button>
          </div>

          {/* Compact Telemetry & Level Progress Row tucked cleanly in top-right */}
          <div className="flex flex-col items-end gap-1 pointer-events-auto">
            <div className="flex items-center gap-1.5 sm:gap-2.5 hud-neon-panel-cyan border rounded-xl px-2 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-[11px] font-cyber text-slate-200 transition-all duration-200">
              <span className="hidden sm:flex items-center gap-1 text-cyan-300 font-bold max-w-[130px] truncate hud-neon-text-cyan">
                {isEndless ? (
                  <InfinityIcon className="w-3 h-3 shrink-0 text-purple-300" />
                ) : isTutorial ? (
                  <GraduationCap className="w-3 h-3 shrink-0 text-amber-300" />
                ) : (
                  <Compass className="w-3 h-3 shrink-0" />
                )}
                {levelConfig.name}
              </span>
              <span className="text-slate-600 hidden sm:inline">·</span>
              <span>
                <strong className="text-white tabular-nums">{playerStats.distance}m</strong>
              </span>
              <span className="text-slate-600 hidden sm:inline">·</span>
              <span className="hidden sm:inline">
                <strong className="text-cyan-300 tabular-nums hud-neon-text-cyan">{playerStats.speed}m/s</strong>
              </span>
              <span className="text-slate-600">·</span>
              <span>
                <strong className="text-amber-300 tabular-nums hud-neon-text-amber">{playerStats.score}</strong>
              </span>
              {spatial8dAudio && (
                <>
                  <span className="text-slate-600 hidden md:inline">·</span>
                  <span className="hidden md:inline font-bold text-purple-300">8D</span>
                </>
              )}
              {showFPS && (
                <>
                  <span className="text-slate-600 hidden sm:inline">·</span>
                  <span className="hidden sm:inline font-mono text-emerald-300 tabular-nums">
                    {fps} FPS
                  </span>
                </>
              )}
            </div>

            {/* Sky Track Minimap Indicator (Runner Position, Checkpoints & Boss/Portal Flag) */}
            {!isEndless ? (
              <div
                aria-label={`Track minimap: ${Math.round(progressPercent)}% complete`}
                className="w-full min-w-[140px] sm:min-w-[190px] hud-neon-panel-cyan border rounded-lg px-2 py-1 transition-all duration-200"
              >
                <div className="relative h-2 bg-slate-900/95 rounded-full border border-cyan-900/80 overflow-visible flex items-center">
                  <div
                    style={{ width: `${progressPercent}%` }}
                    className="relative h-full overflow-hidden bg-gradient-to-r from-cyan-500 via-sky-300 to-emerald-300 shadow-[0_0_10px_rgba(34,211,238,0.75)] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] rounded-full"
                  >
                    <span className="animate-hud-neon-sweep pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/50 to-transparent" />
                  </div>
                  {/* Checkpoint Pins (25%, 50%, 75%) */}
                  {[25, 50, 75].map((cp) => (
                    <span
                      key={cp}
                      style={{ left: `${cp}%` }}
                      className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full border transition-all duration-200 ${
                        progressPercent >= cp
                          ? 'bg-emerald-300 border-emerald-100 shadow-[0_0_8px_rgba(52,211,153,0.95)]'
                          : 'bg-slate-700 border-slate-500'
                      }`}
                    />
                  ))}
                  {/* Destination Boss / Portal Pin (100%) */}
                  <span
                    className={`absolute right-0 top-1/2 translate-x-1/3 -translate-y-1/2 w-2.5 h-2.5 rounded-full border ${
                      isBossRush || levelConfig.theme === 'guardian_arena' || Boolean(bossState?.active)
                        ? 'bg-rose-400 border-rose-100 shadow-[0_0_10px_rgba(244,63,94,1)]'
                        : 'bg-amber-300 border-amber-100 shadow-[0_0_10px_rgba(250,204,21,1)]'
                    }`}
                  />
                  {/* Live Player Runner Indicator Dot */}
                  <span
                    style={{ left: `${Math.min(98, Math.max(2, progressPercent))}%` }}
                    className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-cyan-200 border-2 border-white shadow-[0_0_12px_rgba(34,211,238,1)] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  />
                </div>
              </div>
            ) : (
              <div
                aria-label={`Endless tier minimap: ${Math.round(((playerStats.distance % 500) / 500) * 100)}% to next tier`}
                className="w-full min-w-[140px] sm:min-w-[190px] hud-neon-panel-purple border rounded-lg px-2 py-1 transition-all duration-200"
              >
                <div className="relative h-2 bg-slate-900/95 rounded-full border border-purple-900/80 overflow-visible flex items-center">
                  <div
                    style={{ width: `${Math.min(100, ((playerStats.distance % 500) / 500) * 100)}%` }}
                    className="relative h-full overflow-hidden bg-gradient-to-r from-purple-500 via-fuchsia-400 to-cyan-300 shadow-[0_0_10px_rgba(217,70,239,0.75)] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] rounded-full"
                  >
                    <span className="animate-hud-neon-sweep pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/50 to-transparent" />
                  </div>
                  <span
                    style={{
                      left: `${Math.min(98, Math.max(2, ((playerStats.distance % 500) / 500) * 100))}%`,
                    }}
                    className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-fuchsia-200 border-2 border-white shadow-[0_0_12px_rgba(217,70,239,1)] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  />
                  <span className="absolute right-0 top-1/2 translate-x-1/3 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-amber-300 border border-amber-100 shadow-[0_0_10px_rgba(250,204,21,1)]" />
                </div>
              </div>
            )}
          </div>

          {showTierMilestone && (
            <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-amber-950/90 border border-amber-400/70 text-amber-200 font-cyber font-bold text-[10px] tracking-wider uppercase shadow-[0_0_14px_rgba(245,158,11,0.35)] whitespace-nowrap">
              <Flame className="w-3 h-3 text-amber-400 shrink-0" />
              <span>
                {playerStats.difficultyTier * 500}m · Tier +{playerStats.difficultyTier}
              </span>
            </div>
          )}

          {/* Adventure Floating Island Checkpoint Split-Time Comparison Overlay */}
          {gameState === 'running' && activeSplit && !isEndless && !isBossRush && !isTutorial && (
            <div
              key={`split-${activeSplit.id}`}
              className={`animate-quest-spring flex items-center gap-2 px-2.5 py-1 rounded-xl border text-[10px] font-cyber font-bold shadow-lg whitespace-nowrap ${
                activeSplit.deltaSec === null
                  ? 'bg-slate-950/90 border-cyan-400/70 text-cyan-200'
                  : activeSplit.deltaSec <= 0
                  ? 'bg-emerald-950/92 border-emerald-400/80 text-emerald-200'
                  : 'bg-rose-950/92 border-rose-400/80 text-rose-200'
              }`}
            >
              <Timer className="w-3 h-3 shrink-0" />
              <span>{activeSplit.checkpointLabel}</span>
              <span className="tabular-nums text-white">{activeSplit.elapsedSec.toFixed(2)}s</span>
              {activeSplit.deltaSec !== null ? (
                <span
                  className={`tabular-nums ${
                    activeSplit.deltaSec <= 0 ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {activeSplit.deltaSec <= 0
                    ? `${activeSplit.deltaSec.toFixed(2)}s`
                    : `+${activeSplit.deltaSec.toFixed(2)}s`}
                </span>
              ) : (
                <span className="text-amber-300">FIRST PACE</span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Empty bottom spacer so 3D track & TouchControls remain unobstructed */}
      <div />
      {gameState === 'running' && <AnimeSpeedOverlay playerStats={playerStats} />}
    </div>
  );
});

GameHUD.displayName = 'GameHUD';
