/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Play, RotateCcw, Home, Settings } from 'lucide-react';
import { LevelConfig } from '../types/game';

interface PauseModalProps {
  levelConfig: LevelConfig;
  onResume: () => void;
  onRestart: () => void;
  onHome: () => void;
  onSettings: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  levelConfig,
  onResume,
  onRestart,
  onHome,
  onSettings,
}) => {
  return (
    <div className="absolute inset-0 z-40 bg-slate-950/80 backdrop-blur-none flex items-center justify-center p-4 select-none pointer-events-auto">
      <div className="w-full max-w-sm rounded-3xl border border-slate-800 bg-slate-900/95 p-6 shadow-2xl flex flex-col items-center text-center">
        <span className="text-xs font-cyber text-cyan-400 font-bold uppercase tracking-widest mb-1">
          Mission Paused
        </span>
        <h2 className="font-game font-extrabold text-2xl text-white mb-1">
          {levelConfig.name}
        </h2>
        <p className="text-xs text-slate-400 mb-6 font-cyber">
          {levelConfig.subtitle}
        </p>

        <div className="flex flex-col gap-2.5 w-full">
          <button
            onClick={onResume}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-game font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 hover:brightness-110 active:scale-95 transition"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            Resume Run
          </button>

          <button
            onClick={onRestart}
            className="w-full py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-game font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 active:scale-95 transition"
          >
            <RotateCcw className="w-4 h-4" />
            Restart Level
          </button>

          <button
            onClick={onSettings}
            className="w-full py-2.5 rounded-2xl bg-slate-950/80 border border-slate-800 hover:border-slate-700 text-slate-300 font-cyber text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition"
          >
            <Settings className="w-4 h-4" />
            Settings
          </button>

          <button
            onClick={onHome}
            className="w-full py-2.5 rounded-2xl bg-slate-950/80 border border-slate-800 hover:border-slate-700 text-slate-400 font-cyber text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition"
          >
            <Home className="w-4 h-4" />
            Quit to Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};
