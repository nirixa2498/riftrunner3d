/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ArrowLeft, Check, Globe2 } from 'lucide-react';
import { WorldThemeId } from '../types/game';
import { WORLD_THEME_PRESETS } from '../game/worldThemes';
import { NeonAuraOverlay } from './NeonAuraOverlay';

interface WorldThemeModalProps {
  selectedThemeId: WorldThemeId;
  onSelectTheme: (themeId: WorldThemeId) => void;
  onClose: () => void;
}

export const WorldThemeModal: React.FC<WorldThemeModalProps> = ({
  selectedThemeId,
  onSelectTheme,
  onClose,
}) => {
  return (
    <div className="cartoon-pro-max fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 backdrop-blur-none p-3 sm:p-6">
      <NeonAuraOverlay variant="menu" intensity={0.45} />

      <div className="relative z-10 w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-800 bg-slate-950/80">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-game font-bold text-xs uppercase tracking-wider transition whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
            <div>
              <h2 className="font-game font-black text-lg sm:text-xl text-white tracking-wide flex items-center gap-2">
                <Globe2 className="w-5 h-5 text-cyan-300 shrink-0" />
                3D World Themes
              </h2>
              <p className="text-xs text-slate-400">
                Choose the sky atmosphere, horizon fog, and track material palette for every run
              </p>
            </div>
          </div>
        </div>

        {/* Theme Grid */}
        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {WORLD_THEME_PRESETS.map((theme) => {
            const isSelected = theme.id === selectedThemeId;
            return (
              <div
                key={theme.id}
                className={`rounded-xl border p-4 flex flex-col justify-between gap-4 transition ${
                  isSelected
                    ? 'border-cyan-400 bg-slate-950/90 shadow-lg'
                    : 'border-slate-800 bg-slate-950/65 hover:border-slate-600'
                }`}
              >
                <div className="space-y-3">
                  {/* Live Sky-to-Horizon Swatch Bar */}
                  <div
                    className="h-24 rounded-lg border border-white/10 relative overflow-hidden flex items-end p-3"
                    style={{ background: theme.previewGradient }}
                  >
                    <span className="font-game font-black text-sm text-white drop-shadow">
                      {theme.name}
                    </span>
                  </div>

                  <div>
                    <div className="text-xs text-slate-400">
                      Sky Palette · Track & Curb Override
                    </div>
                    <p className="text-sm text-slate-200 mt-1">{theme.subtitle}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-800">
                  <span className="text-xs text-slate-400">
                    {isSelected ? 'Currently active in 3D preview' : 'Instant apply'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectTheme(theme.id)}
                    className={`px-4 py-2 min-h-[40px] rounded-xl font-game font-bold text-xs uppercase tracking-wider transition whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5" />}
                    {isSelected ? 'Selected' : 'Apply Theme'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
