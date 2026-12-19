/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface NeonAuraOverlayProps {
  /** 'menu' keeps ambient calm; 'hud' scales with combat/combo; 'raid' shifts to mythic crimson/gold energy */
  variant?: 'menu' | 'hud' | 'raid';
  /** 0..1 intensity multiplier (e.g. from combo or Fever timer) */
  intensity?: number;
  className?: string;
}

const AURA_MOTES = [
  { id: 0, left: '6%', top: '18%', size: 6, color: '#22d3ee', delay: '0s', dur: '6.8s' },
  { id: 1, left: '16%', top: '76%', size: 5, color: '#e879f9', delay: '0.9s', dur: '7.4s' },
  { id: 2, left: '28%', top: '28%', size: 4, color: '#fde047', delay: '1.8s', dur: '8.2s' },
  { id: 3, left: '44%', top: '12%', size: 5, color: '#38bdf8', delay: '2.5s', dur: '6.5s' },
  { id: 4, left: '64%', top: '16%', size: 6, color: '#c084fc', delay: '0.4s', dur: '7.8s' },
  { id: 5, left: '78%', top: '34%', size: 4, color: '#34d399', delay: '1.5s', dur: '7.1s' },
  { id: 6, left: '88%', top: '70%', size: 6, color: '#fb7185', delay: '2.1s', dur: '6.9s' },
  { id: 7, left: '93%', top: '22%', size: 5, color: '#fde047', delay: '0.6s', dur: '8.6s' },
  { id: 8, left: '12%', top: '50%', size: 4, color: '#38bdf8', delay: '3.1s', dur: '8.0s' },
  { id: 9, left: '84%', top: '52%', size: 5, color: '#e879f9', delay: '1.2s', dur: '7.6s' },
];

/**
 * Lightweight, GPU-composited (transform + opacity only) 8D particle aura overlay.
 * Leaves the center 3D viewport completely crisp and unobstructed with zero backdrop blur.
 */
export const NeonAuraOverlay: React.FC<NeonAuraOverlayProps> = React.memo(
  ({ variant = 'menu', intensity = 0.55, className = '' }) => {
    const clamped = Math.max(0.2, Math.min(1, intensity));
    const palette =
      variant === 'raid'
        ? {
            ringA: 'rgba(251, 113, 133, 0.34)',
            ringB: 'rgba(251, 191, 36, 0.3)',
            cornerLeft: 'radial-gradient(circle at 12% 18%, rgba(244,63,94,0.24), transparent 46%)',
            cornerRight: 'radial-gradient(circle at 88% 82%, rgba(251,191,36,0.2), transparent 48%)',
          }
        : variant === 'hud'
        ? {
            ringA: 'rgba(34, 211, 238, 0.28)',
            ringB: 'rgba(232, 121, 249, 0.24)',
            cornerLeft: 'radial-gradient(circle at 10% 15%, rgba(34,211,238,0.18), transparent 42%)',
            cornerRight: 'radial-gradient(circle at 90% 85%, rgba(232,121,249,0.16), transparent 44%)',
          }
        : {
            ringA: 'rgba(34, 211, 238, 0.26)',
            ringB: 'rgba(168, 85, 247, 0.22)',
            cornerLeft: 'radial-gradient(circle at 14% 16%, rgba(34,211,238,0.2), transparent 45%)',
            cornerRight: 'radial-gradient(circle at 86% 84%, rgba(245,158,11,0.16), transparent 46%)',
          };

    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 overflow-hidden z-[1] ${className}`}
        style={{ opacity: clamped }}
      >
        {/* Dual Corner Harmonic Neon Glow Fields */}
        <div
          className="absolute inset-0 animate-neon-aura-breathe"
          style={{ background: `${palette.cornerLeft}, ${palette.cornerRight}` }}
        />

        {/* Subtle Perimeter 8D Orbital Arcs (never block center playfield) */}
        <div
          className="absolute -top-24 -left-24 w-72 h-72 sm:w-96 sm:h-96 rounded-full border border-dashed animate-neon-orbit-slow"
          style={{ borderColor: palette.ringA }}
        />
        <div
          className="absolute -bottom-28 -right-24 w-80 h-80 sm:w-[28rem] sm:h-[28rem] rounded-full border animate-neon-orbit-reverse"
          style={{ borderColor: palette.ringB }}
        />

        {/* Floating Fluid 8D Particle Motes */}
        {AURA_MOTES.map((mote) => (
          <span
            key={mote.id}
            className="absolute rounded-full animate-neon-mote-float"
            style={{
              left: mote.left,
              top: mote.top,
              width: `${mote.size}px`,
              height: `${mote.size}px`,
              backgroundColor:
                variant === 'raid' && mote.id % 2 === 0 ? '#fb7185' : mote.color,
              boxShadow: `0 0 ${mote.size * 3}px ${
                variant === 'raid' && mote.id % 2 === 0 ? '#fb7185' : mote.color
              }`,
              animationDelay: mote.delay,
              animationDuration: mote.dur,
            }}
          />
        ))}
      </div>
    );
  }
);

NeonAuraOverlay.displayName = 'NeonAuraOverlay';
