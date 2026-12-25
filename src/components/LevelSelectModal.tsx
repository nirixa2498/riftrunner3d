/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Star,
  Play,
  Lock,
  CheckCircle,
  Infinity as InfinityIcon,
  Swords,
  ChevronLeft,
  ChevronRight,
  Compass,
  Search,
  Crown,
} from 'lucide-react';
import {
  TOTAL_CAMPAIGN_LEVELS,
  DIFFICULTY_MODES,
  getDifficultyTuning,
  getLevelDifficultyTier,
  getLevelsPage,
  isBossLevel,
} from '../game/levels';
import { getLevelProgressEntry, getTotalStarsEarned } from '../game/storage';
import { NativeAdPayload } from '../game/admob';
import { NativeAdCard } from './NativeAdCard';
import { DifficultyMode, LevelProgress } from '../types/game';

interface LevelSelectModalProps {
  progressList: LevelProgress[];
  highestUnlockedLevel: number;
  difficulty?: DifficultyMode;
  onChangeDifficulty?: (difficulty: DifficultyMode) => void;
  onSelectLevel: (levelId: number) => void;
  onSelectEndless: () => void;
  onSelectBossRush?: () => void;
  onSelectEliteBoss?: () => void;
  onBack: () => void;
  onNativeFallbackAction?: (action?: NativeAdPayload['fallbackAction']) => void;
}

const PAGE_SIZE = 20;
const TOTAL_PAGES = Math.ceil(TOTAL_CAMPAIGN_LEVELS / PAGE_SIZE);
const MILESTONE_LEVELS = [1, 100, 250, 500, 750, 1000];

export const LevelSelectModal: React.FC<LevelSelectModalProps> = ({
  progressList,
  highestUnlockedLevel,
  difficulty = 'medium',
  onChangeDifficulty,
  onSelectLevel,
  onSelectEndless,
  onSelectBossRush,
  onSelectEliteBoss,
  onBack,
  onNativeFallbackAction,
}) => {
  const activeDiffTuning = getDifficultyTuning(difficulty);
  const safeHighestUnlocked = Math.max(1, Math.min(TOTAL_CAMPAIGN_LEVELS, highestUnlockedLevel));
  const initialPage = Math.max(1, Math.min(TOTAL_PAGES, Math.ceil(safeHighestUnlocked / PAGE_SIZE)));

  const [currentPage, setCurrentPage] = useState<number>(initialPage);
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | 'easy' | 'hard'>('all');
  const [jumpInput, setJumpInput] = useState<string>('');
  const [highlightedLevelId, setHighlightedLevelId] = useState<number>(safeHighestUnlocked);

  const levelsOnPage = useMemo(() => getLevelsPage(currentPage, PAGE_SIZE), [currentPage]);
  const displayedLevels = useMemo(() => {
    if (difficultyFilter === 'easy') {
      return levelsOnPage.filter((l) => l.id >= 1 && l.id <= 5);
    }
    if (difficultyFilter === 'hard') {
      return levelsOnPage.filter((l) => l.id >= 6);
    }
    return levelsOnPage;
  }, [difficultyFilter, levelsOnPage]);
  const totalStars = useMemo(() => getTotalStarsEarned(progressList), [progressList]);

  const startStage = (currentPage - 1) * PAGE_SIZE + 1;
  const endStage = Math.min(TOTAL_CAMPAIGN_LEVELS, currentPage * PAGE_SIZE);

  const jumpToLevel = (targetId: number) => {
    const clamped = Math.max(1, Math.min(TOTAL_CAMPAIGN_LEVELS, Math.floor(targetId)));
    const targetPage = Math.ceil(clamped / PAGE_SIZE);
    setCurrentPage(targetPage);
    setHighlightedLevelId(clamped);
    if (difficultyFilter === 'easy' && clamped > 5) {
      setDifficultyFilter('all');
    } else if (difficultyFilter === 'hard' && clamped < 6) {
      setDifficultyFilter('all');
    }
  };

  const handleSelectDifficultyFilter = (next: 'all' | 'easy' | 'hard') => {
    setDifficultyFilter(next);
    if (next === 'easy') {
      setCurrentPage(1);
      setHighlightedLevelId(1);
    } else if (next === 'hard' && currentPage === 1) {
      setHighlightedLevelId(6);
    }
  };

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number.parseInt(jumpInput.trim(), 10);
    if (!Number.isFinite(parsed)) return;
    jumpToLevel(parsed);
    setJumpInput('');
  };

  // Sliding window of up to 5 numeric page buttons
  const pageButtons = useMemo(() => {
    const maxButtons = 5;
    let start = Math.max(1, currentPage - 2);
    const end = Math.min(TOTAL_PAGES, start + maxButtons - 1);
    start = Math.max(1, end - maxButtons + 1);
    const pages: number[] = [];
    for (let p = start; p <= end; p++) {
      pages.push(p);
    }
    return pages;
  }, [currentPage]);

  return (
    <div className="cartoon-pro-max absolute inset-0 z-40 bg-slate-950/94 backdrop-blur-none flex flex-col p-3.5 sm:p-6 overflow-y-auto select-none pointer-events-auto">
      <div className="max-w-6xl mx-auto w-full flex flex-col gap-3.5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-slate-800">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 hover:text-white hover:border-cyan-400 active:scale-95 text-xs sm:text-sm font-cyber font-semibold transition whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Back</span>
          </button>

          <div className="text-center">
            <h2 className="font-game font-extrabold text-xl sm:text-3xl tracking-wider uppercase text-cyan-300 leading-tight">
              1,050+ Campaign Levels
            </h2>
            <p className="text-[11px] sm:text-xs font-cyber text-slate-300 mt-0.5 tabular-nums">
              Unlocked <strong className="text-cyan-300">{safeHighestUnlocked}</strong> / {TOTAL_CAMPAIGN_LEVELS}
              <span className="mx-2 text-slate-600">·</span>
              Stars <strong className="text-amber-300">{totalStars}</strong> / {TOTAL_CAMPAIGN_LEVELS * 3}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
            {onSelectEliteBoss && (
              <button
                type="button"
                onClick={onSelectEliteBoss}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-indigo-600 border border-fuchsia-300/75 text-white font-game font-bold text-xs sm:text-sm uppercase tracking-wider hover:brightness-110 active:scale-95 transition shadow-lg whitespace-nowrap shrink-0"
              >
                <Crown className="w-4 h-4 text-amber-200 shrink-0" />
                <span>Elite Boss</span>
              </button>
            )}

            {onSelectBossRush && (
              <button
                type="button"
                onClick={onSelectBossRush}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 border border-rose-400/70 text-white font-game font-bold text-xs sm:text-sm uppercase tracking-wider hover:brightness-110 active:scale-95 transition shadow-lg whitespace-nowrap shrink-0"
              >
                <Swords className="w-4 h-4 shrink-0" />
                <span>Boss Rush</span>
              </button>
            )}

            <button
              type="button"
              onClick={onSelectEndless}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 border border-purple-400/70 text-white font-game font-bold text-xs sm:text-sm uppercase tracking-wider hover:brightness-110 active:scale-95 transition shadow-lg whitespace-nowrap shrink-0"
            >
              <InfinityIcon className="w-4 h-4 shrink-0" />
              <span>Endless Sky Void</span>
            </button>
          </div>
        </div>

        {/* Difficulty Mode Filters & 1-Tap Easy/Hard Launch */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 bg-slate-900/90 border border-slate-800 rounded-2xl p-2.5 sm:p-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleSelectDifficultyFilter('all')}
              className={`px-3 py-1.5 rounded-xl border text-xs font-cyber font-bold transition whitespace-nowrap shrink-0 ${
                difficultyFilter === 'all'
                  ? 'bg-cyan-500 border-cyan-300 text-slate-950'
                  : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-cyan-400 hover:text-white'
              }`}
            >
              All Stages
            </button>
            <button
              type="button"
              onClick={() => handleSelectDifficultyFilter('easy')}
              className={`px-3 py-1.5 rounded-xl border text-xs font-cyber font-bold transition whitespace-nowrap shrink-0 ${
                difficultyFilter === 'easy'
                  ? 'bg-emerald-400 border-emerald-200 text-slate-950'
                  : 'bg-emerald-950/50 border-emerald-500/50 text-emerald-200 hover:border-emerald-300'
              }`}
            >
              Easy (1–5)
            </button>
            <button
              type="button"
              onClick={() => handleSelectDifficultyFilter('hard')}
              className={`px-3 py-1.5 rounded-xl border text-xs font-cyber font-bold transition whitespace-nowrap shrink-0 ${
                difficultyFilter === 'hard'
                  ? 'bg-rose-500 border-rose-300 text-white'
                  : 'bg-rose-950/50 border-rose-500/50 text-rose-200 hover:border-rose-300'
              }`}
            >
              Difficult (6+)
            </button>

            <div className="hidden sm:block h-5 w-[1px] bg-slate-700 mx-0.5" />

            <button
              type="button"
              onClick={() => onSelectLevel(1)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/70 text-emerald-200 hover:brightness-110 active:scale-95 text-xs font-game font-bold uppercase tracking-wider transition whitespace-nowrap shrink-0"
            >
              <Play className="w-3 h-3 fill-emerald-300 shrink-0" />
              <span>Play Easy · Lvl 1</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectLevel(6)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-500/25 border border-rose-400/75 text-rose-100 hover:brightness-110 active:scale-95 text-xs font-game font-bold uppercase tracking-wider transition whitespace-nowrap shrink-0"
            >
              <Swords className="w-3 h-3 text-amber-300 shrink-0" />
              <span>Play Hard · Lvl 6</span>
            </button>
          </div>

          {/* Explicit Run Difficulty Preset Selector */}
          {onChangeDifficulty && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-cyber font-bold uppercase tracking-wider text-slate-400 mr-0.5 whitespace-nowrap">
                Difficulty:
              </span>
              {DIFFICULTY_MODES.map((mode) => {
                const isActive = difficulty === mode.id;
                const activeCls =
                  mode.id === 'easy'
                    ? 'bg-emerald-400 border-emerald-200 text-slate-950'
                    : mode.id === 'medium'
                    ? 'bg-cyan-400 border-cyan-200 text-slate-950'
                    : mode.id === 'hard'
                    ? 'bg-amber-400 border-amber-200 text-slate-950'
                    : 'bg-rose-500 border-rose-300 text-white';
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onChangeDifficulty(mode.id)}
                    title={mode.description}
                    className={`px-2.5 py-1 rounded-xl border text-[11px] font-game font-bold uppercase tracking-wider transition whitespace-nowrap shrink-0 ${
                      isActive
                        ? activeCls
                        : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-cyan-400 hover:text-white'
                    }`}
                  >
                    {mode.label} · {mode.crystalScoreMult}x
                  </button>
                );
              })}
              <span className="text-[10px] font-cyber text-cyan-300/90 tabular-nums hidden xl:inline">
                ({activeDiffTuning.speedMult}x Speed · {activeDiffTuning.projectileFreqMult}x Fire)
              </span>
            </div>
          )}
        </div>

        {/* Quick Controls Bar: Continue, Milestone Jumps & Jump-To-Level */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 bg-slate-900/90 border border-slate-800 rounded-2xl p-2.5 sm:p-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => jumpToLevel(safeHighestUnlocked)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/15 border border-cyan-400/60 text-cyan-200 hover:bg-cyan-500/25 font-cyber font-bold text-xs transition whitespace-nowrap shrink-0"
            >
              <Compass className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
              <span className="tabular-nums">Current (Lvl {safeHighestUnlocked})</span>
            </button>

            <div className="hidden sm:block h-5 w-[1px] bg-slate-700 mx-0.5" />

            {MILESTONE_LEVELS.map((lvlNum) => {
              const pageForMilestone = Math.ceil(lvlNum / PAGE_SIZE);
              const isActive = currentPage === pageForMilestone;
              return (
                <button
                  key={lvlNum}
                  type="button"
                  onClick={() => jumpToLevel(lvlNum)}
                  className={`px-2.5 py-1.5 rounded-xl border text-xs font-cyber font-bold tabular-nums transition whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-cyan-400 hover:text-white'
                  }`}
                >
                  Lvl {lvlNum}
                </button>
              );
            })}
          </div>

          <form onSubmit={handleJumpSubmit} className="flex items-center gap-1.5">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
              <input
                type="number"
                min={1}
                max={TOTAL_CAMPAIGN_LEVELS}
                value={jumpInput}
                onChange={(e) => setJumpInput(e.target.value)}
                placeholder="Stage 1–1050"
                className="w-32 sm:w-36 pl-8 pr-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-cyber text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 tabular-nums"
              />
            </div>
            <button
              type="submit"
              className="px-3 py-1.5 rounded-xl bg-cyan-500 text-slate-950 font-game font-bold text-xs uppercase tracking-wider hover:brightness-110 active:scale-95 transition whitespace-nowrap shrink-0"
            >
              Go
            </button>
          </form>
        </div>

        {/* Chapter Pagination Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="text-xs font-cyber text-slate-300 tabular-nums">
            Chapter <strong className="text-white">{currentPage}</strong> / {TOTAL_PAGES}
            <span className="mx-2 text-slate-600">·</span>
            Stages <strong className="text-cyan-300">{startStage}–{endStage}</strong>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 hover:border-cyan-400 disabled:opacity-40 disabled:pointer-events-none text-xs font-cyber font-semibold transition whitespace-nowrap shrink-0"
            >
              <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
              <span>Prev</span>
            </button>

            {pageButtons.map((pageNum) => (
              <button
                key={pageNum}
                type="button"
                onClick={() => setCurrentPage(pageNum)}
                className={`min-w-[34px] h-8 px-2 rounded-xl border text-xs font-cyber font-bold tabular-nums transition whitespace-nowrap shrink-0 ${
                  pageNum === currentPage
                    ? 'bg-cyan-500 border-cyan-300 text-slate-950 shadow-md shadow-cyan-500/30'
                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-cyan-400 hover:text-white'
                }`}
              >
                {pageNum}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(TOTAL_PAGES, p + 1))}
              disabled={currentPage >= TOTAL_PAGES}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 hover:border-cyan-400 disabled:opacity-40 disabled:pointer-events-none text-xs font-cyber font-semibold transition whitespace-nowrap shrink-0"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>
        </div>

        {/* Paginated Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pb-4">
          {displayedLevels.map((level) => {
            const prog = getLevelProgressEntry(progressList, safeHighestUnlocked, level.id);
            const isCardUnlocked = prog.unlocked || level.id === 6;
            const boss = isBossLevel(level.id);
            const tier = getLevelDifficultyTier(level.id);
            const tierText =
              tier === 'easy'
                ? 'Easy · Coins & Magnet'
                : tier === 'extreme'
                ? 'Extreme · Gauntlet'
                : 'Difficult · Red Glass';
            const tierColor =
              tier === 'easy'
                ? 'text-emerald-300'
                : tier === 'extreme'
                ? 'text-amber-300'
                : 'text-rose-300';
            const isHighlighted = level.id === highlightedLevelId;
            const formattedNum = String(level.id).padStart(level.id >= 1000 ? 4 : 3, '0');

            return (
              <div
                key={level.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between transition-all ${
                  isCardUnlocked
                    ? isHighlighted
                      ? 'bg-slate-900/95 border-cyan-400 ring-2 ring-cyan-400/35 shadow-lg shadow-cyan-950/60'
                      : 'bg-slate-900/85 border-slate-700/85 hover:border-cyan-400 hover:shadow-lg hover:shadow-cyan-950/50'
                    : isHighlighted
                    ? 'bg-slate-950/85 border-amber-500/60 opacity-85'
                    : 'bg-slate-950/70 border-slate-900 opacity-65'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[11px] font-cyber text-cyan-400 font-bold uppercase tracking-wider flex items-center gap-1.5 tabular-nums">
                      <span>LVL {formattedNum}</span>
                      {boss && (
                        <span className="inline-flex items-center gap-1 text-rose-400">
                          · <Swords className="w-3.5 h-3.5 shrink-0" /> Boss
                        </span>
                      )}
                      {prog.completed && (
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      )}
                    </span>

                    {isCardUnlocked && (
                      <div className="flex items-center gap-0.5 shrink-0">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              s <= prog.stars
                                ? 'text-amber-400 fill-amber-400'
                                : 'text-slate-700'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  <div className={`text-[10px] font-cyber font-bold uppercase tracking-wider mb-1 ${tierColor}`}>
                    {tierText}
                  </div>

                  <h3 className="font-game font-bold text-base sm:text-lg text-white leading-snug">
                    {level.name}
                  </h3>
                  <h4 className="text-[11px] font-cyber text-cyan-400/90 mb-1.5 truncate">
                    {level.subtitle}
                  </h4>

                  <p className="text-[11px] font-cyber text-slate-400 mb-3 tabular-nums">
                    {level.trackLength}m Track · {level.crystalTarget} Crystals · {level.parTime}s Par
                  </p>

                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {level.features.slice(0, 2).map((feat, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] font-cyber px-2 py-0.5 rounded bg-slate-800/90 text-slate-300 border border-slate-700"
                      >
                        {feat}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Action Footer */}
                <div className="pt-2.5 border-t border-slate-800 flex items-center justify-between gap-2">
                  {isCardUnlocked ? (
                    <>
                      <div className="text-[11px] font-cyber text-slate-400 tabular-nums">
                        Best: <strong className="text-amber-400">{prog.highScore}</strong>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectLevel(level.id)}
                        className={`px-3.5 py-1.5 rounded-xl text-slate-950 font-game font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 hover:brightness-110 active:scale-95 transition whitespace-nowrap shrink-0 ${
                          tier === 'easy'
                            ? 'bg-gradient-to-r from-emerald-400 to-cyan-400'
                            : 'bg-gradient-to-r from-cyan-500 to-blue-600'
                        }`}
                      >
                        <Play className="w-3.5 h-3.5 fill-slate-950 shrink-0" />
                        <span>Play</span>
                      </button>
                    </>
                  ) : (
                    <div className="flex items-center gap-1.5 text-slate-500 text-[11px] font-cyber">
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span className="tabular-nums">Clear Stage {level.id - 1}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <NativeAdCard
          placement="level_select_footer"
          onFallbackAction={onNativeFallbackAction}
          className="mb-2"
        />
      </div>
    </div>
  );
};
