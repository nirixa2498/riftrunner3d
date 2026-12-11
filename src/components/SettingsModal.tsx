/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ArrowLeft, Volume2, VolumeX, Monitor, Vibrate, Eye, Sliders, Headphones } from 'lucide-react';
import { UserSettings, GraphicQuality, HapticIntensity } from '../types/game';
import { vibrationManager } from '../game/vibration';

interface SettingsModalProps {
  settings: UserSettings;
  onUpdateSettings: (updater: (prev: UserSettings) => UserSettings) => void;
  onBack: () => void;
}

const HAPTIC_LEVELS: HapticIntensity[] = ['low', 'medium', 'high'];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdateSettings,
  onBack,
}) => {
  const vibrationSupported = vibrationManager.isSupported();

  const handleToggleVibration = () => {
    const nextValue = !settings.vibrationEnabled;
    vibrationManager.setEnabled(nextValue);
    if (nextValue) {
      vibrationManager.setIntensity(settings.hapticIntensity || 'medium');
      vibrationManager.vibrateTest();
    }
    onUpdateSettings((prev) => ({ ...prev, vibrationEnabled: nextValue }));
  };

  const handleHapticIntensityChange = (level: HapticIntensity) => {
    vibrationManager.setIntensity(level);
    onUpdateSettings((prev) => ({ ...prev, hapticIntensity: level }));
    if (settings.vibrationEnabled) {
      vibrationManager.vibrateTest();
    }
  };

  const currentIntensityIndex = Math.max(
    0,
    HAPTIC_LEVELS.indexOf(settings.hapticIntensity || 'medium')
  );

  return (
    <div className="absolute inset-0 z-40 bg-slate-950/90 backdrop-blur-none flex flex-col p-4 sm:p-8 overflow-y-auto select-none pointer-events-auto">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-800 max-w-2xl mx-auto w-full">
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 hover:text-white hover:border-cyan-400 text-sm font-cyber transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <h2 className="font-game font-extrabold text-2xl sm:text-3xl tracking-wider uppercase text-cyan-300">
          Game Settings
        </h2>

        <div className="w-16" />
      </div>

      <div className="max-w-2xl mx-auto w-full py-6 space-y-6">
        {/* Graphics Quality */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center gap-2 mb-3 text-cyan-400 font-cyber font-bold text-sm">
            <Monitor className="w-4 h-4" />
            3D Graphics Rendering Quality
          </div>
          <div className="grid grid-cols-3 gap-3">
            {(['low', 'medium', 'high'] as GraphicQuality[]).map((q) => (
              <button
                key={q}
                onClick={() => onUpdateSettings((prev) => ({ ...prev, graphicsQuality: q }))}
                className={`py-2.5 rounded-xl font-game font-bold text-xs uppercase tracking-wider border transition ${
                  settings.graphicsQuality === q
                    ? 'border-cyan-400 bg-cyan-950/60 text-white ring-1 ring-cyan-400'
                    : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                }`}
              >
                {q} Quality
              </button>
            ))}
          </div>
          <p className="text-[11px] text-slate-500 font-cyber mt-2">
            Low: Disables dynamic shadows &amp; bloom. High: Full PCF soft shadows, Rift Dash Bloom, and 2x pixel ratio.
          </p>
        </div>

        {/* Audio Controls */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-cyan-400 font-cyber font-bold text-sm">
              <Volume2 className="w-4 h-4" />
              Master Sound
            </span>
            <button
              onClick={() => onUpdateSettings((prev) => ({ ...prev, isMuted: !prev.isMuted }))}
              className={`px-3 py-1 rounded-xl text-xs font-cyber font-bold flex items-center gap-1.5 border transition ${
                settings.isMuted
                  ? 'bg-rose-950/60 border-rose-500/50 text-rose-300'
                  : 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300'
              }`}
            >
              {settings.isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              {settings.isMuted ? 'Muted' : 'Active'}
            </button>
          </div>

          {/* BGM Volume */}
          <div>
            <div className="flex justify-between text-xs font-cyber text-slate-300 mb-1">
              <span>Dynamic Synth Soundtrack (BGM)</span>
              <span>{Math.round(settings.bgmVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={settings.bgmVolume}
              onChange={(e) =>
                onUpdateSettings((prev) => ({ ...prev, bgmVolume: parseFloat(e.target.value) }))
              }
              className="w-full accent-cyan-400 h-1.5 bg-slate-950 rounded-lg cursor-pointer"
            />
          </div>

          {/* SFX Volume */}
          <div>
            <div className="flex justify-between text-xs font-cyber text-slate-300 mb-1">
              <span>Sound Effects (SFX)</span>
              <span>{Math.round(settings.sfxVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={settings.sfxVolume}
              onChange={(e) =>
                onUpdateSettings((prev) => ({ ...prev, sfxVolume: parseFloat(e.target.value) }))
              }
              className="w-full accent-cyan-400 h-1.5 bg-slate-950 rounded-lg cursor-pointer"
            />
          </div>

          {/* 8D Spatial Audio Toggle */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-800/70 gap-4">
            <div>
              <span className="flex items-center gap-2 text-cyan-400 font-cyber font-bold text-sm">
                <Headphones className="w-4 h-4" />
                8D Spatial Surround Audio
              </span>
              <p className="text-[11px] text-slate-400 font-cyber mt-0.5">
                360° stereo synth panning &amp; lane-directional effects (best with headphones).
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.spatial8dAudio}
              onClick={() =>
                onUpdateSettings((prev) => ({ ...prev, spatial8dAudio: !prev.spatial8dAudio }))
              }
              className={`relative w-12 h-6 rounded-full transition-colors border shrink-0 ${
                settings.spatial8dAudio
                  ? 'bg-cyan-500 border-cyan-300'
                  : 'bg-slate-800 border-slate-700'
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-white shadow transition-transform ${
                  settings.spatial8dAudio ? 'translate-x-7' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Haptic Vibration, Haptic Intensity Slider, Input Sensitivity & Runtime Telemetry */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-5">
          {/* Haptic Feedback Toggle */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <span className="flex items-center gap-2 text-cyan-400 font-cyber font-bold text-sm">
                <Vibrate className="w-4 h-4" />
                Haptic Vibration Feedback
              </span>
              <p className="text-[11px] text-slate-400 font-cyber mt-0.5">
                Tactile pulses on jumps, crystal pickups, dashes, and obstacle impacts.{' '}
                <span className={vibrationSupported ? 'text-emerald-400' : 'text-amber-400'}>
                  {vibrationSupported ? '(Device Supported)' : '(Browser/Desktop Unsupported)'}
                </span>
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {settings.vibrationEnabled && vibrationSupported && (
                <button
                  type="button"
                  onClick={() => vibrationManager.vibrateTest()}
                  className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 hover:border-cyan-400 text-[11px] font-cyber text-cyan-300 transition"
                >
                  Test
                </button>
              )}
              <button
                type="button"
                role="switch"
                aria-checked={settings.vibrationEnabled}
                onClick={handleToggleVibration}
                className={`relative w-12 h-6 rounded-full transition-colors border ${
                  settings.vibrationEnabled
                    ? 'bg-cyan-500 border-cyan-300'
                    : 'bg-slate-800 border-slate-700'
                }`}
              >
                <span
                  className={`block w-4 h-4 rounded-full bg-white shadow transition-transform ${
                    settings.vibrationEnabled ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Haptic Intensity Slider (Low / Medium / High) */}
          <div
            className={`space-y-2.5 pt-2 border-t border-slate-800/70 transition-opacity ${
              settings.vibrationEnabled ? 'opacity-100' : 'opacity-45 pointer-events-none'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-cyber">
              <span className="flex items-center gap-2 text-cyan-400 font-bold">
                <Vibrate className="w-3.5 h-3.5" />
                Haptic Intensity
              </span>
              <span className="text-amber-300 font-bold uppercase">
                {settings.hapticIntensity || 'medium'}
              </span>
            </div>

            <input
              type="range"
              min="0"
              max="2"
              step="1"
              value={currentIntensityIndex}
              onChange={(e) =>
                handleHapticIntensityChange(HAPTIC_LEVELS[Number(e.target.value)] || 'medium')
              }
              className="w-full accent-cyan-400 h-1.5 bg-slate-950 rounded-lg cursor-pointer"
            />

            <div className="grid grid-cols-3 gap-2">
              {HAPTIC_LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => handleHapticIntensityChange(lvl)}
                  className={`py-1.5 rounded-xl font-cyber font-bold text-[11px] uppercase border transition ${
                    (settings.hapticIntensity || 'medium') === lvl
                      ? 'border-cyan-400 bg-cyan-950/70 text-cyan-200'
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          {/* Touch Sensitivity Slider */}
          <div className="pt-2 border-t border-slate-800/70">
            <div className="flex justify-between text-xs font-cyber text-slate-300 mb-1">
              <span className="flex items-center gap-2 text-cyan-400 font-bold">
                <Sliders className="w-3.5 h-3.5" />
                Touch Steering Sensitivity
              </span>
              <span>{settings.joystickSensitivity.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min="0.6"
              max="1.8"
              step="0.1"
              value={settings.joystickSensitivity}
              onChange={(e) =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  joystickSensitivity: parseFloat(e.target.value),
                }))
              }
              className="w-full accent-cyan-400 h-1.5 bg-slate-950 rounded-lg cursor-pointer"
            />
          </div>

          {/* FPS Counter Toggle */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-800/70">
            <span className="flex items-center gap-2 text-cyan-400 font-cyber font-bold text-sm">
              <Eye className="w-4 h-4" />
              Show Runtime FPS Counter
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={settings.showFPS}
              onClick={() => onUpdateSettings((prev) => ({ ...prev, showFPS: !prev.showFPS }))}
              className={`relative w-12 h-6 rounded-full transition-colors border ${
                settings.showFPS
                  ? 'bg-cyan-500 border-cyan-300'
                  : 'bg-slate-800 border-slate-700'
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-white shadow transition-transform ${
                  settings.showFPS ? 'translate-x-7' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
