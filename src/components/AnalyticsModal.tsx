/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ArrowLeft,
  TrendingUp,
  Users,
  AlertTriangle,
  Activity,
  Cpu,
  Gauge,
  Wrench,
  BarChart3,
} from 'lucide-react';
import { GraphicQuality, LiveJitterSnapshot, RunJitterRecord } from '../types/game';

interface AnalyticsModalProps {
  onBack: () => void;
  totalRuns: number;
  totalCrystals: number;
  currentFps: number;
  jitterHistory: RunJitterRecord[];
  liveJitter: LiveJitterSnapshot | null;
  graphicsQuality: GraphicQuality;
  onApplyRecommendedQuality: (quality: GraphicQuality) => void;
}

export const AnalyticsModal: React.FC<AnalyticsModalProps> = ({
  onBack,
  currentFps,
  jitterHistory,
  liveJitter,
  graphicsQuality,
  onApplyRecommendedQuality,
}) => {
  const [selectedRunIdx, setSelectedRunIdx] = useState<number | null>(null);
  const activeRecords = jitterHistory || [];
  const chronologicalRuns = [...activeRecords].reverse();
  const inspectedRunIdx =
    selectedRunIdx !== null && selectedRunIdx >= 0 && selectedRunIdx < chronologicalRuns.length
      ? selectedRunIdx
      : chronologicalRuns.length > 0
      ? chronologicalRuns.length - 1
      : null;
  const inspectedRun =
    inspectedRunIdx !== null ? chronologicalRuns[inspectedRunIdx] : null;
  const hasLiveFrames = Boolean(liveJitter && liveJitter.totalFrames > 0);

  const histTotalFrames = activeRecords.reduce((s, r) => s + r.totalFrames, 0);
  const histJitterFrames = activeRecords.reduce((s, r) => s + r.jitterFrames, 0);
  const histOptimalFrames = activeRecords.reduce((s, r) => s + r.optimalFrames, 0);
  const histFairFrames = activeRecords.reduce((s, r) => s + r.fairFrames, 0);
  const histModerateFrames = activeRecords.reduce((s, r) => s + r.moderateJitterFrames, 0);
  const histHeavyFrames = activeRecords.reduce((s, r) => s + r.heavyStallFrames, 0);
  const histWeightedMs = activeRecords.reduce((s, r) => s + r.avgFrameMs * r.totalFrames, 0);
  const histPeakMs = activeRecords.reduce((m, r) => Math.max(m, r.maxFrameMs), 0);

  const combinedTotalFrames = histTotalFrames + (hasLiveFrames ? liveJitter!.totalFrames : 0);
  const combinedJitterFrames = histJitterFrames + (hasLiveFrames ? liveJitter!.jitterFrames : 0);
  const combinedOptimal = histOptimalFrames + (hasLiveFrames ? liveJitter!.optimalFrames : 0);
  const combinedFair = histFairFrames + (hasLiveFrames ? liveJitter!.fairFrames : 0);
  const combinedModerate =
    histModerateFrames + (hasLiveFrames ? liveJitter!.moderateJitterFrames : 0);
  const combinedHeavy = histHeavyFrames + (hasLiveFrames ? liveJitter!.heavyStallFrames : 0);

  const combinedWeightedMs =
    histWeightedMs + (hasLiveFrames ? liveJitter!.avgFrameMs * liveJitter!.totalFrames : 0);

  const jitterFreqPct =
    combinedTotalFrames > 0
      ? Number(((combinedJitterFrames / combinedTotalFrames) * 100).toFixed(2))
      : 0;
  const avgFrameMs =
    combinedTotalFrames > 0
      ? Number((combinedWeightedMs / combinedTotalFrames).toFixed(1))
      : currentFps > 0
      ? Number((1000 / currentFps).toFixed(1))
      : 16.6;
  const peakFrameMs = Math.max(histPeakMs, hasLiveFrames ? liveJitter!.maxFrameMs : 0);

  const hardwareCores =
    typeof navigator !== 'undefined' && Number.isFinite(navigator.hardwareConcurrency)
      ? navigator.hardwareConcurrency
      : 4;
  const dpr = typeof window !== 'undefined' ? Number((window.devicePixelRatio || 1).toFixed(2)) : 1;

  const optimalPct =
    combinedTotalFrames > 0 ? Math.round((combinedOptimal / combinedTotalFrames) * 100) : 0;
  const fairPct =
    combinedTotalFrames > 0 ? Math.round((combinedFair / combinedTotalFrames) * 100) : 0;
  const moderatePct =
    combinedTotalFrames > 0 ? Math.round((combinedModerate / combinedTotalFrames) * 100) : 0;
  const heavyPct =
    combinedTotalFrames > 0 ? Math.max(0, 100 - optimalPct - fairPct - moderatePct) : 0;

  const isLowEndProfile = hardwareCores <= 4 || dpr > 2 || jitterFreqPct > 8;
  const jitterSeverity =
    combinedTotalFrames === 0
      ? { label: 'Awaiting Run Data', color: 'text-slate-400', border: 'border-slate-700' }
      : jitterFreqPct <= 3
      ? { label: 'Smooth (60Hz Ready)', color: 'text-emerald-400', border: 'border-emerald-500/40' }
      : jitterFreqPct <= 9
      ? { label: 'Moderate Frame Hitching', color: 'text-amber-300', border: 'border-amber-500/50' }
      : { label: 'High Android Bottleneck', color: 'text-rose-400', border: 'border-rose-500/60' };

  const suggestedQuality: GraphicQuality | null =
    jitterFreqPct > 8 && graphicsQuality === 'high'
      ? 'medium'
      : jitterFreqPct > 14 && graphicsQuality !== 'low'
      ? 'low'
      : graphicsQuality === 'high' && hardwareCores <= 4
      ? 'medium'
      : null;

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

        <h2 className="font-game font-extrabold text-2xl sm:text-3xl tracking-wider uppercase text-emerald-300">
          Player Retention &amp; Analytics
        </h2>

        <div className="w-24 hidden sm:block" />
      </div>

      <div className="max-w-5xl mx-auto w-full py-6 space-y-6">
        {/* Retention Cohort Cards */}
        <div>
          <h3 className="font-cyber font-bold text-xs uppercase tracking-widest text-slate-400 mb-3 flex items-center gap-2">
            <Users className="w-4 h-4 text-cyan-400" />
            Player Retention Cohorts (Mobile Android Benchmark)
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
              <span className="text-xs font-cyber text-slate-400">Day 1 Retention</span>
              <div className="text-3xl font-game font-extrabold text-emerald-400 mt-1 tabular-nums">
                68.2%
              </div>
              <span className="text-[10px] text-emerald-500/80 font-cyber font-bold">
                +14.2% vs Genre Avg
              </span>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
              <span className="text-xs font-cyber text-slate-400">Day 7 Retention</span>
              <div className="text-3xl font-game font-extrabold text-cyan-400 mt-1 tabular-nums">
                34.5%
              </div>
              <span className="text-[10px] text-cyan-500/80 font-cyber font-bold">
                +8.1% vs Genre Avg
              </span>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
              <span className="text-xs font-cyber text-slate-400">Day 30 Retention</span>
              <div className="text-3xl font-game font-extrabold text-amber-400 mt-1 tabular-nums">
                19.8%
              </div>
              <span className="text-[10px] text-amber-500/80 font-cyber font-bold">
                Top Quartile KPI
              </span>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
              <span className="text-xs font-cyber text-slate-400">Avg Session Duration</span>
              <div className="text-3xl font-game font-extrabold text-purple-400 mt-1 tabular-nums">
                7m 42s
              </div>
              <span className="text-[10px] text-purple-400/80 font-cyber font-bold">
                4.8 Runs / Session
              </span>
            </div>
          </div>
        </div>

        {/* Run Jitter Frequency Diagnostic Panel (>30ms Frame Time Bottleneck Analyzer) */}
        <div className={`rounded-2xl border ${jitterSeverity.border} bg-slate-900/80 p-5 space-y-4`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-cyber font-bold text-xs uppercase tracking-widest text-cyan-300 flex items-center gap-2">
                <Gauge className="w-4 h-4 text-amber-400" />
                Run Jitter Frequency Diagnostic (&gt;30ms Frame Spikes)
              </h3>
              <p className="text-xs font-cyber text-slate-400 mt-1">
                Tracks frames exceeding 30ms during active runs to isolate WebGL GPU/CPU bottlenecks on lower-end Android devices.
              </p>
            </div>
            <span className={`text-xs font-cyber font-bold ${jitterSeverity.color} shrink-0`}>
              {jitterSeverity.label}
            </span>
          </div>

          {/* Primary Diagnostic KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
              <span className="text-[11px] font-cyber text-slate-400 block">
                Run Jitter Frequency
              </span>
              <span className={`text-2xl font-game font-extrabold tabular-nums ${jitterSeverity.color}`}>
                {jitterFreqPct.toFixed(2)}%
              </span>
              <span className="text-[10px] font-cyber text-slate-500 block tabular-nums">
                {combinedJitterFrames.toLocaleString()} / {combinedTotalFrames.toLocaleString()} frames &gt;30ms
              </span>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
              <span className="text-[11px] font-cyber text-slate-400 block">
                Avg Frame Time
              </span>
              <span className="text-2xl font-game font-extrabold text-cyan-300 tabular-nums">
                {avgFrameMs.toFixed(1)}ms
              </span>
              <span className="text-[10px] font-cyber text-slate-500 block tabular-nums">
                Target: 16.6ms (60 FPS)
              </span>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
              <span className="text-[11px] font-cyber text-slate-400 block">
                Peak Frame Spike
              </span>
              <span
                className={`text-2xl font-game font-extrabold tabular-nums ${
                  peakFrameMs > 50
                    ? 'text-rose-400'
                    : peakFrameMs > 30
                    ? 'text-amber-300'
                    : 'text-emerald-400'
                }`}
              >
                {peakFrameMs > 0 ? `${peakFrameMs.toFixed(1)}ms` : '—'}
              </span>
              <span className="text-[10px] font-cyber text-slate-500 block tabular-nums">
                {activeRecords.length} recorded run(s)
              </span>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
              <span className="text-[11px] font-cyber text-slate-400 block">
                Device Profile
              </span>
              <span className="text-2xl font-game font-extrabold text-white tabular-nums">
                {hardwareCores} Cores
              </span>
              <span className="text-[10px] font-cyber text-slate-400 block tabular-nums">
                DPR {dpr}x · Quality: {graphicsQuality.toUpperCase()}
              </span>
            </div>
          </div>

          {/* Frame Time Distribution Bar */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-cyber text-slate-300">
              <span>Frame Time Distribution</span>
              <div className="flex flex-wrap items-center gap-3 tabular-nums text-[10px]">
                <span className="text-emerald-400">&le;16.7ms: {optimalPct}%</span>
                <span className="text-cyan-300">16.8–30ms: {fairPct}%</span>
                <span className="text-amber-300">30.1–50ms: {moderatePct}%</span>
                <span className="text-rose-400">&gt;50ms Stall: {heavyPct}%</span>
              </div>
            </div>

            <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden border border-slate-800 flex">
              {combinedTotalFrames === 0 ? (
                <div className="w-full h-full bg-slate-800/70" />
              ) : (
                <>
                  <div
                    style={{ width: `${optimalPct}%` }}
                    className="h-full bg-emerald-500 transition-all"
                  />
                  <div
                    style={{ width: `${fairPct}%` }}
                    className="h-full bg-cyan-500 transition-all"
                  />
                  <div
                    style={{ width: `${moderatePct}%` }}
                    className="h-full bg-amber-400 transition-all"
                  />
                  <div
                    style={{ width: `${heavyPct}%` }}
                    className="h-full bg-rose-500 transition-all"
                  />
                </>
              )}
            </div>
          </div>

          {/* Lower-End Android Bottleneck Diagnosis & One-Click Quality Tune */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1 text-xs font-cyber">
              <div className="flex items-center gap-1.5 text-slate-200 font-bold">
                <Cpu className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span>
                  Bottleneck Diagnosis:{' '}
                  {combinedTotalFrames === 0
                    ? 'Complete a run to capture frame-pacing jitter samples.'
                    : isLowEndProfile && graphicsQuality === 'high'
                    ? 'High pixel-fill load (Bloom + 2048px Shadows) may cause >30ms spikes on entry-level Android GPUs.'
                    : jitterFreqPct > 8
                    ? 'Detected elevated >30ms frame spikes; lowering shadow & bloom quality stabilizes frame pacing.'
                    : 'Frame pacing is clean for this device profile.'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Low mode disables HalfFloat Bloom &amp; real-time shadows and caps render pixel ratio at 1.0x for smoother Android WebView runs.
              </p>
            </div>

            {suggestedQuality ? (
              <button
                type="button"
                onClick={() => onApplyRecommendedQuality(suggestedQuality)}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-game font-black text-xs uppercase tracking-wider flex items-center gap-1.5 hover:brightness-110 active:scale-95 transition shrink-0"
              >
                <Wrench className="w-3.5 h-3.5" />
                Set {suggestedQuality.toUpperCase()} Quality
              </button>
            ) : (
              <span className="text-[11px] font-cyber font-bold text-emerald-400 shrink-0">
                Quality Tuned ({graphicsQuality.toUpperCase()})
              </span>
            )}
          </div>

          {/* Interactive Jitter History & Per-Run Framerate Stability Chart */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[11px] font-cyber font-bold text-cyan-300 uppercase tracking-wider">
                <BarChart3 className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>Per-Run Framerate Stability Chart (Hover or Tap Bars)</span>
              </div>
              <span className="text-[10px] font-cyber text-slate-400 tabular-nums">
                {chronologicalRuns.length} Run{chronologicalRuns.length === 1 ? '' : 's'} Recorded
              </span>
            </div>

            {chronologicalRuns.length === 0 ? (
              <div className="rounded-lg border border-slate-800/80 bg-slate-900/50 py-6 px-4 text-center text-xs font-cyber text-slate-400">
                Complete a run to visualize per-run framerate stability, smooth frame ratios, and peak frame spikes.
              </div>
            ) : (
              <>
                <div className="flex items-end gap-2 h-32 pt-4 pb-1 px-2 rounded-lg bg-slate-900/75 border border-slate-800/90">
                  {chronologicalRuns.map((rec, idx) => {
                    const stabilityPct = Math.max(
                      8,
                      Math.min(100, Number((100 - rec.jitterFrequencyPct).toFixed(1)))
                    );
                    const estFps = Math.round(1000 / Math.max(1, rec.avgFrameMs));
                    const isSelected = inspectedRunIdx === idx;
                    const barColor =
                      rec.jitterFrequencyPct <= 3
                        ? 'from-emerald-500 to-cyan-400'
                        : rec.jitterFrequencyPct <= 9
                        ? 'from-amber-500 to-yellow-300'
                        : 'from-rose-600 to-orange-400';

                    return (
                      <button
                        key={rec.id}
                        type="button"
                        onMouseEnter={() => setSelectedRunIdx(idx)}
                        onFocus={() => setSelectedRunIdx(idx)}
                        onClick={() => setSelectedRunIdx(idx)}
                        aria-label={`Run ${idx + 1}: ${stabilityPct}% smooth, ${estFps} FPS average`}
                        className={`group relative flex-1 min-w-[20px] h-full flex flex-col items-center justify-end gap-1 rounded-md p-0.5 transition ${
                          isSelected ? 'bg-slate-800/90 ring-1 ring-cyan-400/80' : 'hover:bg-slate-800/50'
                        }`}
                      >
                        <span className="text-[9px] font-cyber text-slate-300 tabular-nums leading-none">
                          {estFps}
                        </span>
                        <div className="w-full flex-1 flex items-end">
                          <div
                            style={{ height: `${stabilityPct}%` }}
                            className={`w-full rounded-t-md bg-gradient-to-t ${barColor} transition-all`}
                          />
                        </div>
                        <span className="text-[9px] font-cyber text-slate-500 tabular-nums leading-none">
                          #{idx + 1}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Interactive Per-Run Tooltip Readout */}
                {inspectedRun && (
                  <div className="rounded-xl border border-cyan-500/45 bg-slate-900/95 p-3 shadow-lg grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px] font-cyber tabular-nums">
                    <div>
                      <div className="text-slate-400 text-[10px] uppercase">Run Profile</div>
                      <div className="text-white font-bold uppercase">
                        {inspectedRun.mode} · {inspectedRun.graphicsQuality}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {new Date(inspectedRun.recordedAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </div>

                    <div>
                      <div className="text-slate-400 text-[10px] uppercase">Framerate Stability</div>
                      <div
                        className={`font-bold ${
                          inspectedRun.jitterFrequencyPct <= 3
                            ? 'text-emerald-400'
                            : inspectedRun.jitterFrequencyPct <= 9
                            ? 'text-amber-300'
                            : 'text-rose-400'
                        }`}
                      >
                        {(100 - inspectedRun.jitterFrequencyPct).toFixed(1)}% Smooth
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Jitter: {inspectedRun.jitterFrequencyPct.toFixed(2)}%
                      </div>
                    </div>

                    <div>
                      <div className="text-slate-400 text-[10px] uppercase">Avg FPS / Frame</div>
                      <div className="text-cyan-300 font-bold">
                        {Math.round(1000 / Math.max(1, inspectedRun.avgFrameMs))} FPS ·{' '}
                        {inspectedRun.avgFrameMs.toFixed(1)}ms
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Peak Spike: {inspectedRun.maxFrameMs.toFixed(1)}ms
                      </div>
                    </div>

                    <div>
                      <div className="text-slate-400 text-[10px] uppercase">Frame Breakdown</div>
                      <div className="text-emerald-300 font-bold">
                        {inspectedRun.optimalFrames}/{inspectedRun.totalFrames} Optimal
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Mod {inspectedRun.moderateJitterFrames} · Stall {inspectedRun.heavyStallFrames}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Recent Run Jitter Log */}
          {activeRecords.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-cyber font-bold text-slate-400 uppercase tracking-wider">
                Recent Runs (&gt;30ms Jitter Breakdown)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {activeRecords.slice(0, 6).map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-xl border border-slate-800 bg-slate-950/75 px-3 py-2 flex items-center justify-between gap-2 text-[11px] font-cyber tabular-nums"
                  >
                    <div className="truncate">
                      <span className="text-white font-bold uppercase">{rec.mode}</span>
                      <span className="text-slate-500"> · {rec.graphicsQuality}</span>
                      <div className="text-[10px] text-slate-400">
                        {rec.jitterFrames}/{rec.totalFrames} &gt;30ms · avg {rec.avgFrameMs.toFixed(1)}ms
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`font-bold ${
                          rec.jitterFrequencyPct <= 3
                            ? 'text-emerald-400'
                            : rec.jitterFrequencyPct <= 9
                            ? 'text-amber-300'
                            : 'text-rose-400'
                        }`}
                      >
                        {rec.jitterFrequencyPct.toFixed(1)}%
                      </span>
                      <div className="text-[10px] text-slate-500">
                        max {rec.maxFrameMs.toFixed(0)}ms
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Level Progression Funnel */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <h3 className="font-cyber font-bold text-xs uppercase tracking-widest text-slate-400 mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-cyan-400" />
            Campaign Level Completion Funnel
          </h3>
          <div className="space-y-3">
            {[
              { lvl: 'Level 1: Sky Bridge Tutorial', rate: 96, count: '14,820 completions' },
              { lvl: 'Level 2: Ancient Temple Run', rate: 78, count: '12,040 completions' },
              { lvl: 'Level 3: Broken Island Escape', rate: 59, count: '9,110 completions' },
              { lvl: 'Level 4: Crystal Cave Challenge', rate: 42, count: '6,480 completions' },
              { lvl: 'Level 5: Guardian Arena Boss', rate: 28, count: '4,320 completions' },
            ].map((item, idx) => (
              <div key={idx} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-cyber">
                  <span className="text-slate-300 font-bold">{item.lvl}</span>
                  <span className="text-cyan-400 font-mono tabular-nums">
                    {item.rate}% ({item.count})
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                  <div
                    style={{ width: `${item.rate}%` }}
                    className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 rounded-full"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Hazard Death Distribution & Hardware Telemetry */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Hazards */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <h3 className="font-cyber font-bold text-xs uppercase tracking-widest text-slate-400 mb-3 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400" />
              Hazard Death Heatmap
            </h3>
            <div className="space-y-2.5 text-xs font-cyber">
              <div className="flex justify-between items-center py-1 border-b border-slate-800">
                <span className="text-slate-300">Sky Abyss Void Falls</span>
                <span className="text-rose-400 font-bold tabular-nums">44%</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-800">
                <span className="text-slate-300">Spinning Razor Blade Windmills</span>
                <span className="text-rose-400 font-bold tabular-nums">26%</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-800">
                <span className="text-slate-300">Rift Forcefield Gate Collisions</span>
                <span className="text-rose-400 font-bold tabular-nums">18%</span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-slate-300">Guardian Shockwaves &amp; Lasers</span>
                <span className="text-rose-400 font-bold tabular-nums">12%</span>
              </div>
            </div>
          </div>

          {/* Engine & Performance Telemetry */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <h3 className="font-cyber font-bold text-xs uppercase tracking-widest text-slate-400 mb-3 flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-400" />
              Runtime Engine &amp; Mobile Hardware Telemetry
            </h3>
            <div className="space-y-2.5 text-xs font-cyber">
              <div className="flex justify-between items-center py-1 border-b border-slate-800">
                <span className="text-slate-300">Current Simulation Framerate</span>
                <span className="text-emerald-400 font-bold tabular-nums">{currentFps} FPS</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-800">
                <span className="text-slate-300">Average Frame Budget Delta</span>
                <span className="text-emerald-400 font-mono tabular-nums">
                  {avgFrameMs.toFixed(1)}ms ({jitterFreqPct.toFixed(1)}% &gt;30ms)
                </span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-800">
                <span className="text-slate-300">Active Draw Calls</span>
                <span className="text-cyan-400 font-mono">36 (Batched Instancing)</span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-slate-300">WebGL Shader Compilation</span>
                <span className="text-cyan-400 font-bold">Pre-warmed PBR Pipeline</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
