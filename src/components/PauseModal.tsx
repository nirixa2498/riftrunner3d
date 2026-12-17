/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Home, Settings, Volume2, VolumeX, Move } from 'lucide-react';
import { LevelConfig } from '../types/game';
import { soundManager } from '../game/audio';
import { NativeAdPayload } from '../game/admob';
import { NativeAdCard } from './NativeAdCard';

interface PauseModalProps {
  levelConfig: LevelConfig;
  isMuted: boolean;
  onToggleMute: () => void;
  onResume: () => void;
  onRestart: () => void;
  onHome: () => void;
  onSettings: () => void;
  onOpenHudEditor?: () => void;
  onNativeFallbackAction?: (action?: NativeAdPayload['fallbackAction']) => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  levelConfig,
  isMuted,
  onToggleMute,
  onResume,
  onRestart,
  onHome,
  onSettings,
  onOpenHudEditor,
  onNativeFallbackAction,
}) => {
  const [isClosing, setIsClosing] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const triggerExitAction = (cb: () => void, soundKind: 'tap' | 'back' = 'tap') => {
    if (isClosing) return;
    soundManager.playUiClick(soundKind);
    setIsClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      cb();
    }, 160);
  };

  return (
    <div
      className={`absolute inset-0 z-40 bg-slate-950/85 backdrop-blur-none flex items-center justify-center p-3 sm:p-4 select-none pointer-events-auto transition-opacity duration-150 ${
        isClosing ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div
        className={`w-full max-w-sm max-h-[92dvh] overflow-y-auto rounded-2xl border border-slate-700/85 bg-slate-900/95 p-5 sm:p-6 shadow-2xl flex flex-col items-center text-center ${
          isClosing ? 'animate-hud-fade-out' : 'animate-hud-slide-in'
        }`}
      >
        <span className="text-[11px] font-cyber text-cyan-300 font-bold uppercase tracking-widest mb-1">
          Game Paused
        </span>
        <h2 className="font-game font-extrabold text-2xl text-white mb-0.5">
          {levelConfig.name}
        </h2>
        <p className="text-xs text-slate-400 mb-5 font-cyber">
          {levelConfig.subtitle}
        </p>

        <div className="flex flex-col gap-2.5 w-full">
          <button
            type="button"
            disabled={isClosing}
            onClick={() => triggerExitAction(onResume, 'tap')}
            className="w-full py-3 min-h-[44px] rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950 font-game font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 hover:brightness-110 active:scale-95 transition shadow-lg shadow-cyan-500/25 whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            Continue Run
          </button>

          <button
            type="button"
            disabled={isClosing}
            onClick={() => triggerExitAction(onRestart, 'tap')}
            className="w-full py-2.5 min-h-[42px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-game font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 active:scale-95 transition whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            Restart Level
          </button>

          <button
            type="button"
            disabled={isClosing}
            onClick={() => {
              soundManager.playUiClick('tap');
              onToggleMute();
            }}
            className={`w-full py-2.5 min-h-[40px] rounded-xl border font-cyber font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 active:scale-95 transition whitespace-nowrap ${
              isMuted
                ? 'bg-rose-950/75 border-rose-500/65 text-rose-200 hover:border-rose-400'
                : 'bg-emerald-950/60 border-emerald-500/55 text-emerald-200 hover:border-emerald-400'
            }`}
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-400" />
            )}
            <span>{isMuted ? 'Sound & SFX: Muted (Tap to Unmute)' : 'Sound & SFX: Active (Tap to Mute)'}</span>
          </button>

          <button
            type="button"
            disabled={isClosing}
            onClick={() => {
              soundManager.playUiClick('tap');
              onSettings();
            }}
            className="w-full py-2.5 min-h-[40px] rounded-xl bg-slate-950/90 border border-slate-700/80 hover:border-cyan-400 text-slate-200 font-cyber font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 active:scale-95 transition whitespace-nowrap"
          >
            <Settings className="w-4 h-4 text-cyan-400" />
            Settings &amp; Equalizer
          </button>

          {onOpenHudEditor && (
            <button
              type="button"
              disabled={isClosing}
              onClick={() => triggerExitAction(onOpenHudEditor, 'tap')}
              className="w-full py-2.5 min-h-[40px] rounded-xl bg-slate-950/90 border border-cyan-500/45 hover:border-cyan-400 text-cyan-200 font-cyber font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 active:scale-95 transition whitespace-nowrap"
            >
              <Move className="w-4 h-4 text-cyan-400" />
              Customize Touch HUD
            </button>
          )}

          <button
            type="button"
            disabled={isClosing}
            onClick={() => triggerExitAction(onHome, 'back')}
            className="w-full py-2.5 min-h-[40px] rounded-xl bg-slate-950/90 border border-slate-800 hover:border-slate-600 text-slate-300 font-cyber font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 active:scale-95 transition whitespace-nowrap"
          >
            <Home className="w-4 h-4" />
            Main Menu
          </button>
        </div>

        <NativeAdCard
          placement="pause_card"
          compact
          onFallbackAction={onNativeFallbackAction}
          className="w-full mt-3"
        />
      </div>
    </div>
  );
};
