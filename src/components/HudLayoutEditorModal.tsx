/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useRef, useState } from 'react';
import {
  ArrowUp,
  Check,
  Eye,
  Hand,
  Maximize2,
  Move,
  RotateCcw,
  Sliders,
  Sword,
  X,
  Zap,
} from 'lucide-react';
import { CustomHudLayout, TouchButtonTransform } from '../types/game';
import { DEFAULT_CUSTOM_HUD_LAYOUT } from '../game/storage';

export type EditableHudButtonKey = 'jump' | 'dash' | 'slash';
type PresetKey = 'right' | 'left' | 'split' | 'thumb_right' | 'thumb_left';

interface HudLayoutEditorModalProps {
  initialLayout?: CustomHudLayout;
  onSave: (layout: CustomHudLayout) => void;
  onCancel: () => void;
}

const PRESET_LAYOUTS: Record<PresetKey, Omit<CustomHudLayout, 'enabled' | 'opacity'>> = {
  thumb_right: {
    jump: { xPct: 86, yPct: 62, scale: 1.05 },
    dash: { xPct: 88, yPct: 80, scale: 1.1 },
    slash: { xPct: 75, yPct: 81, scale: 1.05 },
  },
  thumb_left: {
    jump: { xPct: 14, yPct: 62, scale: 1.05 },
    dash: { xPct: 12, yPct: 80, scale: 1.1 },
    slash: { xPct: 25, yPct: 81, scale: 1.05 },
  },
  right: {
    jump: { xPct: 90, yPct: 68, scale: 1.0 },
    dash: { xPct: 90, yPct: 84, scale: 1.05 },
    slash: { xPct: 79, yPct: 84, scale: 1.0 },
  },
  left: {
    jump: { xPct: 10, yPct: 68, scale: 1.0 },
    dash: { xPct: 10, yPct: 84, scale: 1.05 },
    slash: { xPct: 21, yPct: 84, scale: 1.0 },
  },
  split: {
    slash: { xPct: 11, yPct: 82, scale: 1.05 },
    jump: { xPct: 89, yPct: 68, scale: 1.0 },
    dash: { xPct: 89, yPct: 84, scale: 1.05 },
  },
};

function clampPct(value: number, min: number, max: number): number {
  return Math.round(Math.max(min, Math.min(max, value)) * 10) / 10;
}

function clampTwoDecimals(value: number, min: number, max: number): number {
  return Math.round(Math.max(min, Math.min(max, value)) * 100) / 100;
}

export const HudLayoutEditorModal: React.FC<HudLayoutEditorModalProps> = ({
  initialLayout,
  onSave,
  onCancel,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    key: EditableHudButtonKey;
    pointerId: number;
    offsetXPx: number;
    offsetYPx: number;
  } | null>(null);
  const resizeStateRef = useRef<{
    key: EditableHudButtonKey;
    pointerId: number;
    centerX: number;
    centerY: number;
    startDist: number;
    startScale: number;
  } | null>(null);

  const [draft, setDraft] = useState<CustomHudLayout>(() => {
    const base = initialLayout || DEFAULT_CUSTOM_HUD_LAYOUT;
    const baseOpacity = clampTwoDecimals(
      base.opacity ?? DEFAULT_CUSTOM_HUD_LAYOUT.opacity,
      0.35,
      1.0
    );
    return {
      enabled: true,
      opacity: baseOpacity,
      jump: {
        ...(base.jump || DEFAULT_CUSTOM_HUD_LAYOUT.jump),
        opacity: clampTwoDecimals(base.jump?.opacity ?? baseOpacity, 0.35, 1.0),
      },
      dash: {
        ...(base.dash || DEFAULT_CUSTOM_HUD_LAYOUT.dash),
        opacity: clampTwoDecimals(base.dash?.opacity ?? baseOpacity, 0.35, 1.0),
      },
      slash: {
        ...(base.slash || DEFAULT_CUSTOM_HUD_LAYOUT.slash),
        opacity: clampTwoDecimals(base.slash?.opacity ?? baseOpacity, 0.35, 1.0),
      },
    };
  });

  const [selectedBtn, setSelectedBtn] = useState<EditableHudButtonKey>('jump');
  const [resizingBtn, setResizingBtn] = useState<EditableHudButtonKey | null>(null);
  const [activePreset, setActivePreset] = useState<PresetKey | 'custom' | 'default'>(() =>
    initialLayout?.enabled ? 'custom' : 'default'
  );

  const updateButtonTransform = useCallback(
    (key: EditableHudButtonKey, updater: (prev: TouchButtonTransform) => TouchButtonTransform) => {
      setActivePreset('custom');
      setDraft((prev) => {
        const nextBtn = updater(prev[key]);
        const next = {
          ...prev,
          enabled: true,
          [key]: nextBtn,
        };
        const avgOpacity = clampTwoDecimals(
          ((next.jump.opacity ?? prev.opacity) +
            (next.dash.opacity ?? prev.opacity) +
            (next.slash.opacity ?? prev.opacity)) /
            3,
          0.35,
          1.0
        );
        return {
          ...next,
          opacity: avgOpacity,
        };
      });
    },
    []
  );

  const handleButtonPointerDown = (
    key: EditableHudButtonKey,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (resizeStateRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    setSelectedBtn(key);

    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const cur = draft[key];
    const centerXPx = rect.left + (cur.xPct / 100) * rect.width;
    const centerYPx = rect.top + (cur.yPct / 100) * rect.height;

    dragStateRef.current = {
      key,
      pointerId: e.pointerId,
      offsetXPx: e.clientX - centerXPx,
      offsetYPx: e.clientY - centerYPx,
    };

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors
    }
  };

  const handleButtonPointerMove = (
    key: EditableHudButtonKey,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    const drag = dragStateRef.current;
    const container = containerRef.current;
    if (!drag || drag.key !== key || drag.pointerId !== e.pointerId || !container) return;
    e.preventDefault();

    const rect = container.getBoundingClientRect();
    const targetCenterX = e.clientX - drag.offsetXPx - rect.left;
    const targetCenterY = e.clientY - drag.offsetYPx - rect.top;

    const xPct = clampPct((targetCenterX / Math.max(1, rect.width)) * 100, 8, 92);
    const yPct = clampPct((targetCenterY / Math.max(1, rect.height)) * 100, 18, 92);

    updateButtonTransform(key, (prev) => ({
      ...prev,
      xPct,
      yPct,
    }));
  };

  const handleButtonPointerUp = (
    key: EditableHudButtonKey,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    const drag = dragStateRef.current;
    if (drag && drag.key === key && drag.pointerId === e.pointerId) {
      dragStateRef.current = null;
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore release errors
      }
    }
  };

  const handleResizePointerDown = (
    key: EditableHudButtonKey,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    e.preventDefault();
    e.stopPropagation();
    dragStateRef.current = null;
    setSelectedBtn(key);
    setResizingBtn(key);

    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const cur = draft[key];
    const centerX = rect.left + (cur.xPct / 100) * rect.width;
    const centerY = rect.top + (cur.yPct / 100) * rect.height;
    const startDist = Math.max(12, Math.hypot(e.clientX - centerX, e.clientY - centerY));

    resizeStateRef.current = {
      key,
      pointerId: e.pointerId,
      centerX,
      centerY,
      startDist,
      startScale: cur.scale,
    };

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors
    }
  };

  const handleResizePointerMove = (
    key: EditableHudButtonKey,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    const resize = resizeStateRef.current;
    if (!resize || resize.key !== key || resize.pointerId !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();

    const curDist = Math.hypot(e.clientX - resize.centerX, e.clientY - resize.centerY);
    const deltaScale = (curDist - resize.startDist) / 48;
    const nextScale = clampTwoDecimals(resize.startScale + deltaScale, 0.75, 1.45);

    updateButtonTransform(key, (prev) => ({
      ...prev,
      scale: nextScale,
    }));
  };

  const handleResizePointerUp = (
    key: EditableHudButtonKey,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    const resize = resizeStateRef.current;
    if (resize && resize.key === key && resize.pointerId === e.pointerId) {
      e.stopPropagation();
      resizeStateRef.current = null;
      setResizingBtn(null);
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore release errors
      }
    }
  };

  const applyPreset = (presetKey: PresetKey) => {
    const preset = PRESET_LAYOUTS[presetKey];
    setActivePreset(presetKey);
    setDraft((prev) => ({
      ...prev,
      enabled: true,
      jump: { ...preset.jump, opacity: prev.jump.opacity ?? prev.opacity },
      dash: { ...preset.dash, opacity: prev.dash.opacity ?? prev.opacity },
      slash: { ...preset.slash, opacity: prev.slash.opacity ?? prev.opacity },
    }));
  };

  const handleOneTapThumbSnap = () => {
    const nextSide: PresetKey =
      activePreset === 'thumb_right' || (activePreset !== 'thumb_left' && draft.jump.xPct >= 50)
        ? 'thumb_left'
        : 'thumb_right';
    applyPreset(nextSide);
  };

  const handleResetDefault = () => {
    setActivePreset('default');
    setDraft({
      enabled: false,
      opacity: DEFAULT_CUSTOM_HUD_LAYOUT.opacity,
      jump: { ...DEFAULT_CUSTOM_HUD_LAYOUT.jump },
      dash: { ...DEFAULT_CUSTOM_HUD_LAYOUT.dash },
      slash: { ...DEFAULT_CUSTOM_HUD_LAYOUT.slash },
    });
  };

  const handleSyncOpacityToAll = (targetOpacity: number) => {
    const clamped = clampTwoDecimals(targetOpacity, 0.35, 1.0);
    setActivePreset('custom');
    setDraft((prev) => ({
      ...prev,
      enabled: true,
      opacity: clamped,
      jump: { ...prev.jump, opacity: clamped },
      dash: { ...prev.dash, opacity: clamped },
      slash: { ...prev.slash, opacity: clamped },
    }));
  };

  const activeTransform = draft[selectedBtn];
  const activeOpacity = clampTwoDecimals(activeTransform.opacity ?? draft.opacity, 0.35, 1.0);

  const buttonConfigs: Array<{
    key: EditableHudButtonKey;
    label: string;
    borderClass: string;
    bgClass: string;
    accentTextClass: string;
    sliderClass: string;
    icon: React.ReactNode;
  }> = [
    {
      key: 'jump',
      label: 'Jump',
      borderClass: 'border-emerald-300',
      bgClass: 'from-emerald-500/90 to-teal-900/95 text-white shadow-emerald-500/35',
      accentTextClass: 'text-emerald-300',
      sliderClass: 'accent-emerald-400',
      icon: <ArrowUp className="w-6 h-6 stroke-[2.75]" />,
    },
    {
      key: 'dash',
      label: 'Dash',
      borderClass: 'border-cyan-300',
      bgClass: 'from-cyan-500/90 to-blue-900/95 text-white shadow-cyan-500/40',
      accentTextClass: 'text-cyan-300',
      sliderClass: 'accent-cyan-400',
      icon: <Zap className="w-6 h-6" />,
    },
    {
      key: 'slash',
      label: 'Slash',
      borderClass: 'border-rose-400',
      bgClass: 'from-rose-600/85 to-rose-950/95 text-rose-100 shadow-rose-950/60',
      accentTextClass: 'text-rose-300',
      sliderClass: 'accent-rose-400',
      icon: <Sword className="w-6 h-6" />,
    },
  ];

  return (
    <div
      ref={containerRef}
      style={{ touchAction: 'none' }}
      className="fixed inset-0 z-50 bg-slate-950/60 select-none pointer-events-auto overflow-hidden"
    >
      {/* Ergonomic Thumb-Zone Arc Visual Guides */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed bottom-0 left-0 w-56 h-56 sm:w-72 sm:h-72 rounded-tr-full border-t-2 border-r-2 border-dashed transition ${
          activePreset === 'thumb_left'
            ? 'border-emerald-400/75 bg-emerald-500/10'
            : 'border-slate-600/30 bg-slate-900/10'
        } flex items-end justify-start p-3`}
      >
        <span className="text-[9px] font-cyber uppercase tracking-wider text-emerald-300/80">
          Left Thumb Arc
        </span>
      </div>
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed bottom-0 right-0 w-56 h-56 sm:w-72 sm:h-72 rounded-tl-full border-t-2 border-l-2 border-dashed transition ${
          activePreset === 'thumb_right'
            ? 'border-cyan-400/75 bg-cyan-500/10'
            : 'border-slate-600/30 bg-slate-900/10'
        } flex items-end justify-end p-3`}
      >
        <span className="text-[9px] font-cyber uppercase tracking-wider text-cyan-300/80">
          Right Thumb Arc
        </span>
      </div>

      {/* Safe 3-Lane Guide Overlay */}
      <div className="pointer-events-none fixed inset-y-0 left-1/3 right-1/3 border-x border-dashed border-cyan-400/25 flex items-end justify-center pb-4">
        <span className="px-2.5 py-1 rounded-lg bg-slate-950/80 border border-slate-700/70 text-[10px] font-cyber uppercase tracking-wider text-slate-300">
          3D Runner Lane Zone
        </span>
      </div>

      {/* Top Editor Control Dock */}
      <div className="relative z-20 max-w-2xl mx-auto mt-[max(0.5rem,env(safe-area-inset-top))] px-3">
        <div className="rounded-2xl border border-cyan-500/50 bg-slate-950/95 p-3 sm:p-4 shadow-2xl space-y-2.5">
          {/* Header Row */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-cyan-500/20 border border-cyan-400/60 flex items-center justify-center text-cyan-300 shrink-0">
                <Move className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="font-game font-extrabold text-sm sm:text-base text-white truncate">
                  Touch HUD Layout Editor
                </h2>
                <p className="text-[10px] font-cyber text-slate-400 truncate">
                  Drag button to move · Drag corner handle to resize · Tune per-button opacity.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onCancel}
                className="px-2.5 py-1.5 min-h-[34px] rounded-xl bg-slate-900 border border-slate-700 hover:border-slate-500 text-slate-300 hover:text-white text-xs font-cyber font-bold flex items-center gap-1 transition whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </button>
              <button
                type="button"
                onClick={() => onSave(draft)}
                className="px-3 py-1.5 min-h-[34px] rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-game font-black text-xs uppercase tracking-wider flex items-center gap-1 hover:brightness-110 active:scale-95 transition whitespace-nowrap shadow-md shadow-cyan-500/25"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save</span>
              </button>
            </div>
          </div>

          {/* One-Tap Ergonomic Thumb-Zone Snap Strip */}
          <div className="rounded-xl border border-emerald-500/35 bg-gradient-to-r from-emerald-950/45 via-slate-900/90 to-cyan-950/45 p-1.5 sm:p-2 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleOneTapThumbSnap}
              className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-game font-black text-[11px] uppercase tracking-wider flex items-center gap-1.5 hover:brightness-110 active:scale-95 transition whitespace-nowrap shadow-md shadow-emerald-500/20"
            >
              <Hand className="w-3.5 h-3.5" />
              <span>
                One-Tap Snap:{' '}
                {activePreset === 'thumb_right'
                  ? 'Switch to Left Thumb'
                  : activePreset === 'thumb_left'
                  ? 'Switch to Right Thumb'
                  : 'Ergonomic Thumb Zone'}
              </span>
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => applyPreset('thumb_left')}
                className={`px-2 py-1 rounded-lg border text-[10px] font-cyber font-bold transition whitespace-nowrap ${
                  activePreset === 'thumb_left'
                    ? 'bg-emerald-400 border-emerald-300 text-slate-950'
                    : 'bg-slate-950 border-slate-700 hover:border-emerald-400 text-emerald-200'
                }`}
              >
                Left Thumb Zone
              </button>
              <button
                type="button"
                onClick={() => applyPreset('thumb_right')}
                className={`px-2 py-1 rounded-lg border text-[10px] font-cyber font-bold transition whitespace-nowrap ${
                  activePreset === 'thumb_right'
                    ? 'bg-cyan-400 border-cyan-300 text-slate-950'
                    : 'bg-slate-950 border-slate-700 hover:border-cyan-400 text-cyan-200'
                }`}
              >
                Right Thumb Zone
              </button>
            </div>
          </div>

          {/* Button Target Tabs + Quick Alignment Presets */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {(['jump', 'dash', 'slash'] as EditableHudButtonKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedBtn(key)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-game font-bold uppercase tracking-wider transition whitespace-nowrap ${
                    selectedBtn === key
                      ? 'bg-cyan-500 border-cyan-300 text-slate-950'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                  }`}
                >
                  {key}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => applyPreset('right')}
                className={`px-2 py-1 rounded-lg border text-[10px] font-cyber font-bold transition whitespace-nowrap ${
                  activePreset === 'right'
                    ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                    : 'bg-slate-900 border-slate-700 hover:border-cyan-400 text-slate-200'
                }`}
              >
                Right
              </button>
              <button
                type="button"
                onClick={() => applyPreset('left')}
                className={`px-2 py-1 rounded-lg border text-[10px] font-cyber font-bold transition whitespace-nowrap ${
                  activePreset === 'left'
                    ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                    : 'bg-slate-900 border-slate-700 hover:border-cyan-400 text-slate-200'
                }`}
              >
                Left
              </button>
              <button
                type="button"
                onClick={() => applyPreset('split')}
                className={`px-2 py-1 rounded-lg border text-[10px] font-cyber font-bold transition whitespace-nowrap ${
                  activePreset === 'split'
                    ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                    : 'bg-slate-900 border-slate-700 hover:border-cyan-400 text-slate-200'
                }`}
              >
                Split
              </button>
              <button
                type="button"
                onClick={handleResetDefault}
                className="px-2 py-1 rounded-lg bg-slate-900 border border-rose-500/45 hover:border-rose-400 text-[10px] font-cyber font-bold text-rose-200 flex items-center gap-1 transition whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Default</span>
              </button>
            </div>
          </div>

          {/* Selected Button Scale & Opacity Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-slate-800/80">
            <div>
              <div className="flex items-center justify-between text-[11px] font-cyber text-slate-300 mb-1">
                <span className="flex items-center gap-1 text-cyan-300 font-bold uppercase">
                  <Sliders className="w-3 h-3" />
                  {selectedBtn} Size
                </span>
                <span className="font-mono font-bold tabular-nums text-amber-300">
                  {activeTransform.scale.toFixed(2)}x
                </span>
              </div>
              <input
                type="range"
                aria-label={`${selectedBtn} button size`}
                min="0.75"
                max="1.45"
                step="0.01"
                value={activeTransform.scale}
                onChange={(e) => {
                  const val = clampTwoDecimals(parseFloat(e.target.value), 0.75, 1.45);
                  updateButtonTransform(selectedBtn, (prev) => ({
                    ...prev,
                    scale: val,
                  }));
                }}
                className="w-full accent-cyan-400 h-1.5 bg-slate-900 rounded-lg cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px] font-cyber text-slate-300 mb-1 gap-2">
                <span className="flex items-center gap-1 text-amber-300 font-bold uppercase">
                  <Eye className="w-3 h-3" />
                  {selectedBtn} Opacity
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono font-bold tabular-nums text-amber-300">
                    {Math.round(activeOpacity * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSyncOpacityToAll(activeOpacity)}
                    className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 hover:border-amber-400 text-[9px] font-cyber font-bold text-slate-300 hover:text-amber-200 transition whitespace-nowrap"
                    title="Apply this opacity to Jump, Dash, and Slash"
                  >
                    Sync All
                  </button>
                </div>
              </div>
              <input
                type="range"
                aria-label={`${selectedBtn} button opacity`}
                min="0.35"
                max="1"
                step="0.01"
                value={activeOpacity}
                onChange={(e) => {
                  const val = clampTwoDecimals(parseFloat(e.target.value), 0.35, 1.0);
                  updateButtonTransform(selectedBtn, (prev) => ({
                    ...prev,
                    opacity: val,
                  }));
                }}
                className="w-full accent-amber-400 h-1.5 bg-slate-900 rounded-lg cursor-pointer"
              />
            </div>
          </div>

          {/* Individual Action Button Opacity Sliders Strip */}
          <div className="grid grid-cols-3 gap-2 pt-1.5 border-t border-slate-800/80">
            {buttonConfigs.map((cfg) => {
              const btnOpacity = clampTwoDecimals(
                draft[cfg.key].opacity ?? draft.opacity,
                0.35,
                1.0
              );
              const isSelected = selectedBtn === cfg.key;
              return (
                <div
                  key={`opacity_${cfg.key}`}
                  onPointerDown={() => setSelectedBtn(cfg.key)}
                  className={`rounded-xl border px-2.5 py-1.5 transition ${
                    isSelected
                      ? 'border-amber-400/75 bg-slate-900/95'
                      : 'border-slate-800 bg-slate-950/80'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-cyber mb-1">
                    <span className={`font-bold uppercase ${cfg.accentTextClass}`}>
                      {cfg.label}
                    </span>
                    <span className="font-mono font-bold tabular-nums text-slate-200">
                      {Math.round(btnOpacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label={`${cfg.label} opacity`}
                    min="0.35"
                    max="1"
                    step="0.01"
                    value={btnOpacity}
                    onChange={(e) => {
                      const val = clampTwoDecimals(parseFloat(e.target.value), 0.35, 1.0);
                      setSelectedBtn(cfg.key);
                      updateButtonTransform(cfg.key, (prev) => ({
                        ...prev,
                        opacity: val,
                      }));
                    }}
                    className={`w-full h-1.5 bg-slate-900 rounded-lg cursor-pointer ${cfg.sliderClass}`}
                  />
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[10px] font-cyber text-slate-400">
            <span className="tabular-nums">
              Selected <strong className="text-white uppercase">{selectedBtn}</strong>: X{' '}
              <strong className="text-cyan-300">{activeTransform.xPct}%</strong> · Y{' '}
              <strong className="text-cyan-300">{activeTransform.yPct}%</strong>
            </span>
            <span className={draft.enabled ? 'text-emerald-300 font-bold' : 'text-slate-400'}>
              {resizingBtn
                ? `Resizing ${resizingBtn.toUpperCase()} (${draft[resizingBtn].scale.toFixed(2)}x)`
                : draft.enabled
                ? 'Custom Layout Active'
                : 'Using Standard Preset'}
            </span>
          </div>
        </div>
      </div>

      {/* Draggable & Corner-Resizable Live Touch Buttons */}
      {buttonConfigs.map((cfg) => {
        const tf = draft[cfg.key];
        const btnOpacity = clampTwoDecimals(tf.opacity ?? draft.opacity, 0.35, 1.0);
        const isSelected = selectedBtn === cfg.key;
        const isResizing = resizingBtn === cfg.key;
        return (
          <div
            key={cfg.key}
            role="button"
            tabIndex={0}
            aria-label={`${cfg.label} button layout handle`}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                setSelectedBtn(cfg.key);
              }
            }}
            onPointerDown={(e) => handleButtonPointerDown(cfg.key, e)}
            onPointerMove={(e) => handleButtonPointerMove(cfg.key, e)}
            onPointerUp={(e) => handleButtonPointerUp(cfg.key, e)}
            onPointerCancel={(e) => handleButtonPointerUp(cfg.key, e)}
            style={{
              left: `${tf.xPct}%`,
              top: `${tf.yPct}%`,
              opacity: btnOpacity,
              transform: `translate(-50%, -50%) scale(${tf.scale})`,
              touchAction: 'none',
            }}
            className={`fixed z-30 w-16 h-16 rounded-2xl border-2 bg-gradient-to-b ${cfg.bgClass} ${
              cfg.borderClass
            } flex flex-col items-center justify-center shadow-2xl cursor-grab active:cursor-grabbing ${
              isResizing
                ? 'ring-4 ring-cyan-300'
                : isSelected
                ? 'ring-4 ring-amber-300/80'
                : ''
            }`}
          >
            {cfg.icon}
            <span className="text-[10px] font-game uppercase font-extrabold tracking-wider mt-0.5">
              {cfg.label}
            </span>

            {/* Live Scale & Opacity Telemetry Badge */}
            <span className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-slate-950/95 border border-slate-600 text-[8px] font-mono font-bold text-amber-300 whitespace-nowrap">
              {tf.scale.toFixed(2)}x · {Math.round(btnOpacity * 100)}%
            </span>

            {/* Corner Drag-to-Resize Handle */}
            <button
              type="button"
              aria-label={`Drag to resize ${cfg.label} button`}
              title={`Drag corner handle to resize ${cfg.label}`}
              onPointerDown={(e) => handleResizePointerDown(cfg.key, e)}
              onPointerMove={(e) => handleResizePointerMove(cfg.key, e)}
              onPointerUp={(e) => handleResizePointerUp(cfg.key, e)}
              onPointerCancel={(e) => handleResizePointerUp(cfg.key, e)}
              style={{ touchAction: 'none' }}
              className={`absolute -bottom-2 -right-2 w-6 h-6 rounded-full border flex items-center justify-center shadow-lg cursor-nwse-resize transition ${
                isResizing
                  ? 'bg-cyan-300 border-white text-slate-950 scale-110'
                  : isSelected
                  ? 'bg-amber-400 border-slate-950 text-slate-950 hover:scale-110'
                  : 'bg-slate-950/95 border-slate-400 text-slate-200 hover:border-cyan-300 hover:text-cyan-200'
              }`}
            >
              <Maximize2 className="w-3 h-3" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
