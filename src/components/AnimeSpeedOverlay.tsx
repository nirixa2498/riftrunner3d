/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { PlayerStats } from '../types/game';

interface AnimeSpeedOverlayProps {
  playerStats: PlayerStats;
}

/**
 * Renders perimeter anime speed lines during turbo / stunt states and bold comic action callouts.
 * Strictly pointer-events-none and keeps the central 3D play viewport completely unobstructed.
 */
export const AnimeSpeedOverlay: React.FC<AnimeSpeedOverlayProps> = ({ playerStats }) => {
  const isHighSpeed = Boolean(
    playerStats.isDashing ||
      playerStats.isHoverBiking ||
      playerStats.isGrappling ||
      playerStats.isGravityFlipped ||
      playerStats.isWallRunning ||
      playerStats.isZiplining ||
      playerStats.ultimateState?.isActive ||
      playerStats.bonusRealmState?.active ||
      playerStats.feverTimer > 0
  );

  const [callout, setCallout] = useState<{ text: string; color: string; id: number } | null>(null);

  useEffect(() => {
    let nextText = '';
    let nextColor = 'text-cyan-300';
    if (playerStats.ultimateState?.isActive) {
      nextText = `${playerStats.ultimateState.label}!`;
      nextColor = 'text-amber-300';
    } else if (playerStats.isZiplining) {
      nextText = 'ZIPLINE!';
      nextColor = 'text-cyan-300';
    } else if (playerStats.isHoverBiking) {
      nextText = 'TURBO BIKE!';
      nextColor = 'text-amber-300';
    } else if (playerStats.isGravityFlipped) {
      nextText = 'FLIP!';
      nextColor = 'text-fuchsia-300';
    } else if (playerStats.isGrappling) {
      nextText = 'SWING!';
      nextColor = 'text-cyan-200';
    } else if (playerStats.isDashing) {
      nextText = 'ZOOM!';
      nextColor = 'text-sky-300';
    } else if (playerStats.isAttacking) {
      nextText = 'SLASH!';
      nextColor = 'text-rose-300';
    } else if (playerStats.bonusRealmState?.active) {
      nextText = 'RIFT WARP!';
      nextColor = 'text-amber-300';
    } else if (playerStats.pursuitBossState?.active) {
      nextText = 'TITAN PURSUIT!';
      nextColor = 'text-rose-300';
    } else if (playerStats.activeWeatherHazard?.kind === 'lightning') {
      nextText = 'LIGHTNING!';
      nextColor = 'text-yellow-300';
    } else if (playerStats.activeWeatherHazard?.kind === 'wind') {
      nextText = 'WIND GUST!';
      nextColor = 'text-teal-300';
    }
    if (!nextText) return;
    const id = Date.now();
    setCallout({ text: nextText, color: nextColor, id });
    const t = window.setTimeout(() => {
      setCallout((prev) => (prev && prev.id === id ? null : prev));
    }, 620);
    return () => window.clearTimeout(t);
  }, [
    playerStats.ultimateState?.isActive,
    playerStats.ultimateState?.label,
    playerStats.isZiplining,
    playerStats.isHoverBiking,
    playerStats.isGravityFlipped,
    playerStats.isGrappling,
    playerStats.isDashing,
    playerStats.isAttacking,
    playerStats.bonusRealmState?.active,
    playerStats.pursuitBossState?.active,
    playerStats.activeWeatherHazard?.kind,
  ]);

  if (!isHighSpeed && !callout) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-10 pointer-events-none overflow-hidden motion-reduce:hidden"
    >
      {/* Perimeter radial anime speed lines */}
      {isHighSpeed && (
        <svg
          className="w-full h-full opacity-55"
          viewBox="0 0 1000 600"
          preserveAspectRatio="none"
        >
          <g stroke={playerStats.isHoverBiking ? '#fde047' : '#67e8f9'} strokeLinecap="round">
            <line x1="0" y1="60" x2="145" y2="140" strokeWidth="2.4" opacity="0.7" />
            <line x1="0" y1="180" x2="120" y2="215" strokeWidth="1.6" opacity="0.55" />
            <line x1="0" y1="420" x2="130" y2="380" strokeWidth="2.2" opacity="0.65" />
            <line x1="0" y1="540" x2="155" y2="455" strokeWidth="2.6" opacity="0.7" />
            <line x1="1000" y1="55" x2="855" y2="135" strokeWidth="2.6" opacity="0.72" />
            <line x1="1000" y1="190" x2="875" y2="225" strokeWidth="1.8" opacity="0.55" />
            <line x1="1000" y1="415" x2="870" y2="375" strokeWidth="2.0" opacity="0.6" />
            <line x1="1000" y1="545" x2="845" y2="460" strokeWidth="2.5" opacity="0.7" />
            <line x1="220" y1="0" x2="290" y2="75" strokeWidth="1.8" opacity="0.45" />
            <line x1="780" y1="0" x2="710" y2="75" strokeWidth="1.8" opacity="0.45" />
          </g>
        </svg>
      )}

      {/* Corner Comic Action Callout (keeps center play lane totally clear) */}
      {callout && (
        <div
          key={callout.id}
          className={`animate-milestone-pop fixed bottom-[18%] right-5 sm:right-10 font-game font-black italic text-xl sm:text-3xl tracking-wider uppercase drop-shadow-[0_4px_0_rgba(2,6,23,0.95)] ${callout.color}`}
        >
          {callout.text}
        </div>
      )}
    </div>
  );
};
