/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Award,
  BrainCircuit,
  CheckCircle2,
  Coins,
  Flame,
  Gem,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Swords,
  Timer,
  XCircle,
  Zap,
} from 'lucide-react';
import { SkillAcademyStats } from '../types/game';
import { soundManager } from '../game/audio';
import { vibrationManager } from '../game/vibration';

type DrillTab = 'reflex' | 'decoder' | 'rhythm';
type ReflexCue = 'LEFT' | 'RIGHT' | 'JUMP' | 'SLIDE' | 'DASH';

interface SkillAcademyModalProps {
  stats: SkillAcademyStats;
  coins: number;
  crystals: number;
  onRecordDrillResult: (update: {
    rewardCoins: number;
    rewardCrystals: number;
    bestReactionMs?: number | null;
    reactionCompleted?: boolean;
    decoderStreak?: number;
    decoderCorrectDelta?: number;
    rhythmScore?: number;
  }) => void;
  onBack: () => void;
}

interface DecoderQuestion {
  id: string;
  hazardTitle: string;
  laneVisual: 'low_blade' | 'high_laser' | 'rift_gate' | 'side_safe' | 'boss_core' | 'crumble_deck';
  brief: string;
  options: Array<{ id: string; label: string }>;
  correctId: string;
  lesson: string;
}

const DECODER_QUESTIONS: DecoderQuestion[] = [
  {
    id: 'low_blade',
    hazardTitle: 'Ground Saw Blade',
    laneVisual: 'low_blade',
    brief: 'A spinning steel blade blocks your current lane at waist height.',
    options: [
      { id: 'jump', label: 'Jump Over' },
      { id: 'slide', label: 'Slide Under' },
      { id: 'hold', label: 'Stay Center' },
      { id: 'wait', label: 'Slow Down' },
    ],
    correctId: 'jump',
    lesson: 'Low spinning blades sit near deck level — a crisp Jump clears them cleanly while saving Dash energy.',
  },
  {
    id: 'high_laser',
    hazardTitle: 'Overhead Red Laser',
    laneVisual: 'high_laser',
    brief: 'A horizontal red laser spans head-height across your lane.',
    options: [
      { id: 'jump', label: 'Single Jump' },
      { id: 'slide', label: 'Tactical Slide' },
      { id: 'hold', label: 'Stand Tall' },
      { id: 'slash', label: 'Sword Slash' },
    ],
    correctId: 'slide',
    lesson: 'Tactical Slide drops your hitbox underneath overhead beams without breaking sprint pace.',
  },
  {
    id: 'rift_gate',
    hazardTitle: 'Full-Track Rift Barrier',
    laneVisual: 'rift_gate',
    brief: 'An electric blue force-gate stretches across all three lanes ahead.',
    options: [
      { id: 'left', label: 'Shift Left' },
      { id: 'slide', label: 'Slide Under' },
      { id: 'dash', label: 'Rift Dash' },
      { id: 'right', label: 'Shift Right' },
    ],
    correctId: 'dash',
    lesson: 'Rift Gates cover every lane. Activate Rift Dash to smash straight through for bonus energy & points!',
  },
  {
    id: 'side_safe',
    hazardTitle: 'Double Hazard + Coin Lane',
    laneVisual: 'side_safe',
    brief: 'Center and left lanes have hazards, while the right lane gleams with gold coins.',
    options: [
      { id: 'shift', label: 'Lane Shift Right' },
      { id: 'jump', label: 'Jump Center' },
      { id: 'slide', label: 'Slide Left' },
      { id: 'dash', label: 'Waste Dash' },
    ],
    correctId: 'shift',
    lesson: 'Reading the open coin line lets you save abilities for emergencies while extending your combo.',
  },
  {
    id: 'boss_core',
    hazardTitle: 'Exposed Guardian Core',
    laneVisual: 'boss_core',
    brief: 'The Sky Titan is stunned and its chest crystal flashes bright gold.',
    options: [
      { id: 'slash', label: 'Blade Slash / Wave' },
      { id: 'slide', label: 'Duck & Wait' },
      { id: 'left', label: 'Hide on Edge' },
      { id: 'none', label: 'Hold Fire' },
    ],
    correctId: 'slash',
    lesson: 'Pressing Attack during a stunned gold window launches a 2.2x Critical Blade Wave!',
  },
  {
    id: 'crumble_deck',
    hazardTitle: 'Cracking Temple Slab',
    laneVisual: 'crumble_deck',
    brief: 'Red glowing ancient stone tiles begin shaking beneath your boots.',
    options: [
      { id: 'stay', label: 'Stand Still' },
      { id: 'jump_early', label: 'Jump to Next Slab' },
      { id: 'slide', label: 'Slide Longer' },
      { id: 'pause', label: 'Stop Moving' },
    ],
    correctId: 'jump_early',
    lesson: 'Collapsible red slabs sink rapidly after contact — leap early to reach solid footing.',
  },
];

const REFLEX_CUES: Array<{
  cue: ReflexCue;
  label: string;
  keyHint: string;
  colorClass: string;
}> = [
  { cue: 'LEFT', label: 'SHIFT LEFT', keyHint: 'A / ←', colorClass: 'from-cyan-500 to-sky-500' },
  { cue: 'RIGHT', label: 'SHIFT RIGHT', keyHint: 'D / →', colorClass: 'from-blue-500 to-indigo-500' },
  { cue: 'JUMP', label: 'JUMP NOW', keyHint: 'W / ↑', colorClass: 'from-emerald-400 to-cyan-400' },
  { cue: 'SLIDE', label: 'SLIDE LOW', keyHint: 'S / ↓', colorClass: 'from-amber-400 to-orange-500' },
  { cue: 'DASH', label: 'RIFT DASH', keyHint: 'SPACE', colorClass: 'from-fuchsia-500 to-purple-500' },
];

export const SkillAcademyModal: React.FC<SkillAcademyModalProps> = ({
  stats,
  coins,
  crystals,
  onRecordDrillResult,
  onBack,
}) => {
  const [activeTab, setActiveTab] = useState<DrillTab>('reflex');

  // --- 1. Reflex Speed Arena State ---
  const [reflexPhase, setReflexPhase] = useState<'idle' | 'waiting' | 'active' | 'finished'>('idle');
  const [reflexRound, setReflexRound] = useState(0);
  const [reflexCue, setReflexCue] = useState<ReflexCue>('DASH');
  const [reflexTimes, setReflexTimes] = useState<number[]>([]);
  const [reflexStatus, setReflexStatus] = useState<string>('Test your split-second reaction speed across 5 signals.');
  const [reflexRewarded, setReflexRewarded] = useState<{ coins: number; crystals: number; rank: string } | null>(null);
  const reflexTimerRef = useRef<number | null>(null);
  const reflexCueStartRef = useRef<number>(0);

  // --- 2. Hazard Decoder State ---
  const [decoderActive, setDecoderActive] = useState(false);
  const [decoderIndex, setDecoderIndex] = useState(0);
  const [decoderStreak, setDecoderStreak] = useState(0);
  const [decoderBestSessionStreak, setDecoderBestSessionStreak] = useState(0);
  const [decoderCorrectCount, setDecoderCorrectCount] = useState(0);
  const [decoderFeedback, setDecoderFeedback] = useState<{
    isCorrect: boolean;
    lesson: string;
  } | null>(null);
  const [decoderDone, setDecoderDone] = useState<{ coins: number; crystals: number } | null>(null);

  // --- 3. Combo Cadence Lab State ---
  const [rhythmActive, setRhythmActive] = useState(false);
  const [rhythmBeat, setRhythmBeat] = useState(0);
  const [rhythmScore, setRhythmScore] = useState(0);
  const [rhythmStreak, setRhythmStreak] = useState(0);
  const [rhythmPos, setRhythmPos] = useState(50);
  const [rhythmJudgment, setRhythmJudgment] = useState<'PERFECT!' | 'GOOD' | 'MISS' | null>(null);
  const [rhythmFinished, setRhythmFinished] = useState<{ coins: number; crystals: number; rank: string } | null>(null);
  const rhythmPosRef = useRef(50);
  const rhythmDirRef = useRef(1);
  const rhythmRafRef = useRef<number | null>(null);
  const rhythmLastTsRef = useRef<number>(0);

  const clearReflexTimeout = useCallback(() => {
    if (reflexTimerRef.current !== null) {
      window.clearTimeout(reflexTimerRef.current);
      reflexTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearReflexTimeout();
      if (rhythmRafRef.current !== null) {
        window.cancelAnimationFrame(rhythmRafRef.current);
      }
    };
  }, [clearReflexTimeout]);

  const scheduleNextReflexCue = useCallback(
    (nextRoundNum: number) => {
      clearReflexTimeout();
      setReflexPhase('waiting');
      setReflexRound(nextRoundNum);
      setReflexStatus(`Round ${nextRoundNum}/5 · Hold steady for signal...`);
      const delayMs = 850 + Math.random() * 1450;
      reflexTimerRef.current = window.setTimeout(() => {
        const picked = REFLEX_CUES[Math.floor(Math.random() * REFLEX_CUES.length)].cue;
        setReflexCue(picked);
        setReflexPhase('active');
        setReflexStatus(`REACT NOW!`);
        reflexCueStartRef.current = performance.now();
        soundManager.playLaneShift();
      }, delayMs);
    },
    [clearReflexTimeout]
  );

  const startReflexDrill = () => {
    setReflexTimes([]);
    setReflexRewarded(null);
    scheduleNextReflexCue(1);
  };

  const handleReflexInput = useCallback(
    (input: ReflexCue) => {
      if (reflexPhase === 'waiting') {
        soundManager.playHit();
        vibrationManager.vibrateCollision();
        setReflexStatus('Too early! Wait for the flash signal (+150ms reset).');
        scheduleNextReflexCue(reflexRound);
        return;
      }
      if (reflexPhase !== 'active') return;

      const elapsed = Math.max(85, Math.round(performance.now() - reflexCueStartRef.current));
      if (input !== reflexCue) {
        soundManager.playHit();
        vibrationManager.vibrateCollision();
        setReflexStatus(`Wrong move! Expected ${reflexCue}. Re-running Round ${reflexRound}.`);
        scheduleNextReflexCue(reflexRound);
        return;
      }

      soundManager.playCoin();
      vibrationManager.vibrateCoinPickup();
      const updatedTimes = [...reflexTimes, elapsed];
      setReflexTimes(updatedTimes);

      if (updatedTimes.length >= 5) {
        clearReflexTimeout();
        const avg = Math.round(updatedTimes.reduce((s, t) => s + t, 0) / updatedTimes.length);
        const best = Math.min(...updatedTimes);
        const rank = avg < 320 ? 'S' : avg < 430 ? 'A' : avg < 580 ? 'B' : 'C';
        const rewardCoins = rank === 'S' ? 140 : rank === 'A' ? 100 : rank === 'B' ? 75 : 50;
        const rewardCrystals = rank === 'S' ? 10 : rank === 'A' ? 6 : 3;

        setReflexPhase('finished');
        setReflexStatus(`Drill complete! Average ${avg}ms · Fastest ${best}ms`);
        setReflexRewarded({ coins: rewardCoins, crystals: rewardCrystals, rank });
        soundManager.playVictory();
        vibrationManager.vibrateVictory();
        onRecordDrillResult({
          rewardCoins,
          rewardCrystals,
          bestReactionMs: best,
          reactionCompleted: true,
        });
      } else {
        setReflexStatus(`Locked in ${elapsed}ms! Preparing next signal...`);
        scheduleNextReflexCue(updatedTimes.length + 1);
      }
    },
    [
      clearReflexTimeout,
      onRecordDrillResult,
      reflexCue,
      reflexPhase,
      reflexRound,
      reflexTimes,
      scheduleNextReflexCue,
    ]
  );

  // Decoder handlers
  const startDecoderDrill = () => {
    setDecoderActive(true);
    setDecoderIndex(0);
    setDecoderStreak(0);
    setDecoderBestSessionStreak(0);
    setDecoderCorrectCount(0);
    setDecoderFeedback(null);
    setDecoderDone(null);
  };

  const handleDecoderAnswer = (optionId: string) => {
    if (!decoderActive || decoderFeedback) return;
    const q = DECODER_QUESTIONS[decoderIndex];
    const isCorrect = optionId === q.correctId;

    if (isCorrect) {
      soundManager.playCrystal();
      vibrationManager.vibrateCrystalPickup();
      const nextStreak = decoderStreak + 1;
      setDecoderStreak(nextStreak);
      setDecoderBestSessionStreak((b) => Math.max(b, nextStreak));
      setDecoderCorrectCount((c) => c + 1);
    } else {
      soundManager.playHit();
      vibrationManager.vibrateCollision();
      setDecoderStreak(0);
    }

    setDecoderFeedback({ isCorrect, lesson: q.lesson });
  };

  const advanceDecoderQuestion = () => {
    const nextIdx = decoderIndex + 1;
    setDecoderFeedback(null);
    if (nextIdx >= DECODER_QUESTIONS.length) {
      const rewardCoins = 45 + decoderCorrectCount * 18;
      const rewardCrystals = decoderCorrectCount >= 5 ? 8 : decoderCorrectCount >= 3 ? 4 : 2;
      setDecoderActive(false);
      setDecoderDone({ coins: rewardCoins, crystals: rewardCrystals });
      soundManager.playVictory();
      vibrationManager.vibrateVictory();
      onRecordDrillResult({
        rewardCoins,
        rewardCrystals,
        decoderStreak: decoderBestSessionStreak,
        decoderCorrectDelta: decoderCorrectCount,
      });
    } else {
      setDecoderIndex(nextIdx);
    }
  };

  // Combo Rhythm loop
  useEffect(() => {
    if (!rhythmActive) {
      if (rhythmRafRef.current !== null) {
        window.cancelAnimationFrame(rhythmRafRef.current);
        rhythmRafRef.current = null;
      }
      return;
    }

    rhythmLastTsRef.current = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - rhythmLastTsRef.current) / 1000);
      rhythmLastTsRef.current = now;
      const speed = 78 + rhythmStreak * 12;
      let nextPos = rhythmPosRef.current + rhythmDirRef.current * speed * dt;
      if (nextPos >= 98) {
        nextPos = 98;
        rhythmDirRef.current = -1;
      } else if (nextPos <= 2) {
        nextPos = 2;
        rhythmDirRef.current = 1;
      }
      rhythmPosRef.current = nextPos;
      setRhythmPos(nextPos);
      rhythmRafRef.current = window.requestAnimationFrame(tick);
    };

    rhythmRafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rhythmRafRef.current !== null) {
        window.cancelAnimationFrame(rhythmRafRef.current);
        rhythmRafRef.current = null;
      }
    };
  }, [rhythmActive, rhythmStreak]);

  const startRhythmDrill = () => {
    rhythmPosRef.current = 12;
    rhythmDirRef.current = 1;
    setRhythmPos(12);
    setRhythmBeat(1);
    setRhythmScore(0);
    setRhythmStreak(0);
    setRhythmJudgment(null);
    setRhythmFinished(null);
    setRhythmActive(true);
  };

  const handleRhythmStrike = useCallback(() => {
    if (!rhythmActive) return;
    const distFromCenter = Math.abs(rhythmPosRef.current - 50);
    let added = 0;
    let judgment: 'PERFECT!' | 'GOOD' | 'MISS' = 'MISS';
    let nextStreak = 0;

    if (distFromCenter <= 9) {
      judgment = 'PERFECT!';
      nextStreak = rhythmStreak + 1;
      added = 150 + nextStreak * 25;
      soundManager.playCrystal();
      vibrationManager.vibrateCrystalPickup();
    } else if (distFromCenter <= 21) {
      judgment = 'GOOD';
      nextStreak = rhythmStreak + 1;
      added = 80 + nextStreak * 10;
      soundManager.playCoin();
      vibrationManager.vibrateCoinPickup();
    } else {
      soundManager.playHit();
      vibrationManager.vibrateCollision();
    }

    const totalScore = rhythmScore + added;
    setRhythmScore(totalScore);
    setRhythmStreak(nextStreak);
    setRhythmJudgment(judgment);

    if (rhythmBeat >= 8) {
      setRhythmActive(false);
      const rank = totalScore >= 1450 ? 'S' : totalScore >= 950 ? 'A' : totalScore >= 550 ? 'B' : 'C';
      const rewardCoins = rank === 'S' ? 150 : rank === 'A' ? 110 : rank === 'B' ? 75 : 45;
      const rewardCrystals = rank === 'S' ? 12 : rank === 'A' ? 7 : 3;
      setRhythmFinished({ coins: rewardCoins, crystals: rewardCrystals, rank });
      soundManager.playVictory();
      vibrationManager.vibrateVictory();
      onRecordDrillResult({
        rewardCoins,
        rewardCrystals,
        rhythmScore: totalScore,
      });
    } else {
      setRhythmBeat((b) => b + 1);
    }
  }, [onRecordDrillResult, rhythmActive, rhythmBeat, rhythmScore, rhythmStreak]);

  // Keyboard support for Reflex & Rhythm drills
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onBack();
        return;
      }
      if (activeTab === 'reflex' && (reflexPhase === 'waiting' || reflexPhase === 'active')) {
        const k = e.key.toLowerCase();
        if (k === 'a' || e.key === 'ArrowLeft') handleReflexInput('LEFT');
        else if (k === 'd' || e.key === 'ArrowRight') handleReflexInput('RIGHT');
        else if (k === 'w' || e.key === 'ArrowUp') handleReflexInput('JUMP');
        else if (k === 's' || e.key === 'ArrowDown') handleReflexInput('SLIDE');
        else if (e.code === 'Space') {
          e.preventDefault();
          handleReflexInput('DASH');
        }
      } else if (activeTab === 'rhythm' && rhythmActive && e.code === 'Space') {
        e.preventDefault();
        handleRhythmStrike();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, handleReflexInput, handleRhythmStrike, onBack, reflexPhase, rhythmActive]);

  const currentQuestion = DECODER_QUESTIONS[decoderIndex];
  const activeCueMeta = REFLEX_CUES.find((c) => c.cue === reflexCue) || REFLEX_CUES[4];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/92 p-3 sm:p-6 overflow-y-auto select-none">
      <div className="w-full max-w-4xl rounded-3xl bg-slate-900/95 border border-cyan-500/45 shadow-2xl overflow-hidden flex flex-col max-h-[94dvh]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-slate-800 bg-slate-950/90">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="p-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-cyan-400 text-slate-200 hover:text-white active:scale-95 transition shrink-0"
              aria-label="Return to Main Menu"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <BrainCircuit className="w-5 h-5 text-cyan-400 shrink-0" />
                <h2 className="font-game font-black text-lg sm:text-xl uppercase tracking-wider text-white truncate">
                  Rift Skill Academy
                </h2>
              </div>
              <p className="text-[11px] font-cyber text-slate-300 truncate">
                Sharpen real-time reflexes, hazard counters &amp; combo cadence to earn Coins &amp; Crystals
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 bg-slate-900 border border-slate-700/80 rounded-xl px-3 py-1.5 text-xs font-cyber font-bold">
            <span className="flex items-center gap-1 text-amber-300 tabular-nums">
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              {coins}
            </span>
            <span className="h-3.5 w-[1px] bg-slate-700" />
            <span className="flex items-center gap-1 text-cyan-300 tabular-nums">
              <Gem className="w-3.5 h-3.5 text-cyan-400" />
              {crystals}
            </span>
          </div>
        </div>

        {/* Personal Skill Benchmarks Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 px-4 sm:px-6 py-2.5 bg-slate-950/60 border-b border-slate-800/80">
          <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-3 py-1.5">
            <div className="text-[10px] font-cyber uppercase text-slate-400">Best Reflex</div>
            <div className="font-game font-black text-sm text-cyan-300 tabular-nums">
              {stats.bestReactionMs ? `${stats.bestReactionMs} ms` : '--'}
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-3 py-1.5">
            <div className="text-[10px] font-cyber uppercase text-slate-400">Decoder Best</div>
            <div className="font-game font-black text-sm text-emerald-300 tabular-nums">
              {stats.decoderBestStreak} Streak
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-3 py-1.5">
            <div className="text-[10px] font-cyber uppercase text-slate-400">Rhythm High</div>
            <div className="font-game font-black text-sm text-amber-300 tabular-nums">
              {stats.rhythmBestScore} pts
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-3 py-1.5">
            <div className="text-[10px] font-cyber uppercase text-slate-400">Drills Cleared</div>
            <div className="font-game font-black text-sm text-fuchsia-300 tabular-nums">
              {stats.drillsCompleted}
            </div>
          </div>
        </div>

        {/* Drill Selector Tabs */}
        <div className="grid grid-cols-3 gap-2 px-4 sm:px-6 pt-3">
          {(
            [
              { id: 'reflex', label: 'Reflex Arena', icon: Zap },
              { id: 'decoder', label: 'Hazard Decoder', icon: ShieldAlert },
              { id: 'rhythm', label: 'Combo Cadence', icon: Flame },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  clearReflexTimeout();
                  setReflexPhase('idle');
                  setRhythmActive(false);
                  setActiveTab(tab.id);
                }}
                className={`py-2.5 px-3 rounded-xl font-game font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 border transition ${
                  isSelected
                    ? 'bg-gradient-to-r from-cyan-500 to-sky-500 text-slate-950 border-cyan-200 shadow-lg shadow-cyan-500/25'
                    : 'bg-slate-950/80 text-slate-300 border-slate-800 hover:border-cyan-400/60 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
          {/* DRILL 1: REFLEX SPEED ARENA */}
          {activeTab === 'reflex' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-slate-950/90 border border-slate-800 p-4 sm:p-5 text-center space-y-3">
                <div className="flex items-center justify-between text-xs font-cyber text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <Timer className="w-4 h-4 text-cyan-400" />
                    Round {Math.min(5, reflexRound || 0)}/5
                  </span>
                  <span className="tabular-nums text-cyan-300">
                    {reflexTimes.length > 0
                      ? `Last: ${reflexTimes[reflexTimes.length - 1]}ms`
                      : 'Keyboard or Tap Ready'}
                  </span>
                </div>

                {reflexPhase === 'idle' && (
                  <div className="py-5 space-y-3">
                    <p className="text-sm font-sans text-slate-200 max-w-md mx-auto">
                      Watch for the neon command signal and execute the matching Rift Runner move as fast as possible. Faster reaction averages unlock higher Ranks and bigger rewards!
                    </p>
                    <button
                      type="button"
                      onClick={startReflexDrill}
                      className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 text-slate-950 font-game font-black text-sm uppercase tracking-wider inline-flex items-center gap-2 shadow-lg hover:brightness-110 active:scale-95 transition"
                    >
                      <Play className="w-4 h-4 fill-slate-950" />
                      <span>Start 5-Round Benchmark</span>
                    </button>
                  </div>
                )}

                {reflexPhase === 'waiting' && (
                  <div className="py-6 rounded-2xl border-2 border-dashed border-amber-400/60 bg-amber-950/20">
                    <div className="text-xl sm:text-2xl font-game font-black text-amber-300 uppercase tracking-widest animate-pulse">
                      HOLD STEADY...
                    </div>
                    <p className="text-xs font-cyber text-slate-300 mt-1">{reflexStatus}</p>
                  </div>
                )}

                {reflexPhase === 'active' && (
                  <div
                    className={`py-6 rounded-2xl border-2 border-white/80 bg-gradient-to-r ${activeCueMeta.colorClass} text-slate-950 shadow-2xl`}
                  >
                    <div className="text-2xl sm:text-3xl font-game font-black uppercase tracking-wider">
                      {activeCueMeta.label}
                    </div>
                    <div className="text-xs font-cyber font-bold uppercase tracking-widest mt-1">
                      Key: {activeCueMeta.keyHint}
                    </div>
                  </div>
                )}

                {reflexPhase === 'finished' && reflexRewarded && (
                  <div className="py-4 rounded-2xl border border-emerald-400/70 bg-emerald-950/35 space-y-2.5">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-amber-400 text-slate-950 font-game font-black text-sm">
                      <Award className="w-4 h-4" />
                      <span>RANK {reflexRewarded.rank}</span>
                    </div>
                    <div className="text-sm font-cyber font-bold text-white">{reflexStatus}</div>
                    <div className="text-xs font-cyber text-emerald-300 tabular-nums">
                      Earned +{reflexRewarded.coins} Coins · +{reflexRewarded.crystals} Crystals
                    </div>
                    <button
                      type="button"
                      onClick={startReflexDrill}
                      className="px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 font-game font-black text-xs uppercase tracking-wider inline-flex items-center gap-1.5 hover:brightness-110 active:scale-95 transition"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Run Again</span>
                    </button>
                  </div>
                )}

                {/* Tactile Controls Grid */}
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => handleReflexInput('LEFT')}
                    className="py-3 rounded-xl bg-slate-900 border border-slate-700 hover:border-cyan-400 active:scale-95 text-white font-game font-bold text-xs flex flex-col items-center gap-1 transition"
                  >
                    <ArrowLeft className="w-4 h-4 text-cyan-300" />
                    <span>Left</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReflexInput('JUMP')}
                    className="py-3 rounded-xl bg-slate-900 border border-slate-700 hover:border-emerald-400 active:scale-95 text-white font-game font-bold text-xs flex flex-col items-center gap-1 transition"
                  >
                    <ArrowUp className="w-4 h-4 text-emerald-300" />
                    <span>Jump</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReflexInput('SLIDE')}
                    className="py-3 rounded-xl bg-slate-900 border border-slate-700 hover:border-amber-400 active:scale-95 text-white font-game font-bold text-xs flex flex-col items-center gap-1 transition"
                  >
                    <ArrowDown className="w-4 h-4 text-amber-300" />
                    <span>Slide</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReflexInput('RIGHT')}
                    className="py-3 rounded-xl bg-slate-900 border border-slate-700 hover:border-blue-400 active:scale-95 text-white font-game font-bold text-xs flex flex-col items-center gap-1 transition"
                  >
                    <ArrowRight className="w-4 h-4 text-blue-300" />
                    <span>Right</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReflexInput('DASH')}
                    className="col-span-2 sm:col-span-1 py-3 rounded-xl bg-fuchsia-950/70 border border-fuchsia-400/70 hover:border-fuchsia-300 active:scale-95 text-fuchsia-100 font-game font-bold text-xs flex flex-col items-center gap-1 transition"
                  >
                    <Zap className="w-4 h-4 text-fuchsia-300" />
                    <span>Rift Dash</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* DRILL 2: HAZARD PATTERN DECODER */}
          {activeTab === 'decoder' && (
            <div className="rounded-2xl bg-slate-950/90 border border-slate-800 p-4 sm:p-5 space-y-4">
              {!decoderActive && !decoderDone && (
                <div className="text-center py-5 space-y-3">
                  <p className="text-sm font-sans text-slate-200 max-w-md mx-auto">
                    Master every obstacle and boss mechanic in Rift Runner 3D. Pick the winning counter across 6 tactical sky scenarios and learn pro movement habits.
                  </p>
                  <button
                    type="button"
                    onClick={startDecoderDrill}
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-game font-black text-sm uppercase tracking-wider inline-flex items-center gap-2 shadow-lg hover:brightness-110 active:scale-95 transition"
                  >
                    <Play className="w-4 h-4 fill-slate-950" />
                    <span>Begin Tactical Quiz (6 Scenarios)</span>
                  </button>
                </div>
              )}

              {decoderActive && currentQuestion && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs font-cyber text-slate-300">
                    <span className="text-cyan-300 font-bold uppercase">
                      Scenario {decoderIndex + 1}/{DECODER_QUESTIONS.length}
                    </span>
                    <span className="tabular-nums text-amber-300 font-bold">
                      Streak: {decoderStreak} · Score: {decoderCorrectCount}
                    </span>
                  </div>

                  {/* Tactical Visual Lane Card */}
                  <div className="rounded-2xl bg-slate-900 border border-cyan-500/40 p-4 flex flex-col sm:flex-row items-center gap-4">
                    <div className="w-28 h-20 rounded-xl bg-slate-950 border border-slate-700 flex items-center justify-center shrink-0 relative overflow-hidden">
                      {currentQuestion.laneVisual === 'low_blade' && (
                        <div className="flex flex-col items-center">
                          <div className="w-12 h-2 rounded-full bg-rose-500 animate-spin" />
                          <div className="text-[9px] font-cyber text-rose-300 mt-2">LOW BLADE</div>
                        </div>
                      )}
                      {currentQuestion.laneVisual === 'high_laser' && (
                        <div className="flex flex-col items-center w-full px-2">
                          <div className="w-full h-1.5 bg-red-500 shadow-[0_0_10px_#ef4444]" />
                          <div className="text-[9px] font-cyber text-amber-300 mt-3">HIGH BEAM</div>
                        </div>
                      )}
                      {currentQuestion.laneVisual === 'rift_gate' && (
                        <div className="w-20 h-14 border-2 border-cyan-400 bg-cyan-500/20 rounded-lg flex items-center justify-center">
                          <span className="text-[9px] font-cyber text-cyan-200 font-bold">RIFT GATE</span>
                        </div>
                      )}
                      {currentQuestion.laneVisual === 'side_safe' && (
                        <div className="grid grid-cols-3 gap-1.5 w-22">
                          <div className="h-10 rounded bg-rose-500/40 border border-rose-400" />
                          <div className="h-10 rounded bg-rose-500/40 border border-rose-400" />
                          <div className="h-10 rounded bg-amber-400/35 border border-amber-300 flex items-center justify-center text-[10px] font-bold text-amber-200">
                            C
                          </div>
                        </div>
                      )}
                      {currentQuestion.laneVisual === 'boss_core' && (
                        <div className="flex flex-col items-center">
                          <Swords className="w-7 h-7 text-amber-300 animate-pulse" />
                          <span className="text-[9px] font-cyber text-amber-200 mt-1">GOLD CORE</span>
                        </div>
                      )}
                      {currentQuestion.laneVisual === 'crumble_deck' && (
                        <div className="flex flex-col items-center">
                          <div className="w-16 h-3 rounded bg-rose-600/80 border border-rose-300 rotate-6" />
                          <span className="text-[9px] font-cyber text-rose-200 mt-2">CRUMBLING</span>
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 text-center sm:text-left">
                      <h3 className="font-game font-black text-base text-white uppercase">
                        {currentQuestion.hazardTitle}
                      </h3>
                      <p className="text-xs sm:text-sm font-sans text-slate-300 mt-1">
                        {currentQuestion.brief}
                      </p>
                    </div>
                  </div>

                  {/* Answer Choices */}
                  <div className="grid grid-cols-2 gap-2.5">
                    {currentQuestion.options.map((opt) => {
                      const showResult = Boolean(decoderFeedback);
                      const isCorrectOpt = opt.id === currentQuestion.correctId;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={showResult}
                          onClick={() => handleDecoderAnswer(opt.id)}
                          className={`px-4 py-3 rounded-xl border font-game font-bold text-xs sm:text-sm uppercase tracking-wider transition ${
                            showResult
                              ? isCorrectOpt
                                ? 'bg-emerald-950/80 border-emerald-400 text-emerald-200'
                                : 'bg-slate-900/60 border-slate-800 text-slate-500'
                              : 'bg-slate-900 border-slate-700 hover:border-cyan-400 text-white active:scale-95'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  {decoderFeedback && (
                    <div
                      className={`rounded-xl border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        decoderFeedback.isCorrect
                          ? 'bg-emerald-950/50 border-emerald-400/70'
                          : 'bg-rose-950/50 border-rose-400/70'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        {decoderFeedback.isCorrect ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
                        )}
                        <p className="text-xs font-sans text-slate-100">{decoderFeedback.lesson}</p>
                      </div>
                      <button
                        type="button"
                        onClick={advanceDecoderQuestion}
                        className="px-4 py-2 rounded-xl bg-cyan-400 text-slate-950 font-game font-black text-xs uppercase tracking-wider shrink-0 hover:brightness-110 active:scale-95 transition"
                      >
                        {decoderIndex + 1 >= DECODER_QUESTIONS.length ? 'Finish Quiz' : 'Next'}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {decoderDone && (
                <div className="text-center py-5 rounded-2xl border border-emerald-400/70 bg-emerald-950/30 space-y-2.5">
                  <div className="text-lg font-game font-black text-white uppercase">
                    Tactical Decoder Complete! {decoderCorrectCount}/{DECODER_QUESTIONS.length} Correct
                  </div>
                  <div className="text-xs font-cyber text-emerald-300 tabular-nums">
                    Best Streak: {decoderBestSessionStreak} · Earned +{decoderDone.coins} Coins · +{decoderDone.crystals} Crystals
                  </div>
                  <button
                    type="button"
                    onClick={startDecoderDrill}
                    className="px-5 py-2 rounded-xl bg-cyan-400 text-slate-950 font-game font-black text-xs uppercase tracking-wider inline-flex items-center gap-1.5 hover:brightness-110 active:scale-95 transition"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Practice Again</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* DRILL 3: COMBO CADENCE LAB */}
          {activeTab === 'rhythm' && (
            <div className="rounded-2xl bg-slate-950/90 border border-slate-800 p-4 sm:p-5 space-y-4 text-center">
              <div className="flex items-center justify-between text-xs font-cyber text-slate-300">
                <span className="text-amber-300 font-bold uppercase">
                  Beat {Math.min(8, rhythmBeat || 0)}/8
                </span>
                <span className="tabular-nums text-white font-bold">
                  Score: {rhythmScore} · Streak: {rhythmStreak}x
                </span>
              </div>

              {!rhythmActive && !rhythmFinished && (
                <div className="py-5 space-y-3">
                  <p className="text-sm font-sans text-slate-200 max-w-md mx-auto">
                    Build precision timing for close-call dodges and orb chains! Strike right when the energy needle enters the glowing center sweet spot across 8 beats.
                  </p>
                  <button
                    type="button"
                    onClick={startRhythmDrill}
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-fuchsia-500 text-slate-950 font-game font-black text-sm uppercase tracking-wider inline-flex items-center gap-2 shadow-lg hover:brightness-110 active:scale-95 transition"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Start Cadence Drill</span>
                  </button>
                </div>
              )}

              {rhythmActive && (
                <div className="space-y-5 py-3">
                  <div className="relative h-10 w-full rounded-2xl bg-slate-900 border border-slate-700 overflow-hidden">
                    {/* GOOD outer zone (29% - 71%) */}
                    <div
                      className="absolute inset-y-0 bg-cyan-500/20 border-x border-cyan-400/50"
                      style={{ left: '29%', width: '42%' }}
                    />
                    {/* PERFECT center zone (41% - 59%) */}
                    <div
                      className="absolute inset-y-0 bg-amber-400/35 border-x-2 border-amber-300"
                      style={{ left: '41%', width: '18%' }}
                    />
                    {/* Moving energy needle */}
                    <div
                      className="absolute top-1 bottom-1 w-2.5 -ml-1.5 rounded-full bg-white shadow-[0_0_14px_#ffffff]"
                      style={{ left: `${rhythmPos}%` }}
                    />
                  </div>

                  {rhythmJudgment && (
                    <div
                      className={`font-game font-black text-lg uppercase tracking-widest ${
                        rhythmJudgment === 'PERFECT!'
                          ? 'text-amber-300'
                          : rhythmJudgment === 'GOOD'
                          ? 'text-cyan-300'
                          : 'text-rose-400'
                      }`}
                    >
                      {rhythmJudgment}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleRhythmStrike}
                    className="w-full max-w-xs py-4 rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-400 to-fuchsia-400 text-slate-950 font-game font-black text-base uppercase tracking-wider shadow-xl active:scale-95 transition"
                  >
                    Strike Pulse (Space)
                  </button>
                </div>
              )}

              {rhythmFinished && (
                <div className="py-4 rounded-2xl border border-amber-400/70 bg-amber-950/30 space-y-2.5">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-amber-400 text-slate-950 font-game font-black text-sm">
                    <Award className="w-4 h-4" />
                    <span>RANK {rhythmFinished.rank} · {rhythmScore} PTS</span>
                  </div>
                  <div className="text-xs font-cyber text-emerald-300 tabular-nums">
                    Earned +{rhythmFinished.coins} Coins · +{rhythmFinished.crystals} Crystals
                  </div>
                  <button
                    type="button"
                    onClick={startRhythmDrill}
                    className="px-5 py-2 rounded-xl bg-cyan-400 text-slate-950 font-game font-black text-xs uppercase tracking-wider inline-flex items-center gap-1.5 hover:brightness-110 active:scale-95 transition"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Train Again</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
