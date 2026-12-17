/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useRef, useState } from 'react';
import {
  ArrowUp,
  Check,
  Hand,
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

  const [draft, setDraft] = useState<CustomHudLayout>(() => {
    const base = initialLayout || DEFAULT_CUSTOM_HUD_LAYOUT;
    return {
      enabled: true,
      opacity: base.opacity ?? DEFAULT_CUSTOM_HUD_LAYOUT.opacity,
      jump: { ...(base.jump || DEFAULT_CUSTOM_HUD_LAYOUT.jump) },
      dash: { ...(base.dash || DEFAULT_CUSTOM_HUD_LAYOUT.dash) },
      slash: { ...(base.slash || DEFAULT_CUSTOM_HUD_LAYOUT.slash) },
    };
  });

  const [selectedBtn, setSelectedBtn] = useState<EditableHudButtonKey>('jump');
  const [activePreset, setActivePreset] = useState<PresetKey | 'custom' | 'default'>(() =>
    initialLayout?.enabled ? 'custom' : 'default'
  );

  const updateButtonTransform = useCallback(
    (key: EditableHudButtonKey, updater: (prev: TouchButtonTransform) => TouchButtonTransform) => {
      setActivePreset('custom');
      setDraft((prev) => ({
        ...prev,
        enabled: true,
        [key]: updater(prev[key]),
      }));
    },
    []
  );

  const handleButtonPointerDown = (
    key: EditableHudButtonKey,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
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
    e: React.PointerEvent<HTMLButtonElement>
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
    e: React.PointerEvent<HTMLButtonElement>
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

  const applyPreset = (presetKey: PresetKey) => {
    const preset = PRESET_LAYOUTS[presetKey];
    setActivePreset(presetKey);
    setDraft((prev) => ({
      ...prev,
      enabled: true,
      jump: { ...preset.jump },
      dash: { ...preset.dash },
      slash: { ...preset.slash },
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

  const activeTransform = draft[selectedBtn];

  const buttonConfigs: Array<{
    key: EditableHudButtonKey;
    label: string;
    borderClass: string;
    bgClass: string;
    icon: React.ReactNode;
  }> = [
    {
      key: 'jump',
      label: 'Jump',
      borderClass: 'border-emerald-300',
      bgClass: 'from-emerald-500/90 to-teal-900/95 text-white shadow-emerald-500/35',
      icon: <ArrowUp className="w-6 h-6 stroke-[2.75]" />,
    },
    {
      key: 'dash',
      label: 'Dash',
      borderClass: 'border-cyan-300',
      bgClass: 'from-cyan-500/90 to-blue-900/95 text-white shadow-cyan-500/40',
      icon: <Zap className="w-6 h-6" />,
    },
    {
      key: 'slash',
      label: 'Slash',
      borderClass: 'border-rose-400',
      bgClass: 'from-rose-600/85 to-rose-950/95 text-rose-100 shadow-rose-950/60',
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
      <div className="relative z-20 max-w-xl mx-auto mt-[max(0.65rem,env(safe-area-inset-top))] px-3">
        <div className="rounded-2xl border border-cyan-500/50 bg-slate-950/95 p-3 sm:p-4 shadow-2xl space-y-3">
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
                  Drag any button anywhere on screen, then adjust size &amp; opacity.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onCancel}
                className="px-2.5 py-1.5 min-h-[36px] rounded-xl bg-slate-900 border border-slate-700 hover:border-slate-500 text-slate-300 hover:text-white text-xs font-cyber font-bold flex items-center gap-1 transition whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </button>
              <button
                type="button"
                onClick={() => onSave(draft)}
                className="px-3 py-1.5 min-h-[36px] rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-game font-black text-xs uppercase tracking-wider flex items-center gap-1 hover:brightness-110 active:scale-95 transition whitespace-nowrap shadow-md shadow-cyan-500/25"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save</span>
              </button>
            </div>
          </div>

          {/* One-Tap Ergonomic Thumb-Zone Snap Strip */}
          <div className="rounded-xl border border-emerald-500/35 bg-gradient-to-r from-emerald-950/45 via-slate-900/90 to-cyan-950/45 p-2 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleOneTapThumbSnap}
              className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-game font-black text-[11px] uppercase tracking-wider flex items-center gap-1.5 hover:brightness-110 active:scale-95 transition whitespace-nowrap shadow-md shadow-emerald-500/20"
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
                className={`px-2.5 py-1 rounded-lg border text-[10px] font-cyber font-bold transition whitespace-nowrap ${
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
                className={`px-2.5 py-1 rounded-lg border text-[10px] font-cyber font-bold transition whitespace-nowrap ${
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
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-game font-bold uppercase tracking-wider transition whitespace-nowrap ${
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

          {/* Selected Button Scale & Global Opacity Sliders */}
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
                min="0.75"
                max="1.45"
                step="0.05"
                value={activeTransform.scale}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  updateButtonTransform(selectedBtn, (prev) => ({
                    ...prev,
                    scale: val,
                  }));
                }}
                className="w-full accent-cyan-400 h-1.5 bg-slate-900 rounded-lg cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px] font-cyber text-slate-300 mb-1">
                <span className="text-cyan-300 font-bold uppercase">HUD Opacity</span>
                <span className="font-mono font-bold tabular-nums text-amber-300">
                  {Math.round(draft.opacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0.5"
                max="1"
                step="0.05"
                value={draft.opacity}
                onChange={(e) => {
                  const opacity = parseFloat(e.target.value);
                  setDraft((prev) => ({ ...prev, opacity }));
                }}
                className="w-full accent-amber-400 h-1.5 bg-slate-900 rounded-lg cursor-pointer"
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-[10px] font-cyber text-slate-400">
            <span className="tabular-nums">
              Selected <strong className="text-white uppercase">{selectedBtn}</strong>: X{' '}
              <strong className="text-cyan-300">{activeTransform.xPct}%</strong> · Y{' '}
              <strong className="text-cyan-300">{activeTransform.yPct}%</strong>
            </span>
            <span className={draft.enabled ? 'text-emerald-300 font-bold' : 'text-slate-400'}>
              {draft.enabled ? 'Custom Layout Active' : 'Using Standard Preset'}
            </span>
          </div>
        </div>
      </div>

      {/* Draggable Live Touch Buttons */}
      {buttonConfigs.map((cfg) => {
        const tf = draft[cfg.key];
        const isSelected = selectedBtn === cfg.key;
        return (
          <button
            key={cfg.key}
            type="button"
            onPointerDown={(e) => handleButtonPointerDown(cfg.key, e)}
            onPointerMove={(e) => handleButtonPointerMove(cfg.key, e)}
            onPointerUp={(e) => handleButtonPointerUp(cfg.key, e)}
            onPointerCancel={(e) => handleButtonPointerUp(cfg.key, e)}
            style={{
              left: `${tf.xPct}%`,
              top: `${tf.yPct}%`,
              opacity: draft.opacity,
              transform: `translate(-50%, -50%) scale(${tf.scale})`,
              touchAction: 'none',
            }}
            className={`fixed z-30 w-16 h-16 rounded-2xl border-2 bg-gradient-to-b ${cfg.bgClass} ${
              cfg.borderClass
            } flex flex-col items-center justify-center shadow-2xl cursor-grab active:cursor-grabbing ${
              isSelected ? 'ring-4 ring-amber-300/80' : ''
            }`}
          >
            {cfg.icon}
            <span className="text-[10px] font-game uppercase font-extrabold tracking-wider mt-0.5">
              {cfg.label}
            </span>
            <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-slate-950 border border-slate-600 text-[8px] font-mono font-bold text-amber-300 whitespace-nowrap">
              {tf.scale.toFixed(2)}x
            </span>
          </button>
        );
      })}
    </div>
  );
};
