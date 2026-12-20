/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ArrowLeft,
  Coins,
  Gem,
  Sparkles,
  Check,
  ArrowUpCircle,
  Egg,
  Shield,
  Zap,
  Flame,
  PlayCircle,
} from 'lucide-react';
import {
  SKY_PET_DEFINITIONS,
  SKY_PET_EGG_COSTS,
  SKY_PET_RARITY_META,
  SkyPetDefinition,
  SkyPetState,
  getEvolveCost,
  hatchSkyPetEgg,
} from '../game/skyPets';
import { soundManager } from '../game/audio';

interface PetHatcheryModalProps {
  coins: number;
  crystals: number;
  petState: SkyPetState;
  onUpdatePetState: (next: SkyPetState) => void;
  onSpendCurrency: (coinsCost: number, crystalsCost: number) => boolean;
  onWatchFreeEggAd?: () => void;
  freeEggAdReady?: boolean;
  onBack: () => void;
}

export const PetHatcheryModal: React.FC<PetHatcheryModalProps> = ({
  coins,
  crystals,
  petState,
  onUpdatePetState,
  onSpendCurrency,
  onWatchFreeEggAd,
  freeEggAdReady = false,
  onBack,
}) => {
  const [recentHatch, setRecentHatch] = useState<{
    pet: SkyPetDefinition;
    isNew: boolean;
    shardsGained: number;
  } | null>(null);
  const [isHatching, setIsHatching] = useState(false);

  const handleHatch = (eggKind: 'azure' | 'mythic') => {
    const cost = SKY_PET_EGG_COSTS[eggKind];
    if (isHatching) return;
    if (coins < cost.coins || crystals < cost.crystals) return;
    const ok = onSpendCurrency(cost.coins, cost.crystals);
    if (!ok) return;

    setIsHatching(true);
    window.setTimeout(() => {
      const result = hatchSkyPetEgg(petState, eggKind);
      onUpdatePetState(result.nextState);
      setRecentHatch({
        pet: result.pet,
        isNew: result.isNew,
        shardsGained: result.shardsGained,
      });
      soundManager.playPetHatch(result.pet.rarity);
      setIsHatching(false);
    }, 360);
  };

  const handleEquip = (petId: string) => {
    if (!petState.ownedLevels[petId]) return;
    onUpdatePetState({
      ...petState,
      equippedPetId: petState.equippedPetId === petId ? null : petId,
    });
    soundManager.playUiClick('tab');
  };

  const handleEvolve = (petId: string) => {
    const level = petState.ownedLevels[petId] || 0;
    const shards = petState.shards[petId] || 0;
    const cost = getEvolveCost(level);
    if (!cost || shards < cost.shards || coins < cost.coins) return;
    const ok = onSpendCurrency(cost.coins, 0);
    if (!ok) return;
    onUpdatePetState({
      ...petState,
      ownedLevels: {
        ...petState.ownedLevels,
        [petId]: level + 1,
      },
      shards: {
        ...petState.shards,
        [petId]: shards - cost.shards,
      },
    });
    soundManager.playUiClick('claim');
  };

  const ownedCount = Object.keys(petState.ownedLevels).length;
  const equippedPet = SKY_PET_DEFINITIONS.find((p) => p.id === petState.equippedPetId) || null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 backdrop-blur-none p-3 sm:p-5 overflow-y-auto">
      <div className="w-full max-w-4xl cartoon-card border-emerald-300/65 bg-slate-900 text-white overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b-2 border-white/10 bg-gradient-to-r from-emerald-950/70 via-slate-900 to-sky-950/70">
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
              <h2 className="font-cartoon text-lg sm:text-2xl font-bold tracking-wide flex items-center gap-2 text-emerald-200">
                <Sparkles className="w-5 h-5 text-emerald-300" />
                Sky Pet Hatchery
              </h2>
              <p className="text-xs text-slate-200 font-cyber">
                Winged 3D companions · {ownedCount}/{SKY_PET_DEFINITIONS.length} hatched · Epic pity {petState.pityEpicCounter}/10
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

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {/* Egg Hatchery Banner */}
          <div className={`grid grid-cols-1 gap-3 ${onWatchFreeEggAd ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
            {(['azure', 'mythic'] as const).map((kind) => {
              const egg = SKY_PET_EGG_COSTS[kind];
              const isMythic = kind === 'mythic';
              const canAfford = coins >= egg.coins && crystals >= egg.crystals;
              return (
                <div
                  key={kind}
                  className={`cartoon-card p-4 flex items-center justify-between gap-3 ${
                    isMythic
                      ? 'border-fuchsia-300/70 bg-gradient-to-br from-fuchsia-900/75 via-slate-900 to-indigo-950/80'
                      : 'border-sky-300/70 bg-gradient-to-br from-sky-900/75 via-slate-900 to-emerald-950/70'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border-2 ${
                        isMythic
                          ? 'bg-fuchsia-500/25 border-fuchsia-300 text-fuchsia-200'
                          : 'bg-sky-500/25 border-sky-300 text-sky-200'
                      } ${isHatching ? 'animate-bounce' : ''}`}
                    >
                      <Egg className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-game font-black text-sm uppercase text-white">{egg.name}</div>
                      <div className="text-[11px] font-cyber text-slate-200 leading-snug">{egg.oddsLabel}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canAfford || isHatching}
                    onClick={() => handleHatch(kind)}
                    className={`px-3.5 py-2 text-xs font-game font-black tabular-nums uppercase shrink-0 ${
                      canAfford && !isHatching
                        ? isMythic
                          ? 'cartoon-btn-gold'
                          : 'cartoon-btn-primary'
                        : 'rounded-xl bg-white/5 text-slate-500 border-2 border-white/10 cursor-not-allowed'
                    }`}
                  >
                    {isMythic ? `${egg.crystals} Gems` : `${egg.coins}c`}
                  </button>
                </div>
              );
            })}

            {onWatchFreeEggAd && (
              <div className="cartoon-card border-emerald-300/80 bg-gradient-to-br from-emerald-900/80 via-slate-900 to-amber-950/50 p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-400/25 border-2 border-emerald-300 flex items-center justify-center shrink-0 text-amber-200">
                    <Egg className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-game font-black text-sm uppercase text-emerald-200">Daily Free Egg</div>
                    <div className="text-[11px] font-cyber text-slate-200 leading-snug">Watch quick ad</div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!freeEggAdReady}
                  onClick={onWatchFreeEggAd}
                  className={`px-3 py-2 text-xs font-game font-black uppercase shrink-0 flex items-center gap-1 ${
                    freeEggAdReady
                      ? 'cartoon-btn-gold'
                      : 'rounded-xl bg-white/5 text-slate-400 border-2 border-white/10 cursor-not-allowed'
                  }`}
                >
                  <PlayCircle className="w-3.5 h-3.5" />
                  {freeEggAdReady ? 'Free' : 'Done'}
                </button>
              </div>
            )}
          </div>

          {/* Recent Hatch Callout */}
          {recentHatch && (
            <div className="rounded-2xl border border-emerald-400/50 bg-emerald-950/50 px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className="w-9 h-9 rounded-xl border border-white/25 shrink-0"
                  style={{
                    background: `linear-gradient(135deg, ${recentHatch.pet.bodyColor}, ${recentHatch.pet.wingColor})`,
                  }}
                />
                <div>
                  <div className="text-sm font-black text-white">
                    {recentHatch.isNew ? 'NEW Companion Hatched: ' : 'Duplicate Shards: '}
                    {recentHatch.pet.name}
                  </div>
                  <div className="text-xs text-emerald-200">
                    {recentHatch.isNew
                      ? `${recentHatch.pet.title} · ${recentHatch.pet.abilityLabel}`
                      : `+${recentHatch.shardsGained} Evolution Shard${recentHatch.shardsGained > 1 ? 's' : ''} added`}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRecentHatch(null)}
                className="text-xs font-bold text-slate-300 hover:text-white px-2.5 py-1 rounded-lg bg-white/10"
              >
                OK
              </button>
            </div>
          )}

          {/* Active Pet Strip */}
          {equippedPet && (
            <div className="rounded-2xl border border-amber-400/35 bg-amber-950/25 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-amber-100 flex items-center gap-2">
                <Shield className="w-4 h-4 text-amber-300" />
                <span>
                  Flying at Left Shoulder:{' '}
                  <strong className="text-white">{equippedPet.name}</strong> (Lv.{' '}
                  {petState.ownedLevels[equippedPet.id] || 1}) — {equippedPet.abilityLabel}
                </span>
              </div>
            </div>
          )}

          {/* Roster Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {SKY_PET_DEFINITIONS.map((pet) => {
              const level = petState.ownedLevels[pet.id] || 0;
              const unlocked = level >= 1;
              const equipped = petState.equippedPetId === pet.id;
              const shards = petState.shards[pet.id] || 0;
              const evo = getEvolveCost(level);
              const canEvolve = Boolean(unlocked && evo && shards >= evo.shards && coins >= evo.coins);
              const rarityMeta = SKY_PET_RARITY_META[pet.rarity];

              return (
                <div
                  key={pet.id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition ${
                    equipped
                      ? 'bg-emerald-950/45 border-emerald-400'
                      : unlocked
                      ? `bg-slate-800/80 ${rarityMeta.borderClass}`
                      : 'bg-slate-900/70 border-white/10 opacity-75'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="w-10 h-10 rounded-xl border border-white/25 shrink-0 flex items-center justify-center"
                          style={{
                            background: `linear-gradient(135deg, ${pet.bodyColor} 0%, ${pet.wingColor} 100%)`,
                          }}
                        >
                          {pet.species === 'phoenix' || pet.species === 'dragon' ? (
                            <Flame className="w-5 h-5 text-white drop-shadow" />
                          ) : (
                            <Zap className="w-5 h-5 text-white drop-shadow" />
                          )}
                        </div>
                        <div>
                          <div className="font-black text-sm leading-tight">{pet.name}</div>
                          <div className="text-[11px] text-slate-300">{pet.title}</div>
                        </div>
                      </div>
                      <span
                        className={`text-[10px] uppercase font-black px-2 py-0.5 rounded-md border ${rarityMeta.badgeClass}`}
                      >
                        {rarityMeta.label}
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-200 bg-slate-950/60 rounded-xl px-3 py-2 border border-white/10 space-y-1">
                      <div className="font-bold text-emerald-300">{pet.abilityLabel}</div>
                      <div className="text-slate-300 tabular-nums">
                        +{Math.round(pet.baseCoinBonusPct * (1 + Math.max(0, level - 1) * 0.28))}% Coins · +
                        {Math.round(pet.baseUltChargeBonusPct * (1 + Math.max(0, level - 1) * 0.28))}% Ult
                        {pet.baseBossBoltDamage > 0
                          ? ` · ${Math.round(pet.baseBossBoltDamage * (1 + Math.max(0, level - 1) * 0.28))} Boss Bolt`
                          : ''}
                      </div>
                    </div>

                    {unlocked && (
                      <div className="flex items-center justify-between text-[11px] text-slate-300 tabular-nums">
                        <span className="font-bold text-white">Level {level} / 5</span>
                        <span>Shards: {shards}{evo ? ` / ${evo.shards}` : ' (MAX)'}</span>
                      </div>
                    )}
                  </div>

                  {unlocked ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleEquip(pet.id)}
                        className={`flex-1 py-2 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 ${
                          equipped
                            ? 'bg-emerald-400 text-slate-950'
                            : 'bg-white/10 hover:bg-white/20 text-white'
                        }`}
                      >
                        {equipped ? (
                          <>
                            <Check className="w-3.5 h-3.5" /> Equipped
                          </>
                        ) : (
                          'Equip'
                        )}
                      </button>
                      {evo && (
                        <button
                          type="button"
                          disabled={!canEvolve}
                          onClick={() => handleEvolve(pet.id)}
                          className={`px-3 py-2 rounded-xl text-xs font-black tabular-nums transition flex items-center gap-1 ${
                            canEvolve
                              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                              : 'bg-white/5 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <ArrowUpCircle className="w-3.5 h-3.5" />
                          {evo.coins}
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="py-2 rounded-xl text-center text-[11px] font-bold text-slate-400 bg-white/5 border border-white/10">
                      Hatch from Sky or Astral Egg
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
