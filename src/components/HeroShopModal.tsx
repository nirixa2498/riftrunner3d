/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ArrowLeft, Shield, Sword, Zap, Sparkles, Gem, Coins, Play } from 'lucide-react';
import { ARMOR_COSMETICS, SWORD_COSMETICS, UPGRADES } from '../game/levels';
import { ArmorCosmetic, SwordCosmetic } from '../types/game';

interface HeroShopModalProps {
  coins: number;
  crystals: number;
  selectedArmorId: string;
  selectedSwordId: string;
  unlockedArmors: string[];
  unlockedSwords: string[];
  upgrades: { [id: string]: number };
  onEquipArmor: (armor: ArmorCosmetic) => void;
  onEquipSword: (sword: SwordCosmetic) => void;
  onBuyArmor: (armor: ArmorCosmetic) => void;
  onBuySword: (sword: SwordCosmetic) => void;
  onUpgradeSkill: (upgradeId: string, cost: number) => void;
  onWatchFreeCoinsAd: () => void;
  onWatchFreeCrystalsAd: () => void;
  onBack: () => void;
}

export const HeroShopModal: React.FC<HeroShopModalProps> = ({
  coins,
  crystals,
  selectedArmorId,
  selectedSwordId,
  unlockedArmors,
  unlockedSwords,
  upgrades,
  onEquipArmor,
  onEquipSword,
  onBuyArmor,
  onBuySword,
  onUpgradeSkill,
  onWatchFreeCoinsAd,
  onWatchFreeCrystalsAd,
  onBack,
}) => {
  const [tab, setTab] = useState<'armor' | 'swords' | 'upgrades'>('armor');

  return (
    <div className="absolute inset-0 z-40 bg-slate-950/90 backdrop-blur-none flex flex-col p-4 sm:p-8 overflow-y-auto select-none pointer-events-auto">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-800 max-w-5xl mx-auto w-full">
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 hover:text-white hover:border-cyan-400 text-sm font-cyber transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Menu
        </button>

        <h2 className="font-game font-extrabold text-2xl sm:text-3xl tracking-wider uppercase text-amber-300">
          Warrior Armory & Upgrades
        </h2>

        {/* Currency Pill */}
        <div className="flex items-center gap-3 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5">
          <div className="flex items-center gap-1.5 text-amber-400 font-cyber font-bold text-xs">
            <Sparkles className="w-3.5 h-3.5" />
            <span className="tabular-nums">{coins}</span>
          </div>
          <div className="flex items-center gap-1.5 text-cyan-300 font-cyber font-bold text-xs">
            <Gem className="w-3.5 h-3.5" />
            <span className="tabular-nums">{crystals}</span>
          </div>
        </div>
      </div>

      {/* Rewarded Sponsor Ad Earning Strip */}
      <div className="max-w-5xl mx-auto w-full mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          onClick={onWatchFreeCoinsAd}
          className="flex items-center justify-between px-4 py-3 rounded-2xl bg-gradient-to-r from-amber-950/90 to-slate-900 border border-amber-500/50 hover:border-amber-300 active:scale-[0.99] transition text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-300">
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <div className="font-game font-bold text-sm text-white">Free +120 Sky Coins</div>
              <div className="text-[11px] font-cyber text-amber-300">Watch Sponsor Boost Ad</div>
            </div>
          </div>
          <span className="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-game font-black text-xs uppercase flex items-center gap-1">
            <Play className="w-3 h-3 fill-slate-950" />
            Claim
          </span>
        </button>

        <button
          onClick={onWatchFreeCrystalsAd}
          className="flex items-center justify-between px-4 py-3 rounded-2xl bg-gradient-to-r from-cyan-950/90 to-slate-900 border border-cyan-500/50 hover:border-cyan-300 active:scale-[0.99] transition text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-400/50 flex items-center justify-center text-cyan-300">
              <Gem className="w-5 h-5" />
            </div>
            <div>
              <div className="font-game font-bold text-sm text-white">Free +15 Rift Crystals</div>
              <div className="text-[11px] font-cyber text-cyan-300">Watch Sponsor Boost Ad</div>
            </div>
          </div>
          <span className="px-3 py-1.5 rounded-xl bg-cyan-400 text-slate-950 font-game font-black text-xs uppercase flex items-center gap-1">
            <Play className="w-3 h-3 fill-slate-950" />
            Claim
          </span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center justify-center gap-3 max-w-md mx-auto my-5 w-full">
        <button
          onClick={() => setTab('armor')}
          className={`flex-1 py-2 rounded-xl font-game font-bold text-sm tracking-wider uppercase flex items-center justify-center gap-2 transition ${
            tab === 'armor'
              ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Shield className="w-4 h-4" />
          Armor Suits
        </button>
        <button
          onClick={() => setTab('swords')}
          className={`flex-1 py-2 rounded-xl font-game font-bold text-sm tracking-wider uppercase flex items-center justify-center gap-2 transition ${
            tab === 'swords'
              ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Sword className="w-4 h-4" />
          Energy Blades
        </button>
        <button
          onClick={() => setTab('upgrades')}
          className={`flex-1 py-2 rounded-xl font-game font-bold text-sm tracking-wider uppercase flex items-center justify-center gap-2 transition ${
            tab === 'upgrades'
              ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Zap className="w-4 h-4" />
          Upgrades
        </button>
      </div>

      {/* Tab Content */}
      <div className="max-w-5xl mx-auto w-full pb-8">
        {/* Armor Tab */}
        {tab === 'armor' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {ARMOR_COSMETICS.map((armor) => {
              const isUnlocked = unlockedArmors.includes(armor.id);
              const isEquipped = selectedArmorId === armor.id;
              const canAfford = crystals >= armor.cost;

              return (
                <div
                  key={armor.id}
                  className={`rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                    isEquipped
                      ? 'border-cyan-400 bg-cyan-950/30 ring-1 ring-cyan-400'
                      : 'border-slate-800 bg-slate-900/60'
                  }`}
                >
                  <div>
                    {/* Color Swatch Preview */}
                    <div className="w-full h-24 rounded-xl mb-3 flex items-center justify-center relative overflow-hidden border border-slate-700 bg-slate-950">
                      <div
                        style={{ backgroundColor: armor.accentColor }}
                        className="w-10 h-10 rounded-full border-2 border-white shadow-lg shadow-cyan-500/50"
                      />
                      <div
                        style={{ backgroundColor: armor.primaryColor }}
                        className="w-16 h-16 rounded-xl absolute -right-3 -bottom-3 rotate-12 opacity-80"
                      />
                      {isEquipped && (
                        <span className="absolute top-2 left-2 text-[10px] font-cyber bg-cyan-400 text-slate-950 px-2 py-0.5 rounded font-black">
                          EQUIPPED
                        </span>
                      )}
                    </div>

                    <h3 className="font-game font-bold text-lg text-white mb-1">
                      {armor.name}
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed mb-4">
                      {armor.description}
                    </p>
                  </div>

                  <div>
                    {isEquipped ? (
                      <div className="w-full py-2 rounded-xl bg-cyan-950/80 text-cyan-300 font-cyber text-xs font-bold text-center border border-cyan-800">
                        Active In-Battle
                      </div>
                    ) : isUnlocked ? (
                      <button
                        onClick={() => onEquipArmor(armor)}
                        className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-game font-bold text-xs uppercase tracking-wider transition"
                      >
                        Equip Armor
                      </button>
                    ) : armor.weeklyExclusive ? (
                      <div className="w-full py-2 px-2.5 rounded-xl bg-purple-950/60 border border-pink-500/40 text-pink-200 font-cyber text-[11px] font-bold text-center">
                        {armor.unlockHint || 'Weekly Bounty Exclusive'}
                      </div>
                    ) : (
                      <button
                        onClick={() => onBuyArmor(armor)}
                        disabled={!canAfford}
                        className={`w-full py-2 rounded-xl font-game font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition ${
                          canAfford
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-500 opacity-60'
                        }`}
                      >
                        <Gem className="w-3.5 h-3.5" />
                        Unlock for {armor.cost} Crystals
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Swords Tab */}
        {tab === 'swords' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {SWORD_COSMETICS.map((sword) => {
              const isUnlocked = unlockedSwords.includes(sword.id);
              const isEquipped = selectedSwordId === sword.id;
              const canAfford = crystals >= sword.cost;

              return (
                <div
                  key={sword.id}
                  className={`rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                    isEquipped
                      ? 'border-cyan-400 bg-cyan-950/30 ring-1 ring-cyan-400'
                      : 'border-slate-800 bg-slate-900/60'
                  }`}
                >
                  <div>
                    <div className="w-full h-24 rounded-xl mb-3 flex items-center justify-center relative overflow-hidden border border-slate-700 bg-slate-950">
                      <div
                        style={{ backgroundColor: sword.glowColor, boxShadow: `0 0 20px ${sword.glowColor}` }}
                        className="w-2 h-16 rounded-full rotate-45"
                      />
                      {isEquipped && (
                        <span className="absolute top-2 left-2 text-[10px] font-cyber bg-cyan-400 text-slate-950 px-2 py-0.5 rounded font-black">
                          EQUIPPED
                        </span>
                      )}
                    </div>

                    <h3 className="font-game font-bold text-lg text-white mb-1">
                      {sword.name}
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed mb-2">
                      {sword.description}
                    </p>
                    <div className="text-xs font-cyber text-amber-400 font-bold mb-4">
                      Damage Multiplier: {sword.damageMultiplier}x
                    </div>
                  </div>

                  <div>
                    {isEquipped ? (
                      <div className="w-full py-2 rounded-xl bg-cyan-950/80 text-cyan-300 font-cyber text-xs font-bold text-center border border-cyan-800">
                        Equipped Weapon
                      </div>
                    ) : isUnlocked ? (
                      <button
                        onClick={() => onEquipSword(sword)}
                        className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-game font-bold text-xs uppercase tracking-wider transition"
                      >
                        Equip Sword
                      </button>
                    ) : (
                      <button
                        onClick={() => onBuySword(sword)}
                        disabled={!canAfford}
                        className={`w-full py-2 rounded-xl font-game font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition ${
                          canAfford
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-500 opacity-60'
                        }`}
                      >
                        <Gem className="w-3.5 h-3.5" />
                        Unlock for {sword.cost} Crystals
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Upgrades Tab */}
        {tab === 'upgrades' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {UPGRADES.map((upg) => {
              const currentLvl = upgrades[upg.id] || 1;
              const isMax = currentLvl >= upg.maxLevel;
              const nextCost = Math.floor(upg.baseCost * Math.pow(upg.costMultiplier, currentLvl - 1));
              const canAfford = coins >= nextCost;

              return (
                <div
                  key={upg.id}
                  className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-cyber text-cyan-400 font-bold uppercase">
                        Rank {currentLvl} / {upg.maxLevel}
                      </span>
                      {/* Level ticks */}
                      <div className="flex gap-1">
                        {Array.from({ length: upg.maxLevel }).map((_, i) => (
                          <div
                            key={i}
                            className={`w-2.5 h-2.5 rounded-sm ${
                              i < currentLvl ? 'bg-cyan-400' : 'bg-slate-700'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <h3 className="font-game font-bold text-xl text-white mb-1">
                      {upg.name}
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed mb-4">
                      {upg.description}
                    </p>
                  </div>

                  <div>
                    {isMax ? (
                      <div className="w-full py-2 rounded-xl bg-slate-800 text-emerald-400 font-cyber text-xs font-bold text-center border border-emerald-900/40">
                        MAX RANK REACHED
                      </div>
                    ) : (
                      <button
                        onClick={() => onUpgradeSkill(upg.id, nextCost)}
                        disabled={!canAfford}
                        className={`w-full py-2 rounded-xl font-game font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition ${
                          canAfford
                            ? 'bg-gradient-to-r from-amber-500 to-amber-600 hover:brightness-110 text-slate-950 shadow-md shadow-amber-950/40'
                            : 'bg-slate-800 text-slate-500 opacity-60'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Upgrade ({nextCost} Coins)
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
