/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ArrowLeft,
  Volume2,
  VolumeX,
  Monitor,
  Vibrate,
  Eye,
  Sliders,
  Headphones,
  Activity,
  LayoutGrid,
  RotateCcw,
  AudioWaveform,
  Play,
  Move,
  Sparkles,
  Zap,
  Flame,
  Bell,
  Cloud,
  Coins,
  ArrowUp,
  ArrowLeftRight,
} from 'lucide-react';
import {
  AudioEqualizerPreset,
  AudioEqualizerSettings,
  UserSettings,
  GraphicQuality,
  HapticIntensity,
  ParticleLodLevel,
  ScreenShakeIntensity,
  HudButtonsPosition,
  HudButtonsElevation,
  HudMinimapPosition,
} from '../types/game';
import { vibrationManager } from '../game/vibration';
import { soundManager } from '../game/audio';
import {
  DEFAULT_AUDIO_EQUALIZER,
  DEFAULT_CUSTOM_HUD_LAYOUT,
  DEFAULT_REMINDER_SETTINGS,
} from '../game/storage';

interface SettingsModalProps {
  settings: UserSettings;
  onUpdateSettings: (updater: (prev: UserSettings) => UserSettings) => void;
  onOpenHudEditor?: () => void;
  onOpenCloudSync?: () => void;
  cloudUserEmail?: string | null;
  cloudSyncStatus?: 'idle' | 'syncing' | 'synced' | 'error';
  onTriggerTestReminder?: () => void;
  onBack: () => void;
}

const EQ_PRESETS: Array<{
  id: Exclude<AudioEqualizerPreset, 'custom'>;
  label: string;
  badge: string;
  description: string;
  values: Omit<AudioEqualizerSettings, 'preset'>;
}> = [
  {
    id: 'bass_boost',
    label: 'Bass Boost',
    badge: 'Heavy Punch',
    description: 'Deep sub-bass rumble & punch for dashes, ground slams and boss roars',
    values: { bassDb: 8.0, lowMidDb: 3.0, highMidDb: -1.0, trebleDb: 1.0, reverbDepth: 0.35 },
  },
  {
    id: 'crystal_highs',
    label: 'Crystal Highs',
    badge: 'Ultra Crisp',
    description: 'Sparkling crystal chimes, crisp atmosphere & ultra-clear high-frequency detail',
    values: { bassDb: -1.5, lowMidDb: 0.5, highMidDb: 5.0, trebleDb: 8.0, reverbDepth: 0.5 },
  },
  {
    id: 'immersive_8d',
    label: 'Immersive 8D',
    badge: '360° Spatial',
    description: '360° binaural surround space with rich stereo depth and arena reverb tail',
    values: { bassDb: 4.5, lowMidDb: 1.5, highMidDb: 4.0, trebleDb: 6.0, reverbDepth: 0.75 },
  },
  {
    id: 'balanced',
    label: 'Balanced',
    badge: 'Studio Flat',
    description: 'Flat studio reference curve with subtle spatial air and transparent tones',
    values: { bassDb: 0, lowMidDb: 0, highMidDb: 0, trebleDb: 0, reverbDepth: 0.25 },
  },
  {
    id: 'arcade_punch',
    label: 'Arcade Punch',
    badge: 'High Energy',
    description: 'V-shaped synth energy with wide sky arena echo and punchy rhythm',
    values: { bassDb: 5.5, lowMidDb: -2, highMidDb: 3.5, trebleDb: 5, reverbDepth: 0.55 },
  },
  {
    id: 'crystal_treble',
    label: 'Crystal Treble',
    badge: 'Bright',
    description: 'Sparkling high-end chimes and crisp atmospheric harmonics',
    values: { bassDb: -1.5, lowMidDb: 0, highMidDb: 4, trebleDb: 7, reverbDepth: 0.45 },
  },
];

const EQ_BANDS: Array<{
  key: 'bassDb' | 'lowMidDb' | 'highMidDb' | 'trebleDb';
  label: string;
  freq: string;
}> = [
  { key: 'bassDb', label: 'Bass', freq: '110 Hz' },
  { key: 'lowMidDb', label: 'Low-Mid', freq: '500 Hz' },
  { key: 'highMidDb', label: 'High-Mid', freq: '2.5 kHz' },
  { key: 'trebleDb', label: 'Treble', freq: '7.5 kHz' },
];

const HAPTIC_LEVELS: HapticIntensity[] = ['low', 'medium', 'high'];
const SHAKE_SLIDER_LEVELS: { id: Extract<ScreenShakeIntensity, 'off' | 'low' | 'cinematic'>; label: string }[] = [
  { id: 'off', label: 'Off' },
  { id: 'low', label: 'Low' },
  { id: 'cinematic', label: 'Cinematic' },
];
const PARTICLE_LOD_OPTIONS: { id: ParticleLodLevel; label: string; hint: string }[] = [
  { id: 'auto', label: 'Auto', hint: 'Adaptive FPS' },
  { id: 'low', label: 'Low', hint: '40% Density' },
  { id: 'medium', label: 'Medium', hint: '70% Density' },
  { id: 'high', label: 'High', hint: '100% Ultra' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdateSettings,
  onOpenHudEditor,
  onOpenCloudSync,
  cloudUserEmail = null,
  cloudSyncStatus = 'idle',
  onTriggerTestReminder,
  onBack,
}) => {
  const [activeTab, setActiveTab] = useState<'general' | 'equalizer'>('general');
  const [reminderStatusNote, setReminderStatusNote] = useState<string>('');
  const vibrationSupported = vibrationManager.isSupported();
  const eq = settings.audioEqualizer || DEFAULT_AUDIO_EQUALIZER;
  const reminders = settings.reminders || DEFAULT_REMINDER_SETTINGS;
  const shakeSliderIndex =
    settings.screenShakeIntensity === 'off'
      ? 0
      : settings.screenShakeIntensity === 'cinematic' || settings.screenShakeIntensity === 'high'
      ? 2
      : 1;
  const shakeDisplayLabel = SHAKE_SLIDER_LEVELS[shakeSliderIndex].label;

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

  const handleApplyEqPreset = (presetItem: (typeof EQ_PRESETS)[number]) => {
    const nextEq: AudioEqualizerSettings = {
      preset: presetItem.id,
      ...presetItem.values,
    };
    soundManager.setEqualizerSettings(nextEq);
    onUpdateSettings((prev) => ({
      ...prev,
      audioEqualizer: nextEq,
      spatial8dAudio: presetItem.id === 'immersive_8d' ? true : prev.spatial8dAudio,
    }));
    if (!settings.isMuted) {
      soundManager.playEqualizerPreview();
    }
  };

  const handleEqBandChange = (
    band: 'bassDb' | 'lowMidDb' | 'highMidDb' | 'trebleDb',
    value: number
  ) => {
    const nextEq: AudioEqualizerSettings = {
      ...(settings.audioEqualizer || DEFAULT_AUDIO_EQUALIZER),
      preset: 'custom',
      [band]: value,
    };
    soundManager.setEqualizerSettings(nextEq);
    onUpdateSettings((prev) => ({
      ...prev,
      audioEqualizer: nextEq,
    }));
  };

  const handleReverbChange = (reverbDepth: number) => {
    const current = settings.audioEqualizer || DEFAULT_AUDIO_EQUALIZER;
    const nextEq: AudioEqualizerSettings = {
      ...current,
      preset: current.preset === 'balanced' && reverbDepth === DEFAULT_AUDIO_EQUALIZER.reverbDepth ? 'balanced' : 'custom',
      reverbDepth,
    };
    soundManager.setEqualizerSettings(nextEq);
    onUpdateSettings((prev) => ({
      ...prev,
      audioEqualizer: nextEq,
    }));
  };

  const handleResetEq = () => {
    const resetEq: AudioEqualizerSettings = { ...DEFAULT_AUDIO_EQUALIZER };
    soundManager.setEqualizerSettings(resetEq);
    onUpdateSettings((prev) => ({
      ...prev,
      audioEqualizer: resetEq,
    }));
  };

  const currentIntensityIndex = Math.max(
    0,
    HAPTIC_LEVELS.indexOf(settings.hapticIntensity || 'medium')
  );

  return (
    <div className="cartoon-pro-max absolute inset-0 z-40 bg-slate-950/90 backdrop-blur-none flex flex-col p-4 sm:p-8 overflow-y-auto select-none pointer-events-auto">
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

      {/* Settings Category Tabs */}
      <div className="max-w-2xl mx-auto w-full pt-4">
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-900 border border-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab('general')}
            className={`py-2.5 px-3 rounded-xl font-game font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition whitespace-nowrap ${
              activeTab === 'general'
                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/25'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sliders className="w-4 h-4 shrink-0" />
            <span>General &amp; HUD</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('equalizer')}
            className={`py-2.5 px-3 rounded-xl font-game font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition whitespace-nowrap ${
              activeTab === 'equalizer'
                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/25'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <AudioWaveform className="w-4 h-4 shrink-0" />
            <span>Audio Equalizer</span>
          </button>
        </div>
      </div>

      <div className="max-w-2xl mx-auto w-full py-5 space-y-6">
        {activeTab === 'equalizer' && (
          <div className="space-y-5">
            {/* Equalizer Profile Presets & Sound Preview */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/65 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-cyan-400 font-cyber font-bold text-sm">
                    <AudioWaveform className="w-4 h-4" />
                    Sound Equalizer &amp; Spatial Reverb Preview
                  </div>
                  <p className="text-[11px] text-slate-400 font-cyber mt-0.5">
                    Shape low-end impact, vocal-range clarity, crystal sparkle, and arena reverb in real time.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleResetEq}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 hover:border-cyan-400 text-xs font-cyber font-bold text-slate-300 hover:text-white transition whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Flat
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (settings.isMuted) {
                        onUpdateSettings((prev) => ({ ...prev, isMuted: false }));
                        soundManager.setMute(false);
                      }
                      soundManager.setEqualizerSettings(eq);
                      soundManager.playEqualizerPreview();
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-400 text-slate-950 font-game font-black text-xs uppercase tracking-wider hover:brightness-110 active:scale-95 transition whitespace-nowrap shadow-lg shadow-cyan-500/20"
                  >
                    <Play className="w-3.5 h-3.5 fill-slate-950" />
                    Preview Sound
                  </button>
                </div>
              </div>

              {/* Quick-Toggle Preset Cards */}
              <div className="space-y-2">
                <div className="text-xs font-cyber font-bold uppercase tracking-wider text-slate-300 flex items-center justify-between">
                  <span>Quick-Toggle Equalizer Presets</span>
                  <span className="text-cyan-400 text-[11px]">Instant One-Tap Switch</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {EQ_PRESETS.filter((p) => p.id !== 'crystal_treble').map((preset) => {
                    const isActive =
                      eq.preset === preset.id ||
                      (preset.id === 'crystal_highs' && eq.preset === 'crystal_treble');
                    const IconComp =
                      preset.id === 'bass_boost'
                        ? Zap
                        : preset.id === 'crystal_highs'
                        ? Sparkles
                        : preset.id === 'immersive_8d'
                        ? Headphones
                        : preset.id === 'arcade_punch'
                        ? Flame
                        : Sliders;

                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleApplyEqPreset(preset)}
                        className={`p-3 rounded-2xl border text-left transition flex flex-col justify-between gap-1.5 ${
                          isActive
                            ? 'border-cyan-400 bg-gradient-to-br from-cyan-950/80 to-slate-900 text-white ring-1 ring-cyan-400 shadow-lg shadow-cyan-500/20'
                            : 'border-slate-800 bg-slate-950/80 text-slate-300 hover:text-white hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className="flex items-center gap-1.5 font-game font-bold text-xs sm:text-sm">
                            <IconComp
                              className={`w-4 h-4 ${isActive ? 'text-cyan-300' : 'text-slate-400'}`}
                            />
                            {preset.label}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-cyber font-bold uppercase tracking-wide ${
                              isActive
                                ? 'bg-cyan-400 text-slate-950'
                                : 'bg-slate-900 text-slate-400 border border-slate-800'
                            }`}
                          >
                            {preset.badge}
                          </span>
                        </div>
                        <p className="text-[11px] font-cyber text-slate-400 leading-tight">
                          {preset.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="text-[11px] font-cyber text-slate-400">
                Active Profile:{' '}
                <span className="text-amber-300 font-bold uppercase">
                  {eq.preset === 'custom'
                    ? 'Custom Tuned'
                    : EQ_PRESETS.find((p) => p.id === eq.preset)?.label || 'Balanced'}
                </span>
                {' · '}
                {EQ_PRESETS.find((p) => p.id === eq.preset)?.description ||
                  'Custom frequency response & spatial depth'}
              </div>

              {/* Live Frequency Curve Bar Preview */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-4">
                <div className="grid grid-cols-4 gap-3 items-end h-28">
                  {EQ_BANDS.map((band) => {
                    const db = eq[band.key];
                    const heightPct = Math.round(((db + 12) / 24) * 100);
                    return (
                      <div key={band.key} className="flex flex-col items-center gap-1.5 h-full justify-end">
                        <span className="text-[11px] font-mono font-bold tabular-nums text-cyan-300">
                          {db > 0 ? `+${db.toFixed(1)}` : db.toFixed(1)} dB
                        </span>
                        <div className="w-8 sm:w-10 h-16 rounded-lg bg-slate-900 border border-slate-800 relative overflow-hidden flex items-end justify-center">
                          <div
                            style={{ height: `${Math.max(8, heightPct)}%` }}
                            className={`w-full transition-all duration-150 ${
                              db > 0
                                ? 'bg-gradient-to-t from-cyan-500 to-amber-300'
                                : db < 0
                                ? 'bg-gradient-to-t from-sky-700 to-cyan-500'
                                : 'bg-cyan-500/80'
                            }`}
                          />
                        </div>
                        <span className="text-[10px] font-cyber font-bold text-slate-300 whitespace-nowrap">
                          {band.freq}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 4-Band Frequency Sliders + Spatial Reverb Depth */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/65 p-5 space-y-4">
              {EQ_BANDS.map((band) => {
                const val = eq[band.key];
                return (
                  <div key={band.key}>
                    <div className="flex justify-between text-xs font-cyber text-slate-300 mb-1">
                      <span>
                        {band.label} <span className="text-slate-500">({band.freq})</span>
                      </span>
                      <span className="font-mono font-bold tabular-nums text-cyan-300">
                        {val > 0 ? `+${val.toFixed(1)}` : val.toFixed(1)} dB
                      </span>
                    </div>
                    <input
                      type="range"
                      min="-12"
                      max="12"
                      step="0.5"
                      value={val}
                      onChange={(e) => handleEqBandChange(band.key, parseFloat(e.target.value))}
                      className="w-full accent-cyan-400 h-1.5 bg-slate-950 rounded-lg cursor-pointer"
                    />
                  </div>
                );
              })}

              <div className="pt-3 border-t border-slate-800/80">
                <div className="flex justify-between text-xs font-cyber text-slate-300 mb-1">
                  <span className="flex items-center gap-2 text-cyan-400 font-bold">
                    <Headphones className="w-3.5 h-3.5" />
                    Spatial Sound Reverb Depth
                  </span>
                  <span className="font-mono font-bold tabular-nums text-amber-300">
                    {Math.round(eq.reverbDepth * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={eq.reverbDepth}
                  onChange={(e) => handleReverbChange(parseFloat(e.target.value))}
                  className="w-full accent-amber-400 h-1.5 bg-slate-950 rounded-lg cursor-pointer"
                />
                <p className="text-[11px] text-slate-400 font-cyber mt-1.5">
                  Adjusts stereo arena echo tail applied to synth soundtracks, jumps, chimes, and impacts.
                </p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'general' && (
          <>
            {onOpenCloudSync && (
              <div className="rounded-2xl border border-cyan-500/45 bg-gradient-to-r from-slate-900 via-cyan-950/35 to-slate-900 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-cyan-300 font-cyber font-bold text-sm">
                    <Cloud className="w-4 h-4 shrink-0" />
                    <span>Cloud Save Synchronization</span>
                  </div>
                  <p className="text-[11px] font-cyber text-slate-300 mt-0.5 truncate">
                    {cloudUserEmail
                      ? `Connected as ${cloudUserEmail} (${cloudSyncStatus === 'synced' ? 'Backed up' : cloudSyncStatus})`
                      : 'Sign in with Google to sync coins, levels, heroes & streaks across devices.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playUiClick('tap');
                    onOpenCloudSync();
                  }}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-400 text-slate-950 font-game font-black text-xs uppercase tracking-wider hover:brightness-110 active:scale-95 transition whitespace-nowrap shrink-0"
                >
                  {cloudUserEmail ? 'Manage Sync' : 'Connect Cloud'}
                </button>
              </div>
            )}

            {/* Graphics Quality & Dynamic Particle LOD */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
              <div>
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
                <p className="text-[11px] text-slate-400 font-cyber mt-2">
                  Low: Disables dynamic shadows &amp; bloom. High: Full PCF soft shadows, Rift Dash Bloom, and crisp 2x pixel ratio.
                </p>
              </div>

              {/* Dynamic Particle Level-of-Detail (LOD) Scaler */}
              <div className="pt-3 border-t border-slate-800/70 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-cyber">
                  <span className="flex items-center gap-2 text-cyan-400 font-bold">
                    <Sparkles className="w-3.5 h-3.5" />
                    Dynamic Particle LOD Scaler
                  </span>
                  <span className="text-amber-300 font-bold uppercase">
                    {settings.particleLod || 'auto'}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PARTICLE_LOD_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          particleLod: opt.id,
                        }))
                      }
                      className={`py-2 px-2 rounded-xl border text-center transition ${
                        (settings.particleLod || 'auto') === opt.id
                          ? 'border-cyan-400 bg-cyan-950/75 text-white ring-1 ring-cyan-400'
                          : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                      }`}
                    >
                      <div className="font-game font-bold text-xs uppercase">{opt.label}</div>
                      <div className="text-[10px] font-cyber opacity-80">{opt.hint}</div>
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-400 font-cyber">
                  Dynamically scales meteor showers, solar storm plasma, weather &amp; trail particles to hold 60fps on mobile devices.
                </p>
              </div>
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

          {/* Individual Coin & Jump SFX Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-800/70">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/75 p-3">
              <div className="min-w-0">
                <span className="flex items-center gap-1.5 text-amber-300 font-cyber font-bold text-xs">
                  <Coins className="w-3.5 h-3.5 shrink-0" />
                  Coin Pickup Sounds
                </span>
                <p className="text-[11px] text-slate-400 font-cyber mt-0.5 leading-snug">
                  Play chime audio when collecting Sky Coins.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-label="Coin Pickup Sounds"
                aria-checked={settings.coinSfxEnabled !== false}
                onClick={() => {
                  const next = settings.coinSfxEnabled === false;
                  soundManager.setCoinSfxEnabled(next);
                  onUpdateSettings((prev) => ({ ...prev, coinSfxEnabled: next }));
                  if (next && !settings.isMuted) {
                    soundManager.playCoin();
                  }
                }}
                className={`relative w-12 h-6 rounded-full transition-colors border shrink-0 ${
                  settings.coinSfxEnabled !== false
                    ? 'bg-cyan-500 border-cyan-300'
                    : 'bg-slate-800 border-slate-700'
                }`}
              >
                <span
                  className={`block w-4 h-4 rounded-full bg-white shadow transition-transform ${
                    settings.coinSfxEnabled !== false ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/75 p-3">
              <div className="min-w-0">
                <span className="flex items-center gap-1.5 text-emerald-300 font-cyber font-bold text-xs">
                  <ArrowUp className="w-3.5 h-3.5 shrink-0" />
                  Jump &amp; Double-Jump SFX
                </span>
                <p className="text-[11px] text-slate-400 font-cyber mt-0.5 leading-snug">
                  Play boost synth audio on jumps and sky pads.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-label="Jump & Double-Jump SFX"
                aria-checked={settings.jumpSfxEnabled !== false}
                onClick={() => {
                  const next = settings.jumpSfxEnabled === false;
                  soundManager.setJumpSfxEnabled(next);
                  onUpdateSettings((prev) => ({ ...prev, jumpSfxEnabled: next }));
                  if (next && !settings.isMuted) {
                    soundManager.playJump();
                  }
                }}
                className={`relative w-12 h-6 rounded-full transition-colors border shrink-0 ${
                  settings.jumpSfxEnabled !== false
                    ? 'bg-cyan-500 border-cyan-300'
                    : 'bg-slate-800 border-slate-700'
                }`}
              >
                <span
                  className={`block w-4 h-4 rounded-full bg-white shadow transition-transform ${
                    settings.jumpSfxEnabled !== false ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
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

          {/* Quick-Toggle Audio Equalizer Presets */}
          <div className="pt-3 border-t border-slate-800/70 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-cyan-400 font-cyber font-bold text-xs uppercase tracking-wider">
                <Sliders className="w-3.5 h-3.5" />
                Quick Audio Presets &amp; Dropdown
              </span>
              <button
                type="button"
                onClick={() => setActiveTab('equalizer')}
                className="text-[11px] font-cyber font-bold text-cyan-400 hover:text-cyan-300 underline"
              >
                Advanced Equalizer &amp; Sliders →
              </button>
            </div>

            {/* Quick-Switch Dropdown */}
            <div>
              <label className="block text-[11px] font-cyber text-slate-400 mb-1">
                Select Audio Profile Preset:
              </label>
              <select
                value={eq.preset}
                onChange={(e) => {
                  const presetId = e.target.value as AudioEqualizerPreset;
                  const found = EQ_PRESETS.find((p) => p.id === presetId);
                  if (found) {
                    handleApplyEqPreset(found);
                  }
                }}
                className="w-full bg-slate-950 border border-slate-700 hover:border-cyan-400 text-white rounded-xl px-3 py-2 text-xs font-cyber font-bold focus:outline-none focus:ring-1 focus:ring-cyan-400 cursor-pointer"
              >
                <option value="arcade_punch">Arcade Punch (High Energy V-Shape)</option>
                <option value="bass_boost">Spatial Bass (Deep Sub-Bass Rumble)</option>
                <option value="crystal_highs">Cinematic Rift (Ultra Crisp Sparkling Chimes)</option>
                <option value="immersive_8d">Immersive 8D (360° Surround Reverb)</option>
                <option value="balanced">Balanced (Studio Flat)</option>
                <option value="custom">Custom Tuned</option>
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'arcade_punch', label: 'Arcade Punch', icon: Flame, sub: 'High Energy' },
                { id: 'bass_boost', label: 'Spatial Bass', icon: Zap, sub: 'Deep Sub-Bass' },
                { id: 'crystal_highs', label: 'Cinematic Rift', icon: Sparkles, sub: 'Ultra Crisp' },
              ].map((item) => {
                const isSelected = eq.preset === item.id;
                const IconComp = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      const p = EQ_PRESETS.find((x) => x.id === item.id);
                      if (p) handleApplyEqPreset(p);
                    }}
                    className={`py-2 px-2.5 rounded-xl border flex flex-col items-start gap-1 transition text-left ${
                      isSelected
                        ? 'border-cyan-400 bg-cyan-950/80 text-white shadow-md shadow-cyan-500/20 ring-1 ring-cyan-400'
                        : 'border-slate-800 bg-slate-950 text-slate-300 hover:text-white hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 w-full justify-between">
                      <span className="flex items-center gap-1 font-game font-bold text-xs">
                        <IconComp
                          className={`w-3.5 h-3.5 ${isSelected ? 'text-cyan-300' : 'text-slate-400'}`}
                        />
                        {item.label}
                      </span>
                      {isSelected && (
                        <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                      )}
                    </div>
                    <span className="text-[10px] font-cyber text-slate-400">{item.sub}</span>
                  </button>
                );
              })}
            </div>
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

          {/* Camera Shake Intensity Slider (Off / Low / Cinematic) */}
          <div className="space-y-2.5 pt-2 border-t border-slate-800/70">
            <div className="flex items-center justify-between text-xs font-cyber">
              <span className="flex items-center gap-2 text-cyan-400 font-bold">
                <Activity className="w-3.5 h-3.5" />
                Camera Shake Intensity
              </span>
              <span className="text-amber-300 font-bold uppercase">
                {shakeDisplayLabel}
              </span>
            </div>

            <input
              type="range"
              aria-label="Camera Shake Intensity"
              min="0"
              max="2"
              step="1"
              value={shakeSliderIndex}
              onChange={(e) => {
                const selected = SHAKE_SLIDER_LEVELS[Number(e.target.value)] || SHAKE_SLIDER_LEVELS[1];
                onUpdateSettings((prev) => ({
                  ...prev,
                  screenShakeIntensity: selected.id,
                }));
              }}
              className="w-full accent-cyan-400 h-1.5 bg-slate-950 rounded-lg cursor-pointer"
            />

            <div className="grid grid-cols-3 gap-2">
              {SHAKE_SLIDER_LEVELS.map((lvl) => (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() =>
                    onUpdateSettings((prev) => ({
                      ...prev,
                      screenShakeIntensity: lvl.id,
                    }))
                  }
                  className={`py-1.5 rounded-xl font-cyber font-bold text-[11px] uppercase border transition whitespace-nowrap ${
                    shakeDisplayLabel === lvl.label
                      ? 'border-cyan-400 bg-cyan-950/70 text-cyan-200'
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                  }`}
                >
                  {lvl.label}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-400 font-cyber">
              Scales camera tremor during obstacle impacts, supersonic Rift Dashes, boss roars, and combo surges.
            </p>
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

          {/* Invert Touch Controls (Movement) Toggle */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-800/70 gap-4">
            <div>
              <span className="flex items-center gap-2 text-cyan-400 font-cyber font-bold text-sm">
                <ArrowLeftRight className="w-4 h-4" />
                Invert Touch Controls (Movement)
              </span>
              <p className="text-[11px] text-slate-400 font-cyber mt-0.5">
                Swaps left and right touch swipe directions for horizontal lane movement.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-label="Invert Touch Controls (Movement)"
              aria-checked={Boolean(settings.invertTouchControls)}
              onClick={() => {
                soundManager.playUiClick('tap');
                onUpdateSettings((prev) => ({
                  ...prev,
                  invertTouchControls: !prev.invertTouchControls,
                }));
              }}
              className={`relative w-12 h-6 rounded-full transition-colors border shrink-0 ${
                settings.invertTouchControls
                  ? 'bg-cyan-500 border-cyan-300'
                  : 'bg-slate-800 border-slate-700'
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-white shadow transition-transform ${
                  settings.invertTouchControls ? 'translate-x-7' : 'translate-x-1'
                }`}
              />
            </button>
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

        {/* Daily Quest & Login Streak Reset Reminder Scheduling */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <span className="flex items-center gap-2 text-cyan-400 font-cyber font-bold text-sm">
                <Bell className="w-4 h-4" />
                Quest &amp; Streak Reset Reminders
              </span>
              <p className="text-[11px] text-slate-400 font-cyber mt-0.5">
                Schedule local &amp; push alerts before your daily missions or login streak expires at midnight.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={reminders.enabled}
              onClick={async () => {
                const nextEnabled = !reminders.enabled;
                if (
                  nextEnabled &&
                  typeof Notification !== 'undefined' &&
                  Notification.permission === 'default'
                ) {
                  try {
                    const res = await Notification.requestPermission();
                    setReminderStatusNote(
                      res === 'granted'
                        ? 'System push alerts granted!'
                        : 'Using in-app alert banners.'
                    );
                  } catch {
                    setReminderStatusNote('Using in-app alert banners.');
                  }
                } else {
                  setReminderStatusNote(
                    nextEnabled ? 'Local reminder schedule active.' : 'Reminders paused.'
                  );
                }
                onUpdateSettings((prev) => ({
                  ...prev,
                  reminders: {
                    ...(prev.reminders || DEFAULT_REMINDER_SETTINGS),
                    enabled: nextEnabled,
                  },
                }));
              }}
              className={`relative w-12 h-6 rounded-full transition-colors border shrink-0 ${
                reminders.enabled
                  ? 'bg-cyan-500 border-cyan-300'
                  : 'bg-slate-800 border-slate-700'
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-white shadow transition-transform ${
                  reminders.enabled ? 'translate-x-7' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div
            className={`grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800/70 transition-opacity ${
              reminders.enabled ? 'opacity-100' : 'opacity-50'
            }`}
          >
            <div>
              <label className="block text-[11px] font-cyber font-bold text-slate-300 mb-1">
                Daily Reminder Time
              </label>
              <select
                value={reminders.reminderHour}
                onChange={(e) =>
                  onUpdateSettings((prev) => ({
                    ...prev,
                    reminders: {
                      ...(prev.reminders || DEFAULT_REMINDER_SETTINGS),
                      reminderHour: Number(e.target.value),
                    },
                  }))
                }
                className="w-full bg-slate-950 border border-slate-700 hover:border-cyan-400 text-white rounded-xl px-3 py-2 text-xs font-cyber font-bold cursor-pointer"
              >
                <option value={18}>18:00 Local Time (Evening Check)</option>
                <option value={20}>20:00 Local Time (Prime Window)</option>
                <option value={22}>22:00 Local Time (Last Call)</option>
                <option value={23}>23:00 Local Time (Final Hour)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-cyber font-bold text-slate-300 mb-1">
                Streak Expiry Warning Lead
              </label>
              <select
                value={reminders.leadHoursBeforeReset}
                onChange={(e) =>
                  onUpdateSettings((prev) => ({
                    ...prev,
                    reminders: {
                      ...(prev.reminders || DEFAULT_REMINDER_SETTINGS),
                      leadHoursBeforeReset: Number(e.target.value),
                    },
                  }))
                }
                className="w-full bg-slate-950 border border-slate-700 hover:border-cyan-400 text-white rounded-xl px-3 py-2 text-xs font-cyber font-bold cursor-pointer"
              >
                <option value={2}>2 Hours Before Midnight Reset</option>
                <option value={4}>4 Hours Before Midnight Reset</option>
                <option value={6}>6 Hours Before Midnight Reset</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-[11px] font-cyber text-slate-400">
              {reminderStatusNote ||
                (reminders.enabled
                  ? `Scheduled daily at ${String(reminders.reminderHour).padStart(2, '0')}:00 (${reminders.leadHoursBeforeReset}h reset lead).`
                  : 'Turn on to protect consecutive login & quest streaks.')}
            </span>
            <button
              type="button"
              onClick={() => {
                soundManager.playUiClick('tap');
                if (onTriggerTestReminder) {
                  onTriggerTestReminder();
                }
                setReminderStatusNote('Test reminder triggered!');
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-950 border border-cyan-500/55 hover:border-cyan-300 text-cyan-300 hover:text-white text-xs font-cyber font-bold transition whitespace-nowrap"
            >
              Send Test Alert
            </button>
          </div>
        </div>

        {/* Customizable HUD Layout & Controls Placement */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-cyan-400 font-cyber font-bold text-sm">
              <LayoutGrid className="w-4 h-4" />
              Customizable HUD &amp; Button Layout
            </span>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  hudButtonsPosition: 'right',
                  hudButtonsElevation: 'standard',
                  hudMinimapPosition: 'top-right',
                  customHudLayout: {
                    enabled: false,
                    opacity: DEFAULT_CUSTOM_HUD_LAYOUT.opacity,
                    jump: { ...DEFAULT_CUSTOM_HUD_LAYOUT.jump },
                    dash: { ...DEFAULT_CUSTOM_HUD_LAYOUT.dash },
                    slash: { ...DEFAULT_CUSTOM_HUD_LAYOUT.slash },
                  },
                }))
              }
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 hover:border-cyan-400 text-[11px] font-cyber font-bold text-slate-300 hover:text-white transition whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              Reset Default
            </button>
          </div>

          {onOpenHudEditor && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cyan-500/45 bg-cyan-950/35 p-3">
              <div className="min-w-0">
                <div className="text-xs font-game font-bold text-white flex items-center gap-1.5">
                  <Move className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                  <span>Interactive Drag &amp; Resize HUD Editor</span>
                </div>
                <p className="text-[11px] font-cyber text-slate-300 mt-0.5">
                  {settings.customHudLayout?.enabled
                    ? `Custom Drag Positions Active (${Math.round((settings.customHudLayout.opacity ?? 0.95) * 100)}% Opacity)`
                    : 'Drag Jump, Dash & Slash buttons anywhere on screen and scale them freely.'}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {settings.customHudLayout?.enabled && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings((prev) => ({
                        ...prev,
                        customHudLayout: {
                          ...(prev.customHudLayout || DEFAULT_CUSTOM_HUD_LAYOUT),
                          enabled: false,
                        },
                      }))
                    }
                    className="px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 hover:border-slate-500 text-[11px] font-cyber font-bold text-slate-300 hover:text-white transition whitespace-nowrap"
                  >
                    Use Preset
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenHudEditor}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-400 text-slate-950 font-game font-black text-xs uppercase tracking-wider hover:brightness-110 active:scale-95 transition whitespace-nowrap shadow-md shadow-cyan-500/25"
                >
                  Open HUD Editor
                </button>
              </div>
            </div>
          )}

          {/* Interactive Live Layout Mini-Preview */}
          {(() => {
            const btnPos: HudButtonsPosition = settings.hudButtonsPosition || 'right';
            const btnElev: HudButtonsElevation = settings.hudButtonsElevation || 'standard';
            const mapPos: HudMinimapPosition = settings.hudMinimapPosition || 'top-right';
            return (
              <div className="relative h-28 rounded-xl border border-slate-700/80 bg-slate-950 overflow-hidden p-2">
                {/* Center 3-lane track guide (always unobstructed) */}
                <div className="absolute inset-x-1/3 inset-y-2 border-x border-dashed border-cyan-500/20 flex items-center justify-center">
                  <span className="text-[9px] font-cyber uppercase tracking-wider text-slate-600">
                    Clear 3D Track
                  </span>
                </div>

                {/* Top-Left HP Bar indicator */}
                <div className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-[8px] font-cyber text-rose-300">
                  HP · Combo
                </div>

                {/* Top-Right Pause/Audio indicator */}
                <div className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-[8px] font-cyber text-slate-300">
                  Score · Pause
                </div>

                {/* Minimap & Quests Widget preview */}
                {mapPos !== 'hidden' && (
                  <div
                    className={`absolute px-2 py-1 rounded bg-cyan-950/85 border border-cyan-400/70 text-[8px] font-cyber font-bold text-cyan-200 ${
                      mapPos === 'top-right'
                        ? 'top-8 right-2'
                        : mapPos === 'top-left'
                        ? 'top-8 left-2'
                        : 'bottom-2 left-2'
                    }`}
                  >
                    Minimap · Quests
                  </div>
                )}

                {/* Action Buttons preview */}
                {btnPos === 'right' && (
                  <div
                    className={`absolute right-2 flex items-center gap-1 ${
                      btnElev === 'raised' ? 'bottom-5' : 'bottom-2'
                    }`}
                  >
                    <span className="px-1.5 py-0.5 rounded bg-rose-900/90 border border-rose-400/70 text-[8px] font-cyber text-rose-100">
                      Slash
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-900/90 border border-emerald-400/70 text-[8px] font-cyber text-emerald-100">
                      Jump
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-cyan-900/90 border border-cyan-400/70 text-[8px] font-cyber text-cyan-100">
                      Dash
                    </span>
                  </div>
                )}
                {btnPos === 'left' && (
                  <div
                    className={`absolute left-2 flex items-center gap-1 ${
                      btnElev === 'raised' ? 'bottom-5' : 'bottom-2'
                    }`}
                  >
                    <span className="px-1.5 py-0.5 rounded bg-cyan-900/90 border border-cyan-400/70 text-[8px] font-cyber text-cyan-100">
                      Dash
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-900/90 border border-emerald-400/70 text-[8px] font-cyber text-emerald-100">
                      Jump
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-rose-900/90 border border-rose-400/70 text-[8px] font-cyber text-rose-100">
                      Slash
                    </span>
                  </div>
                )}
                {btnPos === 'split' && (
                  <>
                    <div
                      className={`absolute left-2 ${
                        btnElev === 'raised' ? 'bottom-5' : 'bottom-2'
                      }`}
                    >
                      <span className="px-1.5 py-0.5 rounded bg-rose-900/90 border border-rose-400/70 text-[8px] font-cyber text-rose-100">
                        Slash
                      </span>
                    </div>
                    <div
                      className={`absolute right-2 flex items-center gap-1 ${
                        btnElev === 'raised' ? 'bottom-5' : 'bottom-2'
                      }`}
                    >
                      <span className="px-1.5 py-0.5 rounded bg-emerald-900/90 border border-emerald-400/70 text-[8px] font-cyber text-emerald-100">
                        Jump
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-cyan-900/90 border border-cyan-400/70 text-[8px] font-cyber text-cyan-100">
                        Dash
                      </span>
                    </div>
                  </>
                )}
              </div>
            );
          })()}

          {/* On-Screen Action Buttons Side */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-cyber text-slate-300">
              <span className="text-cyan-400 font-bold">On-Screen Action Buttons</span>
              <span className="text-amber-300 font-bold uppercase">
                {settings.hudButtonsPosition || 'right'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'right', label: 'Right-Handed' },
                  { id: 'left', label: 'Left-Handed' },
                  { id: 'split', label: 'Split Hands' },
                ] as { id: HudButtonsPosition; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    onUpdateSettings((prev) => ({ ...prev, hudButtonsPosition: opt.id }))
                  }
                  className={`py-2 px-2 rounded-xl font-cyber font-bold text-[11px] border transition whitespace-nowrap ${
                    (settings.hudButtonsPosition || 'right') === opt.id
                      ? 'border-cyan-400 bg-cyan-950/70 text-white'
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Button Vertical Height */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-cyber text-slate-300">
              <span className="text-cyan-400 font-bold">Button Vertical Ergonomics</span>
              <span className="text-amber-300 font-bold uppercase">
                {settings.hudButtonsElevation || 'standard'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'standard', label: 'Standard Edge' },
                  { id: 'raised', label: 'Raised Thumb Zone' },
                ] as { id: HudButtonsElevation; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    onUpdateSettings((prev) => ({ ...prev, hudButtonsElevation: opt.id }))
                  }
                  className={`py-2 px-2 rounded-xl font-cyber font-bold text-[11px] border transition whitespace-nowrap ${
                    (settings.hudButtonsElevation || 'standard') === opt.id
                      ? 'border-cyan-400 bg-cyan-950/70 text-white'
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Minimap & Quest Tracker Corner */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-cyber text-slate-300">
              <span className="text-cyan-400 font-bold">Minimap &amp; Quest Tracker</span>
              <span className="text-amber-300 font-bold uppercase">
                {settings.hudMinimapPosition || 'top-right'}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { id: 'top-right', label: 'Top-Right' },
                  { id: 'top-left', label: 'Top-Left' },
                  { id: 'bottom-left', label: 'Bottom-Left' },
                  { id: 'hidden', label: 'Hidden' },
                ] as { id: HudMinimapPosition; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    onUpdateSettings((prev) => ({ ...prev, hudMinimapPosition: opt.id }))
                  }
                  className={`py-2 px-2 rounded-xl font-cyber font-bold text-[11px] border transition whitespace-nowrap ${
                    (settings.hudMinimapPosition || 'top-right') === opt.id
                      ? 'border-cyan-400 bg-cyan-950/70 text-white'
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
          </>
        )}
      </div>
    </div>
  );
};
