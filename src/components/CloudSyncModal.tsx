/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowLeft,
  CheckCircle2,
  Cloud,
  CloudDownload,
  CloudOff,
  CloudUpload,
  Coins,
  Gem,
  Layers,
  LogIn,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  AlertTriangle,
} from 'lucide-react';
import { GameSaveData } from '../game/storage';
import { CloudSaveSnapshot, getSaveSummaryStats } from '../game/cloudSync';
import { soundManager } from '../game/audio';

interface CloudSyncModalProps {
  user: User | null;
  authReady: boolean;
  localSave: GameSaveData;
  cloudSnapshot: CloudSaveSnapshot | null;
  autoSyncEnabled: boolean;
  syncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  statusMessage: string;
  lastSyncedAtMs: number | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onToggleAutoSync: () => void;
  onRefreshCloud: () => void;
  onSmartMergeSync: () => void;
  onUploadLocalToCloud: () => void;
  onRestoreCloudToLocal: () => void;
  onBack: () => void;
}

function formatSyncTimestamp(ms: number | null): string {
  if (!ms) return 'Never';
  try {
    return new Date(ms).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Recently';
  }
}

export const CloudSyncModal: React.FC<CloudSyncModalProps> = ({
  user,
  authReady,
  localSave,
  cloudSnapshot,
  autoSyncEnabled,
  syncStatus,
  statusMessage,
  lastSyncedAtMs,
  onSignIn,
  onSignOut,
  onToggleAutoSync,
  onRefreshCloud,
  onSmartMergeSync,
  onUploadLocalToCloud,
  onRestoreCloudToLocal,
  onBack,
}) => {
  const [confirmOverwriteAction, setConfirmOverwriteAction] = useState<'upload' | 'restore' | null>(
    null
  );

  const localStats = getSaveSummaryStats(localSave);
  const cloudStats = cloudSnapshot ? getSaveSummaryStats(cloudSnapshot.saveData) : null;
  const isBusy = syncStatus === 'syncing' || !authReady;

  return (
    <div className="absolute inset-0 z-40 bg-slate-950/92 backdrop-blur-none flex flex-col p-4 sm:p-8 overflow-y-auto select-none pointer-events-auto pb-20">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-800 max-w-3xl mx-auto w-full">
        <button
          type="button"
          onClick={() => {
            soundManager.playUiClick('back');
            onBack();
          }}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 hover:text-white hover:border-cyan-400 text-sm font-cyber transition whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          Back
        </button>

        <h2 className="font-game font-extrabold text-xl sm:text-3xl tracking-wider uppercase text-cyan-300 flex items-center gap-2">
          <Cloud className="w-6 h-6 text-cyan-400 shrink-0" />
          Cloud Save Sync
        </h2>

        <div className="text-xs font-cyber text-slate-400 hidden sm:flex items-center gap-1.5">
          {syncStatus === 'synced' ? (
            <span className="inline-flex items-center gap-1 text-emerald-300 font-bold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Synced
            </span>
          ) : syncStatus === 'syncing' ? (
            <span className="inline-flex items-center gap-1 text-cyan-300 font-bold">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              Syncing...
            </span>
          ) : (
            <span>Cross-Device</span>
          )}
        </div>
      </div>

      <div className="max-w-3xl mx-auto w-full py-5 space-y-5">
        {/* Account & Connection Banner */}
        <div className="rounded-2xl border border-cyan-500/45 bg-gradient-to-br from-slate-900 via-cyan-950/35 to-slate-900 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${
                  user
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                    : 'bg-slate-800 border-slate-700 text-slate-400'
                }`}
              >
                {user ? <ShieldCheck className="w-6 h-6" /> : <CloudOff className="w-6 h-6" />}
              </div>
              <div className="min-w-0">
                <div className="font-game font-bold text-base sm:text-lg text-white truncate">
                  {user ? user.displayName || 'Connected Sky Runner' : 'Guest Mode (Local Device Only)'}
                </div>
                <p className="text-xs font-cyber text-slate-300 truncate">
                  {user
                    ? `${user.email || 'Verified Google Account'} · Last backup: ${formatSyncTimestamp(
                        cloudSnapshot?.updatedAtMs ?? lastSyncedAtMs
                      )}`
                    : 'Sign in with Google to back up levels, heroes, coins, crystals, and daily streaks across devices.'}
                </p>
              </div>
            </div>

            {user ? (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    soundManager.playUiClick('tap');
                    onRefreshCloud();
                  }}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 hover:border-cyan-400 text-cyan-300 hover:text-white text-xs font-cyber font-bold flex items-center gap-1.5 transition disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    soundManager.playUiClick('tap');
                    setConfirmOverwriteAction(null);
                    onSignOut();
                  }}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-rose-500/45 hover:border-rose-400 text-rose-300 hover:text-white text-xs font-cyber font-bold flex items-center gap-1.5 transition disabled:opacity-50"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => {
                  soundManager.playUiClick('tap');
                  onSignIn();
                }}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-400 text-slate-950 font-game font-black text-xs uppercase tracking-wider flex items-center gap-2 hover:brightness-110 active:scale-95 transition shrink-0 shadow-lg shadow-cyan-500/25 disabled:opacity-50"
              >
                <LogIn className="w-4 h-4" />
                Sign In with Google
              </button>
            )}
          </div>

          {user && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800/80">
              <div>
                <div className="text-xs font-cyber font-bold text-cyan-300">
                  Automatic Cross-Device Backup
                </div>
                <p className="text-[11px] font-cyber text-slate-400">
                  Automatically uploads your save after runs, shop unlocks, and quest claims.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={autoSyncEnabled}
                onClick={() => {
                  soundManager.playUiClick('tap');
                  onToggleAutoSync();
                }}
                className={`relative w-12 h-6 rounded-full transition-colors border shrink-0 ${
                  autoSyncEnabled
                    ? 'bg-emerald-500 border-emerald-300'
                    : 'bg-slate-800 border-slate-700'
                }`}
              >
                <span
                  className={`block w-4 h-4 rounded-full bg-white shadow transition-transform ${
                    autoSyncEnabled ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          )}

          {statusMessage && (
            <div
              role="status"
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-cyber flex items-center gap-2 ${
                syncStatus === 'error'
                  ? 'bg-rose-950/60 border-rose-500/50 text-rose-200'
                  : syncStatus === 'synced'
                  ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
                  : 'bg-slate-950/80 border-cyan-500/40 text-cyan-200'
              }`}
            >
              {syncStatus === 'error' ? (
                <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              )}
              <span>{statusMessage}</span>
            </div>
          )}
        </div>

        {/* Local vs Cloud Comparison Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* This Device Card */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-game font-bold text-base text-white">
                <Smartphone className="w-4 h-4 text-cyan-400" />
                This Device (Local)
              </div>
              <span className="px-2 py-0.5 rounded-lg bg-cyan-950/80 border border-cyan-500/40 text-[10px] font-cyber font-bold text-cyan-300 uppercase">
                Active
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs font-cyber">
              <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-2.5">
                <div className="text-[10px] text-slate-400">Rift Coins</div>
                <div className="font-game font-bold text-base text-amber-300 flex items-center gap-1 tabular-nums">
                  <Coins className="w-3.5 h-3.5" />
                  {localStats.coins.toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-2.5">
                <div className="text-[10px] text-slate-400">Rift Crystals</div>
                <div className="font-game font-bold text-base text-cyan-300 flex items-center gap-1 tabular-nums">
                  <Gem className="w-3.5 h-3.5" />
                  {localStats.crystals.toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-2.5">
                <div className="text-[10px] text-slate-400">Highest Level</div>
                <div className="font-game font-bold text-base text-white flex items-center gap-1 tabular-nums">
                  <Layers className="w-3.5 h-3.5 text-emerald-400" />
                  Lvl {localStats.highestUnlockedLevel}
                </div>
              </div>
              <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-2.5">
                <div className="text-[10px] text-slate-400">Stars &amp; Runs</div>
                <div className="font-game font-bold text-base text-amber-200 flex items-center gap-1 tabular-nums">
                  <Star className="w-3.5 h-3.5 text-amber-300" />
                  {localStats.starsEarned} · {localStats.totalRuns}r
                </div>
              </div>
            </div>
          </div>

          {/* Cloud Backup Card */}
          <div className="rounded-2xl border border-purple-500/35 bg-slate-900/75 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-game font-bold text-base text-white">
                <Cloud className="w-4 h-4 text-purple-400" />
                Cloud Backup
              </div>
              <span className="px-2 py-0.5 rounded-lg bg-purple-950/80 border border-purple-500/40 text-[10px] font-cyber font-bold text-purple-200 truncate max-w-[140px]">
                {cloudSnapshot ? cloudSnapshot.deviceName : user ? 'No Backup Yet' : 'Sign In Required'}
              </span>
            </div>

            {cloudStats ? (
              <div className="grid grid-cols-2 gap-2.5 text-xs font-cyber">
                <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-2.5">
                  <div className="text-[10px] text-slate-400">Rift Coins</div>
                  <div className="font-game font-bold text-base text-amber-300 flex items-center gap-1 tabular-nums">
                    <Coins className="w-3.5 h-3.5" />
                    {cloudStats.coins.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-2.5">
                  <div className="text-[10px] text-slate-400">Rift Crystals</div>
                  <div className="font-game font-bold text-base text-cyan-300 flex items-center gap-1 tabular-nums">
                    <Gem className="w-3.5 h-3.5" />
                    {cloudStats.crystals.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-2.5">
                  <div className="text-[10px] text-slate-400">Highest Level</div>
                  <div className="font-game font-bold text-base text-white flex items-center gap-1 tabular-nums">
                    <Layers className="w-3.5 h-3.5 text-emerald-400" />
                    Lvl {cloudStats.highestUnlockedLevel}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-2.5">
                  <div className="text-[10px] text-slate-400">Stars &amp; Runs</div>
                  <div className="font-game font-bold text-base text-amber-200 flex items-center gap-1 tabular-nums">
                    <Star className="w-3.5 h-3.5 text-amber-300" />
                    {cloudStats.starsEarned} · {cloudStats.totalRuns}r
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-[116px] rounded-xl bg-slate-950/70 border border-dashed border-slate-800 flex flex-col items-center justify-center text-center p-4">
                <p className="text-xs font-cyber text-slate-400">
                  {user
                    ? 'No cloud save found yet. Tap Smart Sync or Upload Local below to create your first cloud backup.'
                    : 'Sign in with Google above to view or restore your cloud save across phones, tablets, and desktop.'}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Sync Actions */}
        {user && (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-3">
            <div className="text-xs font-cyber font-bold uppercase tracking-wider text-cyan-300">
              Synchronization Controls
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => {
                  soundManager.playUiClick('claim');
                  setConfirmOverwriteAction(null);
                  onSmartMergeSync();
                }}
                className="p-3.5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-game font-black text-xs uppercase tracking-wider flex flex-col items-center justify-center gap-1 hover:brightness-110 active:scale-95 transition disabled:opacity-50 shadow-lg shadow-cyan-500/20"
              >
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  Smart Merge &amp; Sync
                </span>
                <span className="text-[10px] font-cyber font-bold normal-case opacity-85">
                  Keeps highest levels, coins &amp; unlocks
                </span>
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => {
                  soundManager.playUiClick('tap');
                  if (confirmOverwriteAction === 'upload' || !cloudSnapshot) {
                    setConfirmOverwriteAction(null);
                    onUploadLocalToCloud();
                  } else {
                    setConfirmOverwriteAction('upload');
                  }
                }}
                className={`p-3.5 rounded-xl border font-game font-bold text-xs uppercase tracking-wider flex flex-col items-center justify-center gap-1 transition disabled:opacity-50 ${
                  confirmOverwriteAction === 'upload'
                    ? 'bg-amber-400 text-slate-950 border-amber-200'
                    : 'bg-slate-950 border-cyan-500/50 hover:border-cyan-300 text-cyan-200 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <CloudUpload className="w-4 h-4" />
                  {confirmOverwriteAction === 'upload' ? 'Tap Again to Confirm' : 'Upload Local → Cloud'}
                </span>
                <span className="text-[10px] font-cyber font-normal opacity-80 normal-case">
                  Save this device&apos;s data to cloud
                </span>
              </button>

              <button
                type="button"
                disabled={isBusy || !cloudSnapshot}
                onClick={() => {
                  soundManager.playUiClick('tap');
                  if (confirmOverwriteAction === 'restore') {
                    setConfirmOverwriteAction(null);
                    onRestoreCloudToLocal();
                  } else {
                    setConfirmOverwriteAction('restore');
                  }
                }}
                className={`p-3.5 rounded-xl border font-game font-bold text-xs uppercase tracking-wider flex flex-col items-center justify-center gap-1 transition disabled:opacity-40 disabled:cursor-not-allowed ${
                  confirmOverwriteAction === 'restore'
                    ? 'bg-amber-400 text-slate-950 border-amber-200'
                    : 'bg-slate-950 border-purple-500/50 hover:border-purple-300 text-purple-200 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <CloudDownload className="w-4 h-4" />
                  {confirmOverwriteAction === 'restore' ? 'Tap Again to Restore' : 'Restore Cloud → Device'}
                </span>
                <span className="text-[10px] font-cyber font-normal opacity-80 normal-case">
                  Load cloud progress onto this device
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
