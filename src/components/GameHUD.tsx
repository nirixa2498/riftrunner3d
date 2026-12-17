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
} from 'lucide-react';
import { PlayerStats, LevelConfig, BossState, GameState, SplitTimeSnapshot } from '../types/game';
import { BOSS_RUSH_LEVEL_ID, ENDLESS_LEVEL_ID } from '../game/levels';
import { soundManager } from '../game/audio';
import { vibrationManager } from '../game/vibration';
import { ComboMeter } from './ComboMeter';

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
}) => {
  const hpPercent = Math.max(0, Math.min(100, (playerStats.currentHealth / playerStats.maxHealth) * 100));
  const energyPercent = Math.max(0, Math.min(100, (playerStats.currentEnergy / playerStats.maxEnergy) * 100));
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
        <div className="fixed bottom-[max(0.35rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-30 pointer-events-none max-w-[230px] sm:max-w-md w-[54%] sm:w-[70%]">
          <div className="rounded-xl bg-slate-950/88 border border-cyan-400/75 px-2.5 sm:px-3 py-1 [@media(max-height:460px)]:py-0.5 shadow-[0_0_20px_rgba(56,189,248,0.3)] text-center">
            <div className="flex items-center justify-center gap-1.5 text-[9px] sm:text-[10px] font-cyber font-bold text-cyan-300 uppercase tracking-wider">
              <GraduationCap className="w-3 h-3 text-amber-300" />
              <span>
                Tutorial {playerStats.tutorialStep || 1}/{playerStats.tutorialTotalSteps || 5}
              </span>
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
          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-3 bg-slate-950/85 border border-slate-800/90 rounded-xl sm:rounded-2xl p-1.5 [@media(max-height:460px)]:p-1 sm:p-2.5 shadow-xl backdrop-blur-none">
            <div className="w-7 h-7 [@media(max-height:460px)]:w-6 [@media(max-height:460px)]:h-6 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-gradient-to-br from-cyan-400 via-sky-500 to-blue-700 flex items-center justify-center border border-cyan-200 shadow-md shadow-cyan-500/40 shrink-0">
              <Shield className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-slate-950" />
            </div>

            <div className="flex flex-col gap-0.5 sm:gap-1 w-20 [@media(max-height:460px)]:w-18 sm:w-36">
              <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-cyber font-bold">
                <span
                  className={`flex items-center gap-1 ${
                    isLowHp ? 'text-rose-300 animate-pulse' : 'text-rose-400'
                  }`}
                >
                  <Heart className="w-3 h-3 fill-rose-500 text-rose-500" />
                  HP
                </span>
                <span className={`tabular-nums ${isLowHp ? 'text-rose-200 animate-pulse' : 'text-slate-200'}`}>
                  {Math.ceil(playerStats.currentHealth)}/{playerStats.maxHealth}
                </span>
              </div>
              <div
                className={`w-full h-2 bg-slate-900 rounded-full overflow-hidden border transition-shadow ${
                  isLowHp
                    ? 'border-rose-400 animate-hud-low-hp'
                    : 'border-rose-950/80 shadow-[0_0_10px_rgba(244,63,94,0.3)]'
                }`}
              >
                <div
                  style={{ width: `${hpPercent}%` }}
                  className={`h-full transition-all duration-150 rounded-full ${
                    hpPercent > 50
                      ? 'bg-gradient-to-r from-emerald-500 to-emerald-300'
                      : !isLowHp
                      ? 'bg-gradient-to-r from-amber-500 to-yellow-300'
                      : 'bg-gradient-to-r from-rose-600 via-rose-400 to-amber-300 animate-pulse'
                  }`}
                />
              </div>

              <div className="flex items-center justify-between text-[9px] sm:text-[10px] font-cyber font-bold mt-0.5">
                <span
                  className={`flex items-center gap-1 ${
                    isLowEnergy ? 'text-cyan-200 animate-pulse' : 'text-cyan-400'
                  }`}
                >
                  <Zap className="w-2.5 h-2.5 fill-cyan-400 text-cyan-400" />
                  DASH
                </span>
                <span className={`tabular-nums ${isLowEnergy ? 'text-cyan-200 animate-pulse' : 'text-cyan-300'}`}>
                  {Math.floor(playerStats.currentEnergy)}%
                </span>
              </div>
              <div
                className={`w-full h-1.5 bg-slate-900 rounded-full overflow-hidden border transition-shadow ${
                  isLowEnergy
                    ? 'border-cyan-300 animate-hud-low-dash'
                    : 'border-cyan-950/80'
                }`}
              >
                <div
                  style={{ width: `${energyPercent}%` }}
                  className={`h-full transition-all duration-100 rounded-full ${
                    isLowEnergy
                      ? 'bg-gradient-to-r from-cyan-400 via-sky-300 to-white animate-pulse'
                      : 'bg-gradient-to-r from-cyan-500 to-sky-300'
                  }`}
                />
              </div>
            </div>
          </div>

          <ComboMeter
            comboCount={playerStats.comboCount}
            comboMultiplier={playerStats.comboMultiplier}
            comboTimer={playerStats.comboTimer}
            comboMaxTime={playerStats.comboMaxTime}
          />

          {/* Combo Milestone & Near-Miss Toasts kept compact in Top-Left Perimeter */}
          {gameState === 'running' && (activeMilestone || activeNearMiss) && (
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
            </div>
          )}

          {/* Active Power-Up, 2x-5x Rift Orb Multiplier, Shield & Sky Fever Circular Countdown Rings */}
          {(playerStats.hasShield ||
            playerStats.magnetTimer > 0 ||
            playerStats.scoreMultiplierTimer > 0 ||
            playerStats.feverTimer > 0 ||
            streakBonusPct > 0) && (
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
            </div>
          )}
        </div>

        {/* Center Spacer inside flex bar; Boss Bar sits in a non-colliding top-edge dock */}
        <div className="flex-1 pointer-events-none" />

        {bossState && bossState.active && (
          <div className="fixed top-[max(3.1rem,calc(env(safe-area-inset-top)+2.7rem))] sm:top-[max(0.45rem,env(safe-area-inset-top))] [@media(max-height:460px)]:top-[max(0.4rem,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-30 pointer-events-auto flex flex-col items-center bg-slate-950/92 border border-rose-500/70 sm:border-2 rounded-xl sm:rounded-2xl px-2 sm:px-3 py-1 shadow-2xl w-[min(74vw,15rem)] sm:w-[19rem] [@media(max-height:460px)]:w-[15rem]">
            <div className="flex items-center justify-between w-full gap-2 text-[10px] sm:text-[11px] font-cyber font-bold text-rose-300">
              <span className="flex items-center gap-1.5 truncate">
                <Swords className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                {bossState.name}
              </span>
              <span className="tabular-nums font-mono text-white shrink-0">
                {bossState.currentHealth}/{bossState.maxHealth}
              </span>
            </div>
            <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-rose-900 mt-1">
              <div
                style={{ width: `${Math.max(0, (bossState.currentHealth / bossState.maxHealth) * 100)}%` }}
                className={`h-full transition-all duration-150 rounded-full ${
                  bossState.phase >= 3
                    ? 'bg-gradient-to-r from-fuchsia-500 via-rose-500 to-amber-400'
                    : bossState.phase === 2
                    ? 'bg-gradient-to-r from-orange-500 via-red-500 to-amber-400'
                    : 'bg-gradient-to-r from-rose-600 via-red-500 to-amber-500'
                }`}
              />
            </div>
            <div className="flex items-center justify-between w-full gap-2 mt-0.5 text-[9px] font-cyber font-bold uppercase tracking-wider">
              <span
                className={
                  (bossState.counterOrbsActive || 0) > 0
                    ? 'text-emerald-300 animate-pulse'
                    : bossState.isStunned
                    ? 'text-amber-300 animate-pulse'
                    : bossState.phase >= 3
                    ? 'text-fuchsia-300'
                    : 'text-cyan-300'
                }
              >
                {(bossState.counterOrbsActive || 0) > 0
                  ? '⚡ COUNTER ORB · SLASH TO PARRY!'
                  : bossState.attackPatternLabel || `Phase ${bossState.phase}/${bossState.maxPhases || 3}`}
              </span>
              <span className="text-slate-300 tabular-nums shrink-0">
                {isBossRush
                  ? `Slain: ${playerStats.bossesDefeated || 0}`
                  : `P${bossState.phase}/${bossState.maxPhases || 3}`}
              </span>
            </div>
          </div>
        )}

        {/* Right: Currencies, Weather, Audio, Pause & Telemetry */}
        <div className="flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-2 sm:gap-2.5">
            <div className="pointer-events-auto flex items-center gap-2 sm:gap-3 bg-slate-950/90 border border-slate-700/85 rounded-xl px-2.5 sm:px-3 py-1.5 shadow-xl">
              <div className="flex items-center gap-1 text-amber-300 font-cyber font-bold text-xs sm:text-sm">
                <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="tabular-nums text-white">{playerStats.coins}</span>
              </div>

              <div className="h-3.5 w-[1px] bg-slate-700" />

              <div className="flex items-center gap-1 text-cyan-300 font-cyber font-bold text-xs sm:text-sm">
                <Gem className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span className="tabular-nums text-white">{playerStats.crystals}</span>
              </div>
            </div>

            {!isTutorial && (
              <button
                type="button"
                onClick={() => {
                  triggerHudButtonFeedback('atmo');
                  onCycleAtmosphere?.();
                }}
                className={`relative pointer-events-auto h-10 px-2 sm:px-2.5 rounded-xl bg-slate-950/90 border border-slate-700/85 hover:border-cyan-400 text-slate-300 hover:text-white active:scale-95 flex items-center justify-center gap-1.5 shadow-xl transition font-game font-bold text-xs shrink-0 ${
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
                {playerStats.weatherType === 'nebula' || playerStats.dynamicWeather === 'Neon Nebula' ? (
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
                <span className="hidden xl:inline text-[10px] uppercase font-cyber truncate max-w-[95px]">
                  {playerStats.atmosphereLabel || playerStats.dynamicWeather || 'Clear'}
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
                className={`relative pointer-events-auto h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl border active:scale-95 flex items-center justify-center gap-1.5 shadow-xl transition font-game font-bold text-xs uppercase tracking-wider whitespace-nowrap shrink-0 ${
                  hudPulseBtn === 'mute' ? 'animate-touch-press' : ''
                } ${
                  isMuted
                    ? 'bg-rose-950/95 border-rose-400/85 text-rose-200 hover:border-rose-300 shadow-rose-500/25'
                    : 'bg-slate-950/92 border-cyan-500/70 text-cyan-200 hover:text-white hover:border-cyan-300 shadow-cyan-500/20'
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
              className={`relative pointer-events-auto h-9 sm:h-10 px-2.5 sm:px-3.5 rounded-xl bg-slate-950/90 border border-slate-600 text-slate-100 hover:text-white hover:border-cyan-400 active:scale-95 flex items-center justify-center gap-1.5 shadow-xl transition font-game font-bold text-xs uppercase tracking-wider whitespace-nowrap shrink-0 ${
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
            <div className="flex items-center gap-1.5 sm:gap-2.5 bg-slate-950/88 border border-slate-700/80 rounded-xl px-2 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-[11px] font-cyber text-slate-300 shadow">
              <span className="hidden sm:flex items-center gap-1 text-cyan-400 font-bold max-w-[130px] truncate">
                {isEndless ? (
                  <InfinityIcon className="w-3 h-3 shrink-0 text-purple-400" />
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
                <strong className="text-cyan-300 tabular-nums">{playerStats.speed}m/s</strong>
              </span>
              <span className="text-slate-600">·</span>
              <span>
                <strong className="text-amber-300 tabular-nums">{playerStats.score}</strong>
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
                  <span className="hidden sm:inline font-mono text-emerald-400 tabular-nums">
                    {fps} FPS
                  </span>
                </>
              )}
            </div>

            {/* Sky Track Minimap Indicator (Runner Position, Checkpoints & Boss/Portal Flag) */}
            {!isEndless ? (
              <div
                aria-label={`Track minimap: ${Math.round(progressPercent)}% complete`}
                className="w-full min-w-[140px] sm:min-w-[190px] bg-slate-950/90 border border-slate-700/80 rounded-lg px-2 py-1 shadow"
              >
                <div className="relative h-2 bg-slate-900 rounded-full border border-slate-800 overflow-visible flex items-center">
                  <div
                    style={{ width: `${progressPercent}%` }}
                    className="h-full bg-gradient-to-r from-cyan-500 via-sky-400 to-emerald-400 transition-all duration-200 rounded-full"
                  />
                  {/* Checkpoint Pins (25%, 50%, 75%) */}
                  {[25, 50, 75].map((cp) => (
                    <span
                      key={cp}
                      style={{ left: `${cp}%` }}
                      className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full border ${
                        progressPercent >= cp
                          ? 'bg-emerald-300 border-emerald-100 shadow-[0_0_6px_rgba(52,211,153,0.9)]'
                          : 'bg-slate-700 border-slate-500'
                      }`}
                    />
                  ))}
                  {/* Destination Boss / Portal Pin (100%) */}
                  <span
                    className={`absolute right-0 top-1/2 translate-x-1/3 -translate-y-1/2 w-2.5 h-2.5 rounded-full border ${
                      isBossRush || levelConfig.theme === 'guardian_arena' || Boolean(bossState?.active)
                        ? 'bg-rose-500 border-rose-200 shadow-[0_0_8px_rgba(244,63,94,0.95)]'
                        : 'bg-amber-400 border-amber-100 shadow-[0_0_8px_rgba(250,204,21,0.95)]'
                    }`}
                  />
                  {/* Live Player Runner Indicator Dot */}
                  <span
                    style={{ left: `${Math.min(98, Math.max(2, progressPercent))}%` }}
                    className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-cyan-300 border-2 border-white shadow-[0_0_10px_rgba(34,211,238,1)] transition-all duration-200"
                  />
                </div>
              </div>
            ) : (
              <div
                aria-label={`Endless tier minimap: ${Math.round(((playerStats.distance % 500) / 500) * 100)}% to next tier`}
                className="w-full min-w-[140px] sm:min-w-[190px] bg-slate-950/90 border border-purple-700/60 rounded-lg px-2 py-1 shadow"
              >
                <div className="relative h-2 bg-slate-900 rounded-full border border-slate-800 overflow-visible flex items-center">
                  <div
                    style={{ width: `${Math.min(100, ((playerStats.distance % 500) / 500) * 100)}%` }}
                    className="h-full bg-gradient-to-r from-purple-500 via-fuchsia-400 to-cyan-400 transition-all duration-200 rounded-full"
                  />
                  <span
                    style={{
                      left: `${Math.min(98, Math.max(2, ((playerStats.distance % 500) / 500) * 100))}%`,
                    }}
                    className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-fuchsia-300 border-2 border-white shadow-[0_0_10px_rgba(217,70,239,0.95)] transition-all duration-200"
                  />
                  <span className="absolute right-0 top-1/2 translate-x-1/3 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-amber-400 border border-amber-100 shadow-[0_0_8px_rgba(250,204,21,0.95)]" />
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
    </div>
  );
});

GameHUD.displayName = 'GameHUD';
