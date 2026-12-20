/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  ArrowLeft,
  Coins,
  Gem,
  Clock,
  Flame,
  Ghost,
  Sun,
  Check,
  Zap,
} from 'lucide-react';
import {
  ULTIMATE_DEFINITIONS,
  UltimateDeckState,
  UltimateId,
} from '../game/ultimates';
import { soundManager } from '../game/audio';

interface UltimateDeckModalProps {
  coins: number;
  crystals: number;
  ultimateState: UltimateDeckState;
  onUpdateUltimateState: (next: UltimateDeckState) => void;
  onSpendCurrency: (coinsCost: number, crystalsCost: number) => boolean;
  onBack: () => void;
}

const ULT_ICONS: Record<UltimateId, React.ReactNode> = {
  chrono_freeze: <Clock className="w-5 h-5" />,
  meteor_rain: <Flame className="w-5 h-5" />,
  phantom_surge: <Ghost className="w-5 h-5" />,
  solar_nova: <Sun className="w-5 h-5" />,
};

export const UltimateDeckModal: React.FC<UltimateDeckModalProps> = ({
  coins,
  crystals,
  ultimateState,
  onUpdateUltimateState,
  onSpendCurrency,
  onBack,
}) => {
  const handleUnlockOrUpgrade = (id: UltimateId) => {
    const def = ULTIMATE_DEFINITIONS.find((u) => u.id === id);
    if (!def) return;
    const currentTier = ultimateState.tiers[id] || 0;
    if (currentTier >= 3) return;
    const step = def.tierUpgrades[currentTier];
    if (!step) return;
    if (coins < step.coins || crystals < step.crystals) return;
    const ok = onSpendCurrency(step.coins, step.crystals);
    if (!ok) return;

    onUpdateUltimateState({
      equippedId: currentTier === 0 ? id : ultimateState.equippedId,
      tiers: {
        ...ultimateState.tiers,
        [id]: currentTier + 1,
      },
    });
    soundManager.playUltimateActivate(id);
  };

  const handleEquip = (id: UltimateId) => {
    if ((ultimateState.tiers[id] || 0) < 1) return;
    onUpdateUltimateState({
      ...ultimateState,
      equippedId: id,
    });
    soundManager.playUiClick('tab');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 backdrop-blur-none p-3 sm:p-5 overflow-y-auto">
      <div className="w-full max-w-3xl cartoon-card border-fuchsia-300/65 bg-slate-900 text-white overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b-2 border-white/10 bg-gradient-to-r from-violet-950/80 via-slate-900 to-cyan-950/70">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                soundManager.playUiClick('back');
                onBack();
              }}
              className="cartoon-btn-secondary p-2 rounded-xl"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h2 className="font-cartoon text-lg sm:text-2xl font-bold tracking-wide flex items-center gap-2 text-fuchsia-200">
                <Zap className="w-5 h-5 text-amber-300" />
                Active Ultimate Deck
              </h2>
              <p className="text-xs text-slate-200 font-cyber">
                Press <strong className="text-white">Q</strong> / <strong className="text-white">R</strong> or tap the Ultimate HUD button at 100% charge
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-black tabular-nums">
            <div className="cartoon-hud-chip flex items-center gap-1.5 px-3 py-1.5 border-amber-300/70 text-amber-200">
              <Coins className="w-3.5 h-3.5 text-amber-300" />
              {coins.toLocaleString()}
            </div>
            <div className="cartoon-hud-chip flex items-center gap-1.5 px-3 py-1.5 border-fuchsia-300/70 text-fuchsia-200">
              <Gem className="w-3.5 h-3.5 text-fuchsia-300" />
              {crystals.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Ultimate Cards */}
        <div className="p-4 sm:p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {ULTIMATE_DEFINITIONS.map((def) => {
            const tier = ultimateState.tiers[def.id] || 0;
            const unlocked = tier >= 1;
            const equipped = ultimateState.equippedId === def.id;
            const nextUpgrade = tier < 3 ? def.tierUpgrades[tier] : null;
            const canAfford = nextUpgrade
              ? coins >= nextUpgrade.coins && crystals >= nextUpgrade.crystals
              : false;

            return (
              <div
                key={def.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition ${
                  equipped
                    ? 'bg-slate-800/95 shadow-lg'
                    : 'bg-slate-900/80 border-white/10'
                }`}
                style={{
                  borderColor: equipped ? def.accentHex : undefined,
                }}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center border text-slate-950 shrink-0"
                        style={{
                          backgroundColor: def.accentHex,
                          borderColor: '#ffffff80',
                        }}
                      >
                        {ULT_ICONS[def.id]}
                      </div>
                      <div>
                        <div className="font-black text-base leading-tight">{def.name}</div>
                        <div className="text-[11px] font-bold" style={{ color: def.accentHex }}>
                          {def.tagline}
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] font-black px-2 py-0.5 rounded-md bg-white/10 text-slate-200 tabular-nums">
                      {unlocked ? `Tier ${tier}/3` : 'Locked'}
                    </span>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">{def.description}</p>

                  <div className="space-y-1 bg-slate-950/60 border border-white/10 rounded-xl p-2.5">
                    {def.tierUpgrades.map((u, idx) => {
                      const active = tier >= idx + 1;
                      return (
                        <div
                          key={idx}
                          className={`text-[11px] flex items-center gap-1.5 ${
                            active ? 'text-emerald-300 font-bold' : 'text-slate-400'
                          }`}
                        >
                          <span className="w-4 text-center">{active ? '✓' : `T${idx + 1}`}</span>
                          <span>{u.summary}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {unlocked && (
                    <button
                      type="button"
                      onClick={() => handleEquip(def.id)}
                      className={`flex-1 py-2 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 ${
                        equipped
                          ? 'bg-emerald-400 text-slate-950'
                          : 'bg-white/10 hover:bg-white/20 text-white'
                      }`}
                    >
                      {equipped ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Active
                        </>
                      ) : (
                        'Equip'
                      )}
                    </button>
                  )}

                  {nextUpgrade ? (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => handleUnlockOrUpgrade(def.id)}
                      className={`flex-1 py-2 px-3 rounded-xl text-xs font-black tabular-nums transition ${
                        canAfford
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                          : 'bg-white/5 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {unlocked ? `Up: ` : `Unlock: `}
                      {nextUpgrade.coins}c · {nextUpgrade.crystals}g
                    </button>
                  ) : (
                    <div className="px-3 py-2 rounded-xl text-xs font-black bg-emerald-500/20 text-emerald-200 border border-emerald-400/35">
                      MAX
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
