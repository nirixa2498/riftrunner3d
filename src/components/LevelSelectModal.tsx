/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ArrowLeft, Star, Play, Lock, CheckCircle, Infinity, Swords } from 'lucide-react';
import { GAME_LEVELS } from '../game/levels';
import { LevelProgress, GameMode } from '../types/game';

interface LevelSelectModalProps {
  progressList: LevelProgress[];
  onSelectLevel: (levelId: number) => void;
  onSelectEndless: () => void;
  onBack: () => void;
}

export const LevelSelectModal: React.FC<LevelSelectModalProps> = ({
  progressList,
  onSelectLevel,
  onSelectEndless,
  onBack,
}) => {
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
          Campaign Level Select
        </h2>

        <div className="w-20" />
      </div>

      {/* Levels Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-w-5xl mx-auto w-full py-6">
        {GAME_LEVELS.map((level) => {
          const prog = progressList.find((p) => p.levelId === level.id) || {
            unlocked: level.id === 1,
            completed: false,
            highScore: 0,
            bestTime: 999,
            stars: 0,
          };

          return (
            <div
              key={level.id}
              className={`rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                prog.unlocked
                  ? 'bg-slate-900/80 border-slate-700/80 hover:border-cyan-400 hover:shadow-lg hover:shadow-cyan-950/50'
                  : 'bg-slate-950/60 border-slate-900 opacity-60'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-cyber text-cyan-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
                    <span>Level 0{level.id}</span>
                    {(level.id === 5 || level.id === 8) && (
                      <span className="inline-flex items-center gap-1 text-rose-400">
                        · <Swords className="w-3.5 h-3.5" /> Boss
                      </span>
                    )}
                  </span>

                  {/* Stars */}
                  {prog.unlocked && (
                    <div className="flex items-center gap-1">
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`w-4 h-4 ${
                            s <= prog.stars
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>

                <h3 className="font-game font-bold text-xl text-white">
                  {level.name}
                </h3>
                <h4 className="text-xs font-cyber text-cyan-500 mb-2">
                  {level.subtitle}
                </h4>

                <p className="text-xs text-slate-400 leading-relaxed mb-4">
                  {level.description}
                </p>

                {/* Features tags */}
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {level.features.map((feat, idx) => (
                    <span
                      key={idx}
                      className="text-[10px] font-cyber px-2 py-0.5 rounded bg-slate-800/80 text-slate-300 border border-slate-700"
                    >
                      {feat}
                    </span>
                  ))}
                </div>
              </div>

              {/* Action Button & Stats */}
              <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                {prog.unlocked ? (
                  <>
                    <div className="text-[11px] font-cyber text-slate-400">
                      Best: <strong className="text-amber-400">{prog.highScore}</strong> pts
                    </div>
                    <button
                      onClick={() => onSelectLevel(level.id)}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-game font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 hover:brightness-110 active:scale-95 transition"
                    >
                      <Play className="w-3.5 h-3.5 fill-slate-950" />
                      Play Level
                    </button>
                  </>
                ) : (
                  <div className="flex items-center gap-2 text-slate-500 text-xs font-cyber">
                    <Lock className="w-4 h-4" />
                    Complete previous level to unlock
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Endless Mode Card */}
        <div className="rounded-2xl border border-purple-500/50 bg-gradient-to-br from-purple-950/40 to-slate-900/80 p-5 flex flex-col justify-between hover:border-purple-400 transition shadow-lg">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-cyber text-purple-400 font-bold uppercase tracking-wider flex items-center gap-1">
                <Infinity className="w-3.5 h-3.5" />
                Infinite Mode
              </span>
            </div>

            <h3 className="font-game font-bold text-xl text-white">
              Endless Sky Void
            </h3>
            <h4 className="text-xs font-cyber text-purple-400 mb-2">
              Procedural Infinite Run
            </h4>

            <p className="text-xs text-slate-400 leading-relaxed mb-4">
              Test your reflexes with endless floating platforms, accelerating runner speed, chaotic obstacle gauntlets, and competitive distance leaderboards.
            </p>

            <div className="flex flex-wrap gap-1.5 mb-4">
              <span className="text-[10px] font-cyber px-2 py-0.5 rounded bg-purple-950/80 text-purple-300 border border-purple-700">
                Endless Generation
              </span>
              <span className="text-[10px] font-cyber px-2 py-0.5 rounded bg-purple-950/80 text-purple-300 border border-purple-700">
                Scaling Multiplier
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-purple-900/50 flex items-center justify-between">
            <div className="text-[11px] font-cyber text-purple-300">
              High-Risk High-Reward
            </div>
            <button
              onClick={onSelectEndless}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-600 text-white font-game font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 hover:brightness-110 active:scale-95 transition"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              Launch Endless
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
