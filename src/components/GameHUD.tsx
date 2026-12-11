/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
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
} from 'lucide-react';
import { PlayerStats, LevelConfig, BossState, GameState } from '../types/game';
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
  onPause: () => void;
  onCycleAtmosphere?: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  gameState,
  countdownValue,
  playerStats,
  levelConfig,
  bossState,
  fps,
  showFPS,
  spatial8dAudio = true,
  onPause,
  onCycleAtmosphere,
}) => {
  const hpPercent = Math.max(0, Math.min(100, (playerStats.currentHealth / playerStats.maxHealth) * 100));
  const energyPercent = Math.max(0, Math.min(100, (playerStats.currentEnergy / playerStats.maxEnergy) * 100));
  const isEndless = levelConfig.id === 99;
  const isTutorial = levelConfig.id === 0;
  const progressPercent = isEndless
    ? Math.floor(((playerStats.distance % 500) / 500) * 100)
    : Math.min(100, Math.floor((playerStats.distance / levelConfig.trackLength) * 100));

  const showTierMilestone =
    gameState === 'running' &&
    !isTutorial &&
    playerStats.difficultyTier > 0 &&
    playerStats.distance % 500 < 35;

  const streakBonusPct = Math.round(((playerStats.streakScoreMultiplier || 1) - 1) * 100);
  const orbMult = Math.max(2, playerStats.scoreMultiplierValue || 2);

  return (
    <div className="fixed inset-0 pointer-events-none select-none z-30 flex flex-col justify-between pt-[max(0.65rem,env(safe-area-inset-top))] pb-[max(0.65rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))]">
      {/* Subtle lightning flash vignette overlay during Thunderstorm */}
      {playerStats.lightningFlash && gameState === 'running' && (
        <div className="fixed inset-0 bg-cyan-100/20 pointer-events-none transition-opacity duration-75 z-10" />
      )}

      {/* --- Non-Obstructive Top-Center Countdown Indicator --- */}
      {gameState === 'countdown' && (
        <div className="absolute top-16 sm:top-20 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none z-30">
          <span
            className={`font-game font-black text-4xl sm:text-6xl drop-shadow-[0_0_25px_rgba(56,189,248,0.85)] tracking-wider ${
              countdownValue === 0
                ? 'text-amber-300 scale-110 transition-transform'
                : 'text-cyan-300'
            }`}
          >
            {countdownValue > 0 ? countdownValue : 'GO!'}
          </span>
        </div>
      )}

      {/* --- Interactive Tutorial Top Edge Prompt Card --- */}
      {gameState === 'running' && isTutorial && playerStats.tutorialHint && (
        <div className="absolute top-[max(4.4rem,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-30 pointer-events-none max-w-xs sm:max-w-md w-[88%]">
          <div className="rounded-xl bg-slate-950/80 border border-cyan-400/75 px-3 py-1.5 shadow-[0_0_20px_rgba(56,189,248,0.3)] text-center">
            <div className="flex items-center justify-center gap-1.5 text-[10px] font-cyber font-bold text-cyan-300 uppercase tracking-wider">
              <GraduationCap className="w-3 h-3 text-amber-300" />
              <span>
                Tutorial {playerStats.tutorialStep || 1}/{playerStats.tutorialTotalSteps || 5}
              </span>
            </div>
            <p className="text-[11px] sm:text-xs font-game font-bold text-white mt-0.5 leading-snug">
              {playerStats.tutorialHint}
            </p>
          </div>
        </div>
      )}

      {/* --- 500m Difficulty Tier Escalation Banner (slim top-edge pill) --- */}
      {showTierMilestone && (
        <div className="absolute top-[max(4.6rem,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-30 pointer-events-none">
          <div className="flex items-center gap-1.5 px-3 py-0.5 rounded-xl bg-amber-950/90 border border-amber-400/70 text-amber-200 font-cyber font-bold text-[10px] tracking-wider uppercase shadow-[0_0_16px_rgba(245,158,11,0.4)]">
            <Flame className="w-3 h-3 text-amber-400" />
            <span>
              {playerStats.difficultyTier * 500}m · Speed Tier +{playerStats.difficultyTier}
            </span>
          </div>
        </div>
      )}

      {/* --- Top Perimeter Bar --- */}
      <div className="flex items-start justify-between gap-2 sm:gap-4 w-full">
        {/* Left: Health, Energy, Combo Meter & Active Power-Ups */}
        <div className="flex flex-col items-start gap-2">
          <div className="pointer-events-auto flex items-center gap-2 sm:gap-3 bg-slate-950/85 border border-slate-800/90 rounded-2xl p-2 sm:p-2.5 shadow-xl backdrop-blur-none">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-cyan-400 via-sky-500 to-blue-700 flex items-center justify-center border border-cyan-200 shadow-md shadow-cyan-500/40 shrink-0">
              <Shield className="w-4 h-4 sm:w-5 sm:h-5 text-slate-950" />
            </div>

            <div className="flex flex-col gap-1 w-24 sm:w-36">
              <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-cyber font-bold">
                <span className="flex items-center gap-1 text-rose-400">
                  <Heart className="w-3 h-3 fill-rose-500 text-rose-500" />
                  HP
                </span>
                <span className="text-slate-200 tabular-nums">
                  {Math.ceil(playerStats.currentHealth)}/{playerStats.maxHealth}
                </span>
              </div>
              <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-rose-950/80 shadow-[0_0_10px_rgba(244,63,94,0.3)]">
                <div
                  style={{ width: `${hpPercent}%` }}
                  className={`h-full transition-all duration-150 rounded-full ${
                    hpPercent > 50
                      ? 'bg-gradient-to-r from-emerald-500 to-emerald-300'
                      : hpPercent > 25
                      ? 'bg-gradient-to-r from-amber-500 to-yellow-300'
                      : 'bg-gradient-to-r from-rose-600 to-rose-400'
                  }`}
                />
              </div>

              <div className="flex items-center justify-between text-[9px] sm:text-[10px] font-cyber font-bold mt-0.5">
                <span className="flex items-center gap-1 text-cyan-400">
                  <Zap className="w-2.5 h-2.5 fill-cyan-400 text-cyan-400" />
                  DASH
                </span>
                <span className="text-cyan-300 tabular-nums">
                  {Math.floor(playerStats.currentEnergy)}%
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden border border-cyan-950/80">
                <div
                  style={{ width: `${energyPercent}%` }}
                  className="h-full bg-gradient-to-r from-cyan-500 to-sky-300 transition-all duration-100 rounded-full"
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

          {/* Active Power-Up, 2x-5x Rift Orb Multiplier, Streak Bonus & Sky Fever Indicators */}
          {(playerStats.hasShield ||
            playerStats.magnetTimer > 0 ||
            playerStats.scoreMultiplierTimer > 0 ||
            playerStats.feverTimer > 0 ||
            streakBonusPct > 0) && (
            <div className="flex flex-wrap items-center gap-1.5 max-w-[240px] sm:max-w-[330px]">
              {playerStats.scoreMultiplierTimer > 0 && (
                <div className="flex flex-col gap-0.5 px-2.5 py-1 rounded-xl bg-gradient-to-r from-amber-950/95 to-yellow-950/90 border border-amber-400 text-amber-200 text-[10px] font-cyber font-bold uppercase shadow-[0_0_14px_rgba(251,191,36,0.45)] min-w-[108px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-amber-300" />
                      {orbMult}X RIFT ORB
                    </span>
                    <span className="tabular-nums text-amber-300">
                      {playerStats.scoreMultiplierTimer.toFixed(1)}s
                    </span>
                  </div>
                  <div className="w-full h-1 rounded-full bg-slate-900 overflow-hidden">
                    <div
                      style={{
                        width: `${Math.min(
                          100,
                          (playerStats.scoreMultiplierTimer /
                            Math.max(1, playerStats.scoreMultiplierMaxTime)) *
                            100
                        )}%`,
                      }}
                      className="h-full bg-gradient-to-r from-amber-300 to-orange-400 rounded-full"
                    />
                  </div>
                </div>
              )}

              {playerStats.feverTimer > 0 && (
                <div className="flex flex-col gap-0.5 px-2.5 py-1 rounded-xl bg-gradient-to-r from-rose-950/95 to-amber-950/95 border border-amber-400/80 text-amber-200 text-[10px] font-cyber font-bold uppercase shadow-[0_0_14px_rgba(251,191,36,0.45)] min-w-[104px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1">
                      <Flame className="w-3 h-3 text-amber-400" />
                      FEVER 2X
                    </span>
                    <span className="tabular-nums text-amber-300">
                      {playerStats.feverTimer.toFixed(1)}s
                    </span>
                  </div>
                  <div className="w-full h-1 rounded-full bg-slate-900 overflow-hidden">
                    <div
                      style={{
                        width: `${Math.min(
                          100,
                          (playerStats.feverTimer / Math.max(1, playerStats.feverMaxTime)) * 100
                        )}%`,
                      }}
                      className="h-full bg-gradient-to-r from-amber-400 to-rose-400 rounded-full"
                    />
                  </div>
                </div>
              )}

              {playerStats.hasShield && (
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-950/90 border border-emerald-400/60 text-emerald-200 text-[10px] font-cyber font-bold uppercase shadow-md">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Shield</span>
                </div>
              )}

              {playerStats.magnetTimer > 0 && (
                <div className="flex flex-col gap-0.5 px-2.5 py-1 rounded-xl bg-fuchsia-950/90 border border-fuchsia-400/60 text-fuchsia-200 text-[10px] font-cyber font-bold uppercase shadow-md min-w-[92px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1">
                      <Magnet className="w-3 h-3 text-fuchsia-400" />
                      Magnet
                    </span>
                    <span className="tabular-nums text-fuchsia-300">
                      {playerStats.magnetTimer.toFixed(1)}s
                    </span>
                  </div>
                  <div className="w-full h-1 rounded-full bg-slate-900 overflow-hidden">
                    <div
                      style={{
                        width: `${Math.min(
                          100,
                          (playerStats.magnetTimer / Math.max(1, playerStats.magnetMaxTime)) * 100
                        )}%`,
                      }}
                      className="h-full bg-fuchsia-400 rounded-full"
                    />
                  </div>
                </div>
              )}

              {streakBonusPct > 0 && (
                <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-slate-950/90 border border-amber-500/50 text-amber-300 text-[10px] font-cyber font-bold uppercase">
                  <Flame className="w-3 h-3 text-amber-400" />
                  <span>+{streakBonusPct}% Streak</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Center: Boss Health Bar OR Compact Level Progress, Distance & Dynamic Weather */}
        {bossState && bossState.active ? (
          <div className="pointer-events-auto flex flex-col items-center bg-slate-950/90 border border-rose-500/60 rounded-2xl px-3.5 py-2 shadow-2xl max-w-[200px] sm:max-w-md w-full">
            <div className="flex items-center justify-between w-full text-[11px] font-cyber font-bold text-rose-300">
              <span className="flex items-center gap-1.5 truncate">
                <Swords className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                {bossState.name}
              </span>
              <span className="tabular-nums font-mono text-white">
                {bossState.currentHealth}/{bossState.maxHealth}
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden border border-rose-900 mt-1">
              <div
                style={{ width: `${Math.max(0, (bossState.currentHealth / bossState.maxHealth) * 100)}%` }}
                className="h-full bg-gradient-to-r from-rose-600 via-red-500 to-amber-500 transition-all duration-150 rounded-full"
              />
            </div>
            {bossState.isStunned && (
              <span className="text-[9px] uppercase font-bold text-amber-300 mt-1">
                Core Exposed · Strike Now!
              </span>
            )}
          </div>
        ) : (
          <div className="pointer-events-auto flex flex-col items-center bg-slate-950/85 border border-slate-800 rounded-2xl px-3 sm:px-4 py-1.5 shadow-xl min-w-[125px] sm:min-w-[220px]">
            <div className="flex items-center justify-between w-full text-[10px] sm:text-[11px] font-cyber font-bold text-slate-300 mb-1 gap-2">
              <span className="flex items-center gap-1 text-cyan-400 truncate max-w-[85px] sm:max-w-[145px]">
                {isEndless ? (
                  <InfinityIcon className="w-3 h-3 shrink-0 text-purple-400" />
                ) : isTutorial ? (
                  <GraduationCap className="w-3 h-3 shrink-0 text-amber-300" />
                ) : (
                  <Compass className="w-3 h-3 shrink-0" />
                )}
                {levelConfig.name}
              </span>
              <span className="tabular-nums font-mono text-cyan-300 shrink-0">
                {isEndless ? `${playerStats.distance}m` : `${progressPercent}%`}
              </span>
            </div>
            <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-700/80">
              <div
                style={{ width: `${progressPercent}%` }}
                className={`h-full transition-all duration-200 rounded-full ${
                  isEndless
                    ? 'bg-gradient-to-r from-purple-500 via-fuchsia-400 to-cyan-400'
                    : 'bg-gradient-to-r from-cyan-500 via-sky-400 to-emerald-400'
                }`}
              />
            </div>
            {!isTutorial && (
              <button
                type="button"
                onClick={onCycleAtmosphere}
                className="mt-1 flex items-center justify-center gap-1.5 w-full text-[10px] font-cyber font-bold text-slate-300 hover:text-white active:scale-95 transition"
                title="Cycle Weather & Atmosphere"
              >
                {playerStats.weatherType === 'rain' || playerStats.dynamicWeather === 'Thunderstorm' ? (
                  <CloudRain className="w-3 h-3 text-sky-400 shrink-0" />
                ) : playerStats.weatherType === 'snow' ? (
                  <Snowflake className="w-3 h-3 text-teal-300 shrink-0" />
                ) : playerStats.weatherType === 'embers' || playerStats.dynamicWeather === 'Golden Hour' ? (
                  <Flame className="w-3 h-3 text-orange-400 shrink-0" />
                ) : playerStats.atmosphereLabel?.includes('Night') ? (
                  <Moon className="w-3 h-3 text-indigo-300 shrink-0" />
                ) : (
                  <Sun className="w-3 h-3 text-amber-300 shrink-0" />
                )}
                <span className="truncate">
                  {playerStats.atmosphereLabel || playerStats.dynamicWeather || 'Clear Sky'}
                </span>
              </button>
            )}
          </div>
        )}

        {/* Right: Currencies, Score/Dist/Speed & Functional Pause Button */}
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

            <button
              type="button"
              onClick={onPause}
              className="pointer-events-auto h-10 px-2.5 sm:px-3.5 rounded-xl bg-slate-950/90 border border-slate-600 text-slate-100 hover:text-white hover:border-cyan-400 active:scale-95 flex items-center justify-center gap-1.5 shadow-xl transition font-game font-bold text-xs uppercase tracking-wider whitespace-nowrap shrink-0"
              title="Pause Game (Esc)"
            >
              <Pause className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Pause</span>
            </button>
          </div>

          {/* Compact Telemetry Row tucked cleanly in top-right */}
          <div className="flex items-center gap-2 sm:gap-2.5 bg-slate-950/88 border border-slate-700/80 rounded-xl px-2.5 py-1 text-[10px] sm:text-[11px] font-cyber text-slate-300 shadow">
            <span>
              DIST <strong className="text-white tabular-nums">{playerStats.distance}m</strong>
            </span>
            <span className="text-slate-600">·</span>
            <span>
              <strong className="text-cyan-300 tabular-nums">{playerStats.speed}m/s</strong>
            </span>
            <span className="text-slate-600">·</span>
            <span>
              SCORE <strong className="text-amber-300 tabular-nums">{playerStats.score}</strong>
            </span>
            {spatial8dAudio && (
              <>
                <span className="text-slate-600 hidden sm:inline">·</span>
                <span className="hidden sm:inline font-bold text-purple-300">8D</span>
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
        </div>
      </div>

      {/* Empty bottom spacer so 3D track & TouchControls remain unobstructed */}
      <div />
    </div>
  );
};
