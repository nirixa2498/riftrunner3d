/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  ArrowLeft,
  Coins,
  Gem,
  Shield,
  Sparkles,
  Magnet,
  Zap,
  Flame,
  Feather,
  Swords,
  Check,
  X,
} from 'lucide-react';
import {
  RELIC_DEFINITIONS,
  RelicForgeState,
  RelicId,
  computeRelicBuildModifiers,
  getCraftOrUpgradeCost,
} from '../game/relics';
import { NeonAuraOverlay } from './NeonAuraOverlay';

interface RelicForgeModalProps {
  relicState: RelicForgeState;
  coins: number;
  crystals: number;
  onCraftOrUpgrade: (relicId: RelicId) => void;
  onEquipToSlot: (slotIndex: 0 | 1, relicId: RelicId) => void;
  onUnequipSlot: (slotIndex: 0 | 1) => void;
  onClose: () => void;
}

function renderRelicIcon(id: RelicId, color: string) {
  const cls = 'w-5 h-5 shrink-0';
  switch (id) {
    case 'chrono_shard':
      return <Sparkles className={cls} style={{ color }} />;
    case 'aegis_dynamo':
      return <Shield className={cls} style={{ color }} />;
    case 'prism_magnet':
      return <Magnet className={cls} style={{ color }} />;
    case 'stormbreaker_coil':
      return <Zap className={cls} style={{ color }} />;
    case 'vortex_capacitor':
      return <Flame className={cls} style={{ color }} />;
    case 'rift_alchemist':
      return <Coins className={cls} style={{ color }} />;
    case 'titan_boots':
      return <Feather className={cls} style={{ color }} />;
    case 'titan_slayer':
      return <Swords className={cls} style={{ color }} />;
  }
}

export const RelicForgeModal: React.FC<RelicForgeModalProps> = ({
  relicState,
  coins,
  crystals,
  onCraftOrUpgrade,
  onEquipToSlot,
  onUnequipSlot,
  onClose,
}) => {
  const mods = computeRelicBuildModifiers(relicState);

  return (
    <div className="cartoon-pro-max fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 backdrop-blur-none p-3 sm:p-6">
      <NeonAuraOverlay variant="menu" intensity={0.48} />

      <div className="relative z-10 w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl overflow-hidden">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 border-b border-slate-800 bg-slate-950/80">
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
              <h2 className="font-game font-black text-lg sm:text-xl text-white tracking-wide">
                Passive Relic Forge
              </h2>
              <p className="text-xs text-slate-400">
                Craft relics and equip up to 2 passive run modifiers
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-sm font-cyber font-bold tabular-nums">
            <span className="flex items-center gap-1.5 text-amber-300">
              <Coins className="w-4 h-4 shrink-0" />
              {coins.toLocaleString()}
            </span>
            <span className="text-slate-600">/</span>
            <span className="flex items-center gap-1.5 text-cyan-300">
              <Gem className="w-4 h-4 shrink-0" />
              {crystals.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Active 2-Slot Build Loadout */}
          <div className="rounded-xl border border-slate-700/80 bg-slate-950/80 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-game font-bold text-sm text-white uppercase tracking-wider">
                Active Run Build Loadout
              </h3>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 tabular-nums">
                {mods.maxHpBonus > 0 && <span>+{mods.maxHpBonus} Max HP</span>}
                {mods.comboScoreMult > 1 && (
                  <span>+{Math.round((mods.comboScoreMult - 1) * 100)}% Score</span>
                )}
                {mods.bossDamageMult > 1 && (
                  <span>+{Math.round((mods.bossDamageMult - 1) * 100)}% Boss DMG</span>
                )}
                {mods.damageTakenMult < 1 && (
                  <span>-{Math.round((1 - mods.damageTakenMult) * 100)}% Hazard DMG</span>
                )}
                {mods.magnetBonusRadius > 0 && <span>+{mods.magnetBonusRadius.toFixed(1)}m Pull</span>}
                {mods.maxHpBonus === 0 &&
                  mods.comboScoreMult === 1 &&
                  mods.bossDamageMult === 1 &&
                  mods.damageTakenMult === 1 &&
                  mods.magnetBonusRadius === 0 && <span>Equip crafted relics below</span>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[0, 1].map((slotIdx) => {
                const equippedId = relicState.equippedSlotIds[slotIdx as 0 | 1];
                const def = RELIC_DEFINITIONS.find((r) => r.id === equippedId) || null;
                const tier = equippedId ? relicState.relicTiers[equippedId] || 1 : 0;
                return (
                  <div
                    key={slotIdx}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/90 px-4 py-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0">
                        {def ? (
                          renderRelicIcon(def.id, def.accentColor)
                        ) : (
                          <span className="text-xs font-cyber text-slate-500">S{slotIdx + 1}</span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs text-slate-400">
                          Slot {slotIdx + 1} {def ? `· Tier ${tier}` : '· Empty'}
                        </div>
                        <div className="font-game font-bold text-sm text-white truncate">
                          {def ? def.name : 'No Relic Equipped'}
                        </div>
                        {def && (
                          <div className="text-xs text-cyan-300 truncate">
                            {def.tierUpgrades[Math.max(0, tier - 1)].summary}
                          </div>
                        )}
                      </div>
                    </div>

                    {def && (
                      <button
                        type="button"
                        onClick={() => onUnequipSlot(slotIdx as 0 | 1)}
                        aria-label={`Unequip Slot ${slotIdx + 1}`}
                        className="p-2 min-h-[40px] min-w-[40px] rounded-lg bg-slate-800 hover:bg-rose-900/60 text-slate-300 hover:text-rose-200 transition flex items-center justify-center shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 8 Craftable Relics Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {RELIC_DEFINITIONS.map((def) => {
              const currentTier = relicState.relicTiers[def.id] || 0;
              const nextStep = getCraftOrUpgradeCost(def, currentTier);
              const equippedSlot = relicState.equippedSlotIds.indexOf(def.id);
              const isEquipped = equippedSlot !== -1;
              const canAfford = nextStep
                ? coins >= nextStep.coins && crystals >= nextStep.crystals
                : false;

              return (
                <div
                  key={def.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="w-11 h-11 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center shrink-0">
                        {renderRelicIcon(def.id, def.accentColor)}
                      </div>
                      <div>
                        <div className="text-xs text-slate-400">
                          {currentTier > 0 ? `Tier ${currentTier} of 3` : 'Uncrafted'} · {def.tagline}
                        </div>
                        <h4 className="font-game font-bold text-base text-white mt-0.5">
                          {def.name}
                        </h4>
                      </div>
                    </div>
                    {isEquipped && (
                      <span className="flex items-center gap-1 text-xs font-cyber font-bold text-emerald-300 whitespace-nowrap shrink-0">
                        <Check className="w-3.5 h-3.5" />
                        Slot {equippedSlot + 1}
                      </span>
                    )}
                  </div>

                  <div className="text-xs text-slate-300 space-y-1">
                    {currentTier > 0 && (
                      <div className="text-emerald-300 font-medium">
                        Active: {def.tierUpgrades[currentTier - 1].summary}
                      </div>
                    )}
                    {nextStep && (
                      <div className="text-slate-400">
                        Next (Tier {nextStep.nextTier}): {nextStep.summary}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                    {nextStep ? (
                      <button
                        type="button"
                        onClick={() => onCraftOrUpgrade(def.id)}
                        disabled={!canAfford}
                        className={`px-3.5 py-2 min-h-[40px] rounded-xl font-game font-bold text-xs uppercase tracking-wider transition whitespace-nowrap shrink-0 flex items-center gap-2 tabular-nums ${
                          canAfford
                            ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <span>{currentTier === 0 ? 'Craft' : `Upgrade T${nextStep.nextTier}`}</span>
                        <span className="text-[11px] opacity-90">
                          {nextStep.coins}c · {nextStep.crystals}cr
                        </span>
                      </button>
                    ) : (
                      <span className="text-xs font-cyber font-bold text-amber-300 uppercase">
                        Max Tier Reached
                      </span>
                    )}

                    {currentTier > 0 && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEquipToSlot(0, def.id)}
                          className={`px-3 py-2 min-h-[40px] rounded-xl font-game font-bold text-xs uppercase transition whitespace-nowrap shrink-0 ${
                            equippedSlot === 0
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                          }`}
                        >
                          Slot 1
                        </button>
                        <button
                          type="button"
                          onClick={() => onEquipToSlot(1, def.id)}
                          className={`px-3 py-2 min-h-[40px] rounded-xl font-game font-bold text-xs uppercase transition whitespace-nowrap shrink-0 ${
                            equippedSlot === 1
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                          }`}
                        >
                          Slot 2
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
