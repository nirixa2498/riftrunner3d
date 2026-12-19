/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ArrowLeft,
  Shield,
  Sword,
  Zap,
  Sparkles,
  Gem,
  Coins,
  Play,
  Users,
  Wind,
  CheckCircle2,
  Eye,
  Orbit,
  Award,
  Lock,
  Bot,
  Palette,
} from 'lucide-react';
import {
  HERO_CHARACTERS,
  TRAIL_COSMETICS,
  ARMOR_COSMETICS,
  SWORD_COSMETICS,
  UPGRADES,
  VANITY_AURAS,
} from '../game/levels';
import {
  ArmorCosmetic,
  HeroCharacterConfig,
  SwordCosmetic,
  TrailCosmetic,
} from '../types/game';
import { soundManager } from '../game/audio';
import { getHeroMasterySnapshot } from '../game/storage';
import { NativeAdPayload } from '../game/admob';
import { NativeAdCard } from './NativeAdCard';
import { HeroShop3DPreview } from './HeroShop3DPreview';
import { COMPANION_DRONES, CompanionDroneConfig, getDroneById } from '../game/drones';
import { CustomNeonColors, NEON_STUDIO_SWATCHES } from '../game/neonStudio';

interface HeroShopModalProps {
  coins: number;
  crystals: number;
  multiplierTokens?: number;
  loginStreak?: number;
  selectedHeroId: string;
  selectedTrailId: string;
  selectedArmorId: string;
  selectedSwordId: string;
  selectedAuraId?: string;
  unlockedHeroes: string[];
  unlockedTrails: string[];
  unlockedArmors: string[];
  unlockedSwords: string[];
  upgrades: { [id: string]: number };
  heroMasteryXp?: Record<string, number>;
  onEquipHero: (hero: HeroCharacterConfig) => void;
  onBuyHero: (hero: HeroCharacterConfig, payWith: 'coins' | 'crystals') => void;
  onEquipTrail: (trail: TrailCosmetic) => void;
  onBuyTrail: (trail: TrailCosmetic, payWith: 'coins' | 'crystals') => void;
  onEquipArmor: (armor: ArmorCosmetic) => void;
  onEquipSword: (sword: SwordCosmetic) => void;
  onBuyArmor: (armor: ArmorCosmetic) => void;
  onBuySword: (sword: SwordCosmetic) => void;
  onSelectAura?: (auraId?: string) => void;
  onUpgradeSkill: (upgradeId: string, cost: number) => void;
  onWatchFreeCoinsAd: () => void;
  onWatchFreeCrystalsAd: () => void;
  onWatchMultiplierTokenAd?: () => void;
  onNativeFallbackAction?: (action?: NativeAdPayload['fallbackAction']) => void;
  onBack: () => void;
  initialTab?: 'heroes' | 'trails' | 'auras' | 'armor' | 'swords' | 'upgrades' | 'drones' | 'neon';
  selectedDroneId?: string;
  unlockedDroneIds?: string[];
  onEquipDrone?: (drone: CompanionDroneConfig) => void;
  onBuyDrone?: (drone: CompanionDroneConfig, payWith: 'coins' | 'crystals') => void;
  customNeonColors?: CustomNeonColors;
  onChangeCustomNeonColors?: (next: CustomNeonColors) => void;
}

const ARCHETYPE_LABELS: Record<HeroCharacterConfig['archetype'], string> = {
  vanguard: 'Vanguard Frame',
  assassin: 'Assassin Twin-Scarf',
  seraph: 'Seraph Winged Ace',
  ronin: 'Nova Ronin Mech',
};

const TRAIL_STYLE_LABELS: Record<TrailCosmetic['style'], string> = {
  stream: 'Stream Wake',
  flame: 'Solar Embers',
  prism: 'Void Shards',
  volt: 'Hyper-Volt Arc',
  aurora: 'Polar Ribbon',
  rainbow: '8D Spectrum',
};

export const HeroShopModal: React.FC<HeroShopModalProps> = ({
  coins,
  crystals,
  multiplierTokens = 0,
  loginStreak = 1,
  selectedHeroId,
  selectedTrailId,
  selectedArmorId,
  selectedSwordId,
  selectedAuraId,
  unlockedHeroes,
  unlockedTrails,
  unlockedArmors,
  unlockedSwords,
  upgrades,
  heroMasteryXp = {},
  onEquipHero,
  onBuyHero,
  onEquipTrail,
  onBuyTrail,
  onEquipArmor,
  onEquipSword,
  onBuyArmor,
  onBuySword,
  onSelectAura,
  onUpgradeSkill,
  onWatchFreeCoinsAd,
  onWatchFreeCrystalsAd,
  onWatchMultiplierTokenAd,
  onNativeFallbackAction,
  onBack,
  initialTab = 'heroes',
  selectedDroneId = 'drone_aether',
  unlockedDroneIds = ['drone_aether'],
  onEquipDrone,
  onBuyDrone,
  customNeonColors,
  onChangeCustomNeonColors,
}) => {
  const [tab, setTab] = useState<
    'heroes' | 'trails' | 'auras' | 'armor' | 'swords' | 'upgrades' | 'drones' | 'neon'
  >(initialTab);
  const [previewHeroId, setPreviewHeroId] = useState<string>(selectedHeroId);
  const [previewTrailId, setPreviewTrailId] = useState<string>(selectedTrailId);
  const [previewArmorId, setPreviewArmorId] = useState<string>(selectedArmorId);
  const [previewSwordId, setPreviewSwordId] = useState<string>(selectedSwordId);
  const [previewAuraId, setPreviewAuraId] = useState<string | undefined>(selectedAuraId);
  const [previewDroneId, setPreviewDroneId] = useState<string>(selectedDroneId);

  const previewHero =
    HERO_CHARACTERS.find((h) => h.id === previewHeroId) || HERO_CHARACTERS[0];
  const previewTrail =
    TRAIL_COSMETICS.find((t) => t.id === previewTrailId) || TRAIL_COSMETICS[0];
  const previewArmor =
    ARMOR_COSMETICS.find((a) => a.id === previewArmorId) || ARMOR_COSMETICS[0];
  const previewSword =
    SWORD_COSMETICS.find((s) => s.id === previewSwordId) || SWORD_COSMETICS[0];
  const previewAura = VANITY_AURAS.find((a) => a.id === previewAuraId);
  const previewDrone = getDroneById(previewDroneId);

  const isPreviewDiffering =
    previewHero.id !== selectedHeroId ||
    previewTrail.id !== selectedTrailId ||
    previewArmor.id !== selectedArmorId ||
    previewSword.id !== selectedSwordId ||
    previewAuraId !== selectedAuraId ||
    previewDroneId !== selectedDroneId;

  const resetPreviewToEquipped = () => {
    setPreviewHeroId(selectedHeroId);
    setPreviewTrailId(selectedTrailId);
    setPreviewArmorId(selectedArmorId);
    setPreviewSwordId(selectedSwordId);
    setPreviewAuraId(selectedAuraId);
    setPreviewDroneId(selectedDroneId);
  };

  const activePreviewLabel = `${previewHero.name.split('·')[0].trim()} · ${previewTrail.name}${
    previewAura ? ` · ${previewAura.name}` : ''
  }`;

  return (
    <div className="absolute inset-0 z-40 bg-slate-950/92 backdrop-blur-none flex flex-col p-4 sm:p-8 overflow-y-auto select-none pointer-events-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800 max-w-5xl mx-auto w-full">
        <button
          type="button"
          onClick={() => {
            soundManager.playUiClick('back');
            onBack();
          }}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 hover:text-white hover:border-cyan-400 text-sm font-cyber transition whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          Back to Menu
        </button>

        <h2 className="font-game font-extrabold text-xl sm:text-3xl tracking-wider uppercase text-amber-300">
          Pro Max Armory &amp; Heroes
        </h2>

        {/* Currency Bar */}
        <div className="flex items-center gap-3 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5">
          <div className="flex items-center gap-1.5 text-amber-400 font-cyber font-bold text-xs">
            <Coins className="w-3.5 h-3.5" />
            <span className="tabular-nums">{coins}</span>
          </div>
          <div className="h-3.5 w-[1px] bg-slate-700" />
          <div className="flex items-center gap-1.5 text-cyan-300 font-cyber font-bold text-xs">
            <Gem className="w-3.5 h-3.5" />
            <span className="tabular-nums">{crystals}</span>
          </div>
          <div className="h-3.5 w-[1px] bg-slate-700" />
          <div className="flex items-center gap-1 text-rose-300 font-cyber font-bold text-xs" title="3x Multiplier Tokens">
            <Zap className="w-3.5 h-3.5 text-amber-300" />
            <span className="tabular-nums">{multiplierTokens}</span>
          </div>
        </div>
      </div>

      {/* 3D Interactive Cosmetic Showcase + Tiered AdMob Rewarded Placements */}
      <div className="max-w-5xl mx-auto w-full mt-4 grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
        <div className="lg:col-span-6">
          <HeroShop3DPreview
            hero={previewHero}
            armor={previewArmor}
            sword={previewSword}
            trail={previewTrail}
            vanityAuraColor={previewAura?.color}
            drone={previewDrone}
            customNeonColors={customNeonColors}
            previewLabel={activePreviewLabel}
            isPreviewLocked={isPreviewDiffering}
            onResetToEquipped={resetPreviewToEquipped}
          />
        </div>

        <div className="lg:col-span-6 flex flex-col justify-between gap-2.5">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 px-4 py-2.5 flex items-center justify-between gap-2">
            <div>
              <div className="text-[10px] font-cyber font-bold uppercase tracking-wider text-cyan-300">
                3D Trail &amp; Aura Turntable
              </div>
              <p className="text-xs font-cyber text-slate-300">
                Tap <strong className="text-white">Preview 3D</strong> on any Hero, Trail, Aura, Armor, or Blade to inspect it rotating before unlocking.
              </p>
            </div>
            {isPreviewDiffering && (
              <button
                type="button"
                onClick={resetPreviewToEquipped}
                className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-200 text-[11px] font-cyber font-bold whitespace-nowrap shrink-0"
              >
                Reset Look
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onWatchFreeCoinsAd}
            className="flex items-center justify-between px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-950/90 to-slate-900 border border-amber-500/50 hover:border-amber-300 active:scale-[0.99] transition text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-300 shrink-0">
                <Coins className="w-4 h-4" />
              </div>
              <div>
                <div className="font-game font-bold text-sm text-white">Free +150 Sky Coins</div>
                <div className="text-[11px] font-cyber text-amber-300">Tier 1 · Standard Sponsor Drop</div>
              </div>
            </div>
            <span className="px-3 py-1 rounded-xl bg-amber-400 text-slate-950 font-game font-black text-xs uppercase flex items-center gap-1 whitespace-nowrap shrink-0">
              <Play className="w-3 h-3 fill-slate-950" />
              Claim
            </span>
          </button>

          <button
            type="button"
            onClick={onWatchFreeCrystalsAd}
            className="flex items-center justify-between px-4 py-2.5 rounded-2xl bg-gradient-to-r from-cyan-950/90 to-slate-900 border border-cyan-500/50 hover:border-cyan-300 active:scale-[0.99] transition text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-cyan-500/20 border border-cyan-400/50 flex items-center justify-center text-cyan-300 shrink-0">
                <Gem className="w-4 h-4" />
              </div>
              <div>
                <div className="font-game font-bold text-sm text-white">Free +20 Rift Crystals</div>
                <div className="text-[11px] font-cyber text-cyan-300">Tier 2 · Premium Gem Cache</div>
              </div>
            </div>
            <span className="px-3 py-1 rounded-xl bg-cyan-400 text-slate-950 font-game font-black text-xs uppercase flex items-center gap-1 whitespace-nowrap shrink-0">
              <Play className="w-3 h-3 fill-slate-950" />
              Claim
            </span>
          </button>

          {onWatchMultiplierTokenAd && (
            <button
              type="button"
              onClick={onWatchMultiplierTokenAd}
              className="flex items-center justify-between px-4 py-2.5 rounded-2xl bg-gradient-to-r from-rose-950/90 via-amber-950/75 to-slate-900 border border-amber-400/75 hover:border-amber-200 active:scale-[0.99] transition text-left shadow-lg shadow-amber-950/40"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-300/75 flex items-center justify-center text-amber-300 shrink-0">
                  <Zap className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-game font-bold text-sm text-white">
                    +2 Multiplier Tokens + 250c
                  </div>
                  <div className="text-[11px] font-cyber text-amber-300">
                    Tier 3 Elite Bundle · +10 Crystals
                  </div>
                </div>
              </div>
              <span className="px-3 py-1 rounded-xl bg-gradient-to-r from-amber-400 to-rose-400 text-slate-950 font-game font-black text-xs uppercase flex items-center gap-1 whitespace-nowrap shrink-0">
                <Play className="w-3 h-3 fill-slate-950" />
                2x Claim
              </span>
            </button>
          )}
        </div>
      </div>

      {/* 6-Tab Bar */}
      <div className="flex flex-wrap items-center justify-center gap-2 max-w-5xl mx-auto my-5 w-full">
        <button
          type="button"
          onClick={() => {
            soundManager.playUiClick('tab');
            setTab('heroes');
          }}
          className={`px-3.5 py-2 rounded-xl font-game font-bold text-xs sm:text-sm tracking-wider uppercase flex items-center justify-center gap-2 transition whitespace-nowrap shrink-0 ${
            tab === 'heroes'
              ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Users className="w-4 h-4 shrink-0" />
          Heroes (4)
        </button>
        <button
          type="button"
          onClick={() => {
            soundManager.playUiClick('tab');
            setTab('trails');
          }}
          className={`px-3.5 py-2 rounded-xl font-game font-bold text-xs sm:text-sm tracking-wider uppercase flex items-center justify-center gap-2 transition whitespace-nowrap shrink-0 ${
            tab === 'trails'
              ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Wind className="w-4 h-4 shrink-0" />
          8D Trails (6)
        </button>
        <button
          type="button"
          onClick={() => {
            soundManager.playUiClick('tab');
            setTab('auras');
          }}
          className={`px-3.5 py-2 rounded-xl font-game font-bold text-xs sm:text-sm tracking-wider uppercase flex items-center justify-center gap-2 transition whitespace-nowrap shrink-0 ${
            tab === 'auras'
              ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Orbit className="w-4 h-4 shrink-0" />
          Auras ({VANITY_AURAS.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('armor')}
          className={`px-3.5 py-2 rounded-xl font-game font-bold text-xs sm:text-sm tracking-wider uppercase flex items-center justify-center gap-2 transition whitespace-nowrap shrink-0 ${
            tab === 'armor'
              ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Shield className="w-4 h-4 shrink-0" />
          Armor Suits
        </button>
        <button
          type="button"
          onClick={() => setTab('swords')}
          className={`px-3.5 py-2 rounded-xl font-game font-bold text-xs sm:text-sm tracking-wider uppercase flex items-center justify-center gap-2 transition whitespace-nowrap shrink-0 ${
            tab === 'swords'
              ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Sword className="w-4 h-4 shrink-0" />
          Energy Blades
        </button>
        <button
          type="button"
          onClick={() => setTab('upgrades')}
          className={`px-3.5 py-2 rounded-xl font-game font-bold text-xs sm:text-sm tracking-wider uppercase flex items-center justify-center gap-2 transition whitespace-nowrap shrink-0 ${
            tab === 'upgrades'
              ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Zap className="w-4 h-4 shrink-0" />
          Upgrades
        </button>
        <button
          type="button"
          onClick={() => setTab('drones')}
          className={`px-3.5 py-2 rounded-xl font-game font-bold text-xs sm:text-sm tracking-wider uppercase flex items-center justify-center gap-2 transition whitespace-nowrap shrink-0 ${
            tab === 'drones'
              ? 'bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 shadow-md shadow-emerald-500/30'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Bot className="w-4 h-4 shrink-0" />
          Drones
        </button>
        <button
          type="button"
          onClick={() => setTab('neon')}
          className={`px-3.5 py-2 rounded-xl font-game font-bold text-xs sm:text-sm tracking-wider uppercase flex items-center justify-center gap-2 transition whitespace-nowrap shrink-0 ${
            tab === 'neon'
              ? 'bg-gradient-to-r from-fuchsia-400 to-amber-300 text-slate-950 shadow-md shadow-fuchsia-500/30'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Palette className="w-4 h-4 shrink-0" />
          Neon Studio
        </button>
      </div>

      {/* Tab Content */}
      <div className="max-w-5xl mx-auto w-full pb-8">
        {/* Playable Heroes Tab */}
        {tab === 'heroes' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {HERO_CHARACTERS.map((hero) => {
              const isUnlocked = hero.unlocked || unlockedHeroes.includes(hero.id);
              const isEquipped = selectedHeroId === hero.id;
              const canAffordCoins = coins >= hero.costCoins;
              const canAffordCrystals = crystals >= hero.costCrystals;
              const mastery = getHeroMasterySnapshot(hero.id, heroMasteryXp);

              return (
                <div
                  key={hero.id}
                  className={`rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                    isEquipped
                      ? 'border-cyan-400 bg-cyan-950/30 ring-1 ring-cyan-400'
                      : 'border-slate-800 bg-slate-900/70'
                  }`}
                >
                  <div>
                    {/* 3D Archetype Swatch Preview */}
                    <div
                      className="w-full h-24 rounded-xl mb-3 flex items-center justify-center relative overflow-hidden border border-slate-700"
                      style={{
                        background: `linear-gradient(135deg, ${hero.primaryColor} 0%, #020617 65%, ${hero.emissiveColor}33 100%)`,
                      }}
                    >
                      <div
                        style={{
                          backgroundColor: hero.accentColor,
                          boxShadow: `0 0 22px ${hero.emissiveColor}`,
                        }}
                        className="w-11 h-11 rounded-full border-2 border-white"
                      />
                      <span className="absolute bottom-2 right-2 text-[10px] font-cyber font-bold text-slate-200 uppercase">
                        {ARCHETYPE_LABELS[hero.archetype]}
                      </span>
                      <span className="absolute top-2 right-2 text-[10px] font-cyber bg-slate-950/90 border border-amber-400/60 text-amber-300 px-2 py-0.5 rounded font-black tabular-nums">
                        {mastery.isMaxLevel ? 'MASTER' : `LV.${mastery.level}`}
                      </span>
                      {isEquipped && (
                        <span className="absolute top-2 left-2 text-[10px] font-cyber bg-cyan-400 text-slate-950 px-2 py-0.5 rounded font-black">
                          ACTIVE HERO
                        </span>
                      )}
                    </div>

                    <div className="text-[11px] font-cyber font-bold text-amber-300 uppercase mb-0.5">
                      {hero.title}
                    </div>
                    <h3 className="font-game font-bold text-lg text-white mb-1">{hero.name}</h3>
                    <p className="text-xs text-slate-400 leading-relaxed mb-2.5">
                      {hero.description}
                    </p>

                    <div className="text-xs font-cyber text-cyan-300 font-bold mb-2.5 border-t border-slate-800 pt-2">
                      Perk: {hero.perkLabel}
                    </div>

                    {/* Hero Mastery XP & Signature Passive Perks */}
                    <div className="mb-3 rounded-xl bg-slate-950/85 border border-slate-800 p-2.5 space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-cyber">
                        <span className="flex items-center gap-1 font-bold text-amber-300 uppercase">
                          <Award className="w-3 h-3 shrink-0" />
                          Mastery Lv.{mastery.level}/5
                        </span>
                        <span className="text-slate-300 tabular-nums font-bold">
                          {mastery.nextLevelXp !== null
                            ? `${mastery.xp}/${mastery.nextLevelXp} XP`
                            : `${mastery.xp} XP · MAX`}
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-amber-400 to-cyan-400 transition-all"
                          style={{ width: `${mastery.progressPct}%` }}
                        />
                      </div>
                      {mastery.tiers.length > 0 && (
                        <div className="pt-1 space-y-1">
                          {mastery.tiers.map((tier) => {
                            const tierUnlocked = mastery.level >= tier.level;
                            return (
                              <div
                                key={`${hero.id}_tier_${tier.level}`}
                                className={`flex items-start gap-1.5 text-[10px] leading-tight ${
                                  tierUnlocked ? 'text-emerald-300' : 'text-slate-500'
                                }`}
                              >
                                {tierUnlocked ? (
                                  <CheckCircle2 className="w-3 h-3 shrink-0 mt-0.5 text-emerald-400" />
                                ) : (
                                  <Lock className="w-3 h-3 shrink-0 mt-0.5 text-slate-600" />
                                )}
                                <span>
                                  <strong className={tierUnlocked ? 'text-white' : 'text-slate-400'}>
                                    Lv.{tier.level} {tier.title}:
                                  </strong>{' '}
                                  {tier.perkSummary}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setPreviewHeroId(hero.id)}
                      className={`w-full py-1.5 rounded-xl border text-[11px] font-cyber font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition whitespace-nowrap ${
                        previewHeroId === hero.id
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                          : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-cyan-400 hover:text-white'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5 shrink-0" />
                      {previewHeroId === hero.id ? 'In 3D Preview' : 'Preview 3D'}
                    </button>

                    {isEquipped ? (
                      <div className="w-full py-2 rounded-xl bg-cyan-950/80 text-cyan-300 font-cyber text-xs font-bold text-center border border-cyan-800 flex items-center justify-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Deployed In-Game
                      </div>
                    ) : isUnlocked ? (
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewHeroId(hero.id);
                          onEquipHero(hero);
                        }}
                        className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-game font-bold text-xs uppercase tracking-wider transition whitespace-nowrap"
                      >
                        Select Hero
                      </button>
                    ) : (
                      <>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => onBuyHero(hero, 'coins')}
                            disabled={!canAffordCoins}
                            className={`py-2 px-2 rounded-xl font-game font-bold text-[11px] uppercase tracking-wide flex items-center justify-center gap-1 transition whitespace-nowrap ${
                              canAffordCoins
                                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                                : 'bg-slate-800 text-slate-500 opacity-60'
                            }`}
                          >
                            <Coins className="w-3.5 h-3.5 shrink-0" />
                            {hero.costCoins}c
                          </button>
                          <button
                            type="button"
                            onClick={() => onBuyHero(hero, 'crystals')}
                            disabled={!canAffordCrystals}
                            className={`py-2 px-2 rounded-xl font-game font-bold text-[11px] uppercase tracking-wide flex items-center justify-center gap-1 transition whitespace-nowrap ${
                              canAffordCrystals
                                ? 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
                                : 'bg-slate-800 text-slate-500 opacity-60'
                            }`}
                          >
                            <Gem className="w-3.5 h-3.5 shrink-0" />
                            {hero.costCrystals}g
                          </button>
                        </div>
                        {hero.unlockHint && (
                          <div className="text-[10px] font-cyber text-amber-300/85 text-center leading-tight">
                            {hero.unlockHint}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Customizable Particle Trails Tab */}
        {tab === 'trails' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {TRAIL_COSMETICS.map((trail) => {
              const isUnlocked = trail.unlocked || unlockedTrails.includes(trail.id);
              const isEquipped = selectedTrailId === trail.id;
              const canAffordCoins = coins >= trail.costCoins;
              const canAffordCrystals = crystals >= trail.costCrystals;
              const gradientCss = `linear-gradient(90deg, ${trail.hexPreview.join(', ')})`;

              return (
                <div
                  key={trail.id}
                  className={`rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                    isEquipped
                      ? 'border-cyan-400 bg-cyan-950/30 ring-1 ring-cyan-400'
                      : 'border-slate-800 bg-slate-900/70'
                  }`}
                >
                  <div>
                    {/* Vibrant Particle Ribbon Preview */}
                    <div className="w-full h-24 rounded-xl mb-3 flex flex-col items-center justify-center relative overflow-hidden border border-slate-700 bg-slate-950 px-4">
                      <div
                        style={{
                          background: gradientCss,
                          boxShadow: `0 0 22px ${trail.hexPreview[0]}`,
                        }}
                        className="w-full h-4 rounded-full"
                      />
                      <div className="flex items-center gap-2 mt-2.5">
                        {trail.hexPreview.map((hex, i) => (
                          <span
                            key={`${trail.id}_dot_${i}`}
                            style={{ backgroundColor: hex, boxShadow: `0 0 8px ${hex}` }}
                            className="w-2.5 h-2.5 rounded-full"
                          />
                        ))}
                      </div>
                      <span className="absolute bottom-1.5 right-2.5 text-[10px] font-cyber font-bold text-slate-300 uppercase">
                        {TRAIL_STYLE_LABELS[trail.style]}
                      </span>
                      {isEquipped && (
                        <span className="absolute top-2 left-2 text-[10px] font-cyber bg-cyan-400 text-slate-950 px-2 py-0.5 rounded font-black">
                          EQUIPPED
                        </span>
                      )}
                    </div>

                    <h3 className="font-game font-bold text-lg text-white mb-1">{trail.name}</h3>
                    <p className="text-xs text-slate-400 leading-relaxed mb-4">
                      {trail.description}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setPreviewTrailId(trail.id)}
                      className={`w-full py-1.5 rounded-xl border text-[11px] font-cyber font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition whitespace-nowrap ${
                        previewTrailId === trail.id
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                          : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-cyan-400 hover:text-white'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5 shrink-0" />
                      {previewTrailId === trail.id ? 'Rotating in 3D' : 'Preview 3D'}
                    </button>

                    {isEquipped ? (
                      <div className="w-full py-2 rounded-xl bg-cyan-950/80 text-cyan-300 font-cyber text-xs font-bold text-center border border-cyan-800 flex items-center justify-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Active Particle Trail
                      </div>
                    ) : isUnlocked ? (
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewTrailId(trail.id);
                          onEquipTrail(trail);
                        }}
                        className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-game font-bold text-xs uppercase tracking-wider transition whitespace-nowrap"
                      >
                        Equip Trail
                      </button>
                    ) : (
                      <>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => onBuyTrail(trail, 'coins')}
                            disabled={!canAffordCoins}
                            className={`py-2 px-2 rounded-xl font-game font-bold text-[11px] uppercase tracking-wide flex items-center justify-center gap-1 transition whitespace-nowrap ${
                              canAffordCoins
                                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                                : 'bg-slate-800 text-slate-500 opacity-60'
                            }`}
                          >
                            <Coins className="w-3.5 h-3.5 shrink-0" />
                            {trail.costCoins}c
                          </button>
                          <button
                            type="button"
                            onClick={() => onBuyTrail(trail, 'crystals')}
                            disabled={!canAffordCrystals}
                            className={`py-2 px-2 rounded-xl font-game font-bold text-[11px] uppercase tracking-wide flex items-center justify-center gap-1 transition whitespace-nowrap ${
                              canAffordCrystals
                                ? 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
                                : 'bg-slate-800 text-slate-500 opacity-60'
                            }`}
                          >
                            <Gem className="w-3.5 h-3.5 shrink-0" />
                            {trail.costCrystals}g
                          </button>
                        </div>
                        {trail.unlockHint && (
                          <div className="text-[10px] font-cyber text-emerald-300/85 text-center leading-tight">
                            {trail.unlockHint}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Vanity Streak Auras Tab (3D Ring Preview) */}
        {tab === 'auras' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {VANITY_AURAS.map((aura) => {
              const isUnlocked = loginStreak >= aura.requiredStreak;
              const isEquipped = selectedAuraId === aura.id;
              const isPreviewing = previewAuraId === aura.id;

              return (
                <div
                  key={aura.id}
                  className={`rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                    isEquipped
                      ? 'border-cyan-400 bg-cyan-950/30 ring-1 ring-cyan-400'
                      : 'border-slate-800 bg-slate-900/70'
                  }`}
                >
                  <div>
                    <div className="w-full h-24 rounded-xl mb-3 flex items-center justify-center relative overflow-hidden border border-slate-700 bg-slate-950">
                      <div
                        style={{
                          borderColor: aura.color,
                          boxShadow: `0 0 24px ${aura.color}`,
                        }}
                        className="w-14 h-14 rounded-full border-4 flex items-center justify-center"
                      >
                        <Orbit style={{ color: aura.color }} className="w-6 h-6" />
                      </div>
                      {isEquipped && (
                        <span className="absolute top-2 left-2 text-[10px] font-cyber bg-cyan-400 text-slate-950 px-2 py-0.5 rounded font-black">
                          EQUIPPED
                        </span>
                      )}
                    </div>

                    <div className="text-[10px] font-cyber font-bold text-amber-300 uppercase mb-0.5">
                      {aura.badgeName}
                    </div>
                    <h3 className="font-game font-bold text-lg text-white mb-1">{aura.name}</h3>
                    <p className="text-xs text-slate-400 leading-relaxed mb-4">
                      Radiant 3D halo orbiting your runner. Unlocks permanently at a {aura.requiredStreak}-day login streak.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setPreviewAuraId(aura.id)}
                      className={`w-full py-1.5 rounded-xl border text-[11px] font-cyber font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition whitespace-nowrap ${
                        isPreviewing
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                          : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-cyan-400 hover:text-white'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5 shrink-0" />
                      {isPreviewing ? 'Rotating in 3D' : 'Preview 3D'}
                    </button>

                    {isEquipped ? (
                      <button
                        type="button"
                        onClick={() => onSelectAura?.(undefined)}
                        className="w-full py-2 rounded-xl bg-cyan-950/80 text-cyan-300 font-cyber text-xs font-bold border border-cyan-800 hover:border-cyan-400 transition whitespace-nowrap"
                      >
                        Equipped (Tap to Remove)
                      </button>
                    ) : isUnlocked && onSelectAura ? (
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewAuraId(aura.id);
                          onSelectAura(aura.id);
                        }}
                        className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-game font-bold text-xs uppercase tracking-wider transition whitespace-nowrap"
                      >
                        Equip Aura
                      </button>
                    ) : (
                      <div className="w-full py-2 px-2 rounded-xl bg-slate-950 border border-slate-800 text-amber-300/90 font-cyber text-[11px] font-bold text-center tabular-nums">
                        Streak: {loginStreak}/{aura.requiredStreak} Days
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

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

                    <h3 className="font-game font-bold text-lg text-white mb-1">{armor.name}</h3>
                    <p className="text-xs text-slate-400 leading-relaxed mb-4">
                      {armor.description}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setPreviewArmorId(armor.id)}
                      className={`w-full py-1.5 rounded-xl border text-[11px] font-cyber font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition whitespace-nowrap ${
                        previewArmorId === armor.id
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                          : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-cyan-400 hover:text-white'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5 shrink-0" />
                      {previewArmorId === armor.id ? 'In 3D Preview' : 'Preview 3D'}
                    </button>

                    {isEquipped ? (
                      <div className="w-full py-2 rounded-xl bg-cyan-950/80 text-cyan-300 font-cyber text-xs font-bold text-center border border-cyan-800">
                        Active In-Battle
                      </div>
                    ) : isUnlocked ? (
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewArmorId(armor.id);
                          onEquipArmor(armor);
                        }}
                        className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-game font-bold text-xs uppercase tracking-wider transition whitespace-nowrap"
                      >
                        Equip Armor
                      </button>
                    ) : armor.weeklyExclusive ? (
                      <div className="w-full py-2 px-2.5 rounded-xl bg-purple-950/60 border border-pink-500/40 text-pink-200 font-cyber text-[11px] font-bold text-center">
                        {armor.unlockHint || 'Weekly Bounty Exclusive'}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onBuyArmor(armor)}
                        disabled={!canAfford}
                        className={`w-full py-2 rounded-xl font-game font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition whitespace-nowrap ${
                          canAfford
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-500 opacity-60'
                        }`}
                      >
                        <Gem className="w-3.5 h-3.5 shrink-0" />
                        Unlock ({armor.cost} Crystals)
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
                        style={{
                          backgroundColor: sword.glowColor,
                          boxShadow: `0 0 20px ${sword.glowColor}`,
                        }}
                        className="w-2 h-16 rounded-full rotate-45"
                      />
                      {isEquipped && (
                        <span className="absolute top-2 left-2 text-[10px] font-cyber bg-cyan-400 text-slate-950 px-2 py-0.5 rounded font-black">
                          EQUIPPED
                        </span>
                      )}
                    </div>

                    <h3 className="font-game font-bold text-lg text-white mb-1">{sword.name}</h3>
                    <p className="text-xs text-slate-400 leading-relaxed mb-2">
                      {sword.description}
                    </p>
                    <div className="text-xs font-cyber text-amber-400 font-bold mb-4">
                      Damage Multiplier: {sword.damageMultiplier}x
                    </div>
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setPreviewSwordId(sword.id)}
                      className={`w-full py-1.5 rounded-xl border text-[11px] font-cyber font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition whitespace-nowrap ${
                        previewSwordId === sword.id
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                          : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-cyan-400 hover:text-white'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5 shrink-0" />
                      {previewSwordId === sword.id ? 'In 3D Preview' : 'Preview 3D'}
                    </button>

                    {isEquipped ? (
                      <div className="w-full py-2 rounded-xl bg-cyan-950/80 text-cyan-300 font-cyber text-xs font-bold text-center border border-cyan-800">
                        Equipped Weapon
                      </div>
                    ) : isUnlocked ? (
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewSwordId(sword.id);
                          onEquipSword(sword);
                        }}
                        className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-game font-bold text-xs uppercase tracking-wider transition whitespace-nowrap"
                      >
                        Equip Sword
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onBuySword(sword)}
                        disabled={!canAfford}
                        className={`w-full py-2 rounded-xl font-game font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition whitespace-nowrap ${
                          canAfford
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-500 opacity-60'
                        }`}
                      >
                        <Gem className="w-3.5 h-3.5 shrink-0" />
                        Unlock ({sword.cost} Crystals)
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

                    <h3 className="font-game font-bold text-xl text-white mb-1">{upg.name}</h3>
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
                        type="button"
                        onClick={() => onUpgradeSkill(upg.id, nextCost)}
                        disabled={!canAfford}
                        className={`w-full py-2 rounded-xl font-game font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition whitespace-nowrap ${
                          canAfford
                            ? 'bg-gradient-to-r from-amber-500 to-amber-600 hover:brightness-110 text-slate-950 shadow-md shadow-amber-950/40'
                            : 'bg-slate-800 text-slate-500 opacity-60'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        Upgrade ({nextCost} Coins)
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Flying Companion Drones Tab */}
        {tab === 'drones' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {COMPANION_DRONES.map((drone) => {
              const isUnlocked =
                (drone.costCoins === 0 && drone.costCrystals === 0) ||
                unlockedDroneIds.includes(drone.id);
              const isEquipped = selectedDroneId === drone.id;
              const canAffordCoins = drone.costCoins > 0 && coins >= drone.costCoins;
              const canAffordCrystals = drone.costCrystals > 0 && crystals >= drone.costCrystals;
              return (
                <div
                  key={drone.id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition ${
                    isEquipped
                      ? 'border-emerald-400 bg-emerald-950/30 ring-1 ring-emerald-400'
                      : 'border-slate-800 bg-slate-900/80'
                  }`}
                >
                  <div>
                    <div
                      className="h-20 rounded-xl border border-slate-700/80 mb-3 flex items-center justify-between px-4"
                      style={{
                        background: `linear-gradient(135deg, ${drone.bodyColor} 0%, #020617 65%, ${drone.glowColor}33 100%)`,
                      }}
                    >
                      <div
                        className="w-11 h-11 rounded-2xl border-2 flex items-center justify-center shadow-lg"
                        style={{
                          borderColor: drone.glowColor,
                          boxShadow: `0 0 20px ${drone.glowColor}88`,
                        }}
                      >
                        <Bot className="w-6 h-6" style={{ color: drone.glowColor }} />
                      </div>
                      <button
                        type="button"
                        onClick={() => setPreviewDroneId(drone.id)}
                        className="px-2.5 py-1 rounded-lg bg-slate-950/85 border border-cyan-400/50 text-cyan-200 text-[10px] font-game font-bold uppercase flex items-center gap-1 hover:border-cyan-200"
                      >
                        <Eye className="w-3 h-3" />
                        Preview 3D
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-game font-black text-base text-white">{drone.name}</h4>
                      <span className="text-[10px] font-cyber font-bold uppercase text-cyan-300">
                        {drone.title}
                      </span>
                    </div>
                    <p className="text-[11px] font-cyber text-slate-300 mt-1">{drone.description}</p>
                    <div className="mt-2 px-2.5 py-1 rounded-lg bg-slate-950/90 border border-emerald-500/40 text-emerald-300 text-[10px] font-cyber font-bold">
                      {drone.perkLabel}
                    </div>
                  </div>
                  {isUnlocked ? (
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewDroneId(drone.id);
                        onEquipDrone?.(drone);
                      }}
                      className={`w-full py-2 rounded-xl font-game font-black text-xs uppercase tracking-wider transition ${
                        isEquipped
                          ? 'bg-emerald-500/25 border border-emerald-400 text-emerald-200'
                          : 'bg-gradient-to-r from-cyan-500 to-emerald-400 text-slate-950 hover:brightness-110'
                      }`}
                    >
                      {isEquipped ? 'Equipped' : 'Equip Drone'}
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      {drone.costCoins > 0 && (
                        <button
                          type="button"
                          disabled={!canAffordCoins}
                          onClick={() => onBuyDrone?.(drone, 'coins')}
                          className={`flex-1 py-2 rounded-xl font-game font-bold text-[11px] uppercase flex items-center justify-center gap-1 ${
                            canAffordCoins
                              ? 'bg-amber-400 text-slate-950 hover:brightness-110'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <Coins className="w-3.5 h-3.5" />
                          {drone.costCoins}
                        </button>
                      )}
                      {drone.costCrystals > 0 && (
                        <button
                          type="button"
                          disabled={!canAffordCrystals}
                          onClick={() => onBuyDrone?.(drone, 'crystals')}
                          className={`flex-1 py-2 rounded-xl font-game font-bold text-[11px] uppercase flex items-center justify-center gap-1 ${
                            canAffordCrystals
                              ? 'bg-cyan-400 text-slate-950 hover:brightness-110'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <Gem className="w-3.5 h-3.5" />
                          {drone.costCrystals}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Custom Neon Color Studio Tab */}
        {tab === 'neon' && customNeonColors && onChangeCustomNeonColors && (
          <div className="rounded-2xl border border-fuchsia-400/50 bg-slate-900/90 p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-game font-black text-lg text-white flex items-center gap-2">
                  <Palette className="w-5 h-5 text-fuchsia-300" />
                  Custom Neon Color Studio
                </h3>
                <p className="text-xs font-cyber text-slate-300">
                  Live-paint your hero armor accents, visor glow, and 8D trail stream in real time.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChangeCustomNeonColors({
                    ...customNeonColors,
                    enabled: !customNeonColors.enabled,
                  })
                }
                className={`px-4 py-2 rounded-xl font-game font-black text-xs uppercase tracking-wider border transition ${
                  customNeonColors.enabled
                    ? 'bg-gradient-to-r from-fuchsia-500 to-cyan-400 border-white text-slate-950 shadow-lg shadow-fuchsia-500/30'
                    : 'bg-slate-800 border-slate-600 text-slate-300 hover:border-cyan-400'
                }`}
              >
                {customNeonColors.enabled ? 'Studio Override: ON' : 'Studio Override: OFF'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { key: 'heroAccentHex' as const, label: 'Hero Armor & Cape Accent' },
                { key: 'heroGlowHex' as const, label: 'Visor & Wing Neon Glow' },
                { key: 'trailColorHex' as const, label: 'Trail Stream Core' },
              ].map((field) => (
                <div
                  key={field.key}
                  className="rounded-2xl border border-slate-700/80 bg-slate-950/90 p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-game font-bold text-xs uppercase text-white">
                      {field.label}
                    </span>
                    <input
                      type="color"
                      value={customNeonColors[field.key]}
                      onChange={(e) =>
                        onChangeCustomNeonColors({
                          ...customNeonColors,
                          enabled: true,
                          [field.key]: e.target.value,
                        })
                      }
                      aria-label={field.label}
                      className="w-8 h-8 rounded-lg border border-slate-600 bg-transparent cursor-pointer"
                    />
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {NEON_STUDIO_SWATCHES.map((sw) => {
                      const active =
                        customNeonColors[field.key].toLowerCase() === sw.hex.toLowerCase();
                      return (
                        <button
                          key={sw.hex}
                          type="button"
                          title={sw.name}
                          onClick={() =>
                            onChangeCustomNeonColors({
                              ...customNeonColors,
                              enabled: true,
                              [field.key]: sw.hex,
                            })
                          }
                          className={`h-7 rounded-lg border-2 transition active:scale-95 ${
                            active ? 'border-white scale-105' : 'border-slate-700 hover:border-slate-400'
                          }`}
                          style={{ backgroundColor: sw.hex }}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5 pb-12">
          <NativeAdCard
            placement="armory_footer"
            onFallbackAction={onNativeFallbackAction}
          />
        </div>
      </div>
    </div>
  );
};
