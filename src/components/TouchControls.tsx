/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Zap, Sword, ArrowUp } from 'lucide-react';
import { InputState } from '../game/physics';
import { vibrationManager } from '../game/vibration';
import {
  CustomHudLayout,
  HudButtonsElevation,
  HudButtonsPosition,
  PlayerStats,
} from '../types/game';

interface TouchControlsProps {
  inputState: React.MutableRefObject<InputState>;
  playerStats: PlayerStats;
  sensitivity: number;
  invertTouchControls?: boolean;
  hudButtonsPosition?: HudButtonsPosition;
  hudButtonsElevation?: HudButtonsElevation;
  customHudLayout?: CustomHudLayout;
}

type SwipeDirection = 'left' | 'right' | 'up' | 'down';

const SWIPE_MAX_DURATION_MS = 750;
const DOUBLE_TAP_WINDOW_MS = 280;
const CHAIN_SWIPE_COOLDOWN_MS = 95;

interface ActiveGestureState {
  id: number;
  startX: number;
  startY: number;
  anchorX: number;
  anchorY: number;
  startTime: number;
  lastCommitTime: number;
  committedCount: number;
  lockedDirection: SwipeDirection | null;
}

export const TouchControls: React.FC<TouchControlsProps> = React.memo(({
  inputState,
  playerStats,
  sensitivity,
  invertTouchControls = false,
  hudButtonsPosition = 'right',
  hudButtonsElevation = 'standard',
  customHudLayout,
}) => {
  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const gestureRef = useRef<ActiveGestureState | null>(null);
  const lastTapTimeRef = useRef<number>(0);

  const sensitivityRef = useRef(sensitivity);
  sensitivityRef.current = sensitivity;
  const invertTouchRef = useRef(invertTouchControls);
  invertTouchRef.current = invertTouchControls;
  const energyRef = useRef(playerStats.currentEnergy);
  energyRef.current = playerStats.currentEnergy;

  const [showControlTip, setShowControlTip] = useState<boolean>(true);
  const [rippleIds, setRippleIds] = useState<{ slash: number; jump: number; dash: number }>({
    slash: 0,
    jump: 0,
    dash: 0,
  });
  const rippleTimersRef = useRef<Record<'slash' | 'jump' | 'dash', number>>({
    slash: 0,
    jump: 0,
    dash: 0,
  });

  const fireTouchFeedback = useCallback((key: 'slash' | 'jump' | 'dash') => {
    const id = Date.now() + Math.random();
    setRippleIds((prev) => ({ ...prev, [key]: id }));
    if (rippleTimersRef.current[key]) {
      window.clearTimeout(rippleTimersRef.current[key]);
    }
    rippleTimersRef.current[key] = window.setTimeout(() => {
      setRippleIds((prev) => (prev[key] === id ? { ...prev, [key]: 0 } : prev));
    }, 420);
    vibrationManager.vibrateCoinPickup();
  }, []);

  useEffect(() => {
    const timers = rippleTimersRef.current;
    const tipTimer = window.setTimeout(() => setShowControlTip(false), 2600);
    return () => {
      window.clearTimeout(tipTimer);
      window.clearTimeout(timers.slash);
      window.clearTimeout(timers.jump);
      window.clearTimeout(timers.dash);
    };
  }, []);

  /**
   * Calibrated mobile-first delta threshold in CSS px.
   * Responsive on 60Hz/90Hz/120Hz phones & tablets without accidental micro-jitter.
   */
  const getCalibratedThresholdPx = useCallback((axis: 'x' | 'y'): number => {
    const w = Math.max(320, typeof window !== 'undefined' ? window.innerWidth : 1024);
    const h = Math.max(320, typeof window !== 'undefined' ? window.innerHeight : 768);
    const minDim = Math.min(w, h);
    const clampedSens = Math.max(0.6, Math.min(2.0, sensitivityRef.current || 1.0));

    if (axis === 'x') {
      // Crisp lateral lane switch (~11-22 CSS px)
      return Math.max(10, Math.min(22, (minDim * 0.028) / clampedSens));
    }
    // Slight guard on vertical axis (~12-24 CSS px) so fast horizontal flicks stay pure
    return Math.max(12, Math.min(24, (minDim * 0.032) / clampedSens));
  }, []);

  const dispatchDirection = useCallback(
    (dir: SwipeDirection) => {
      setShowControlTip(false);
      const invertMult = invertTouchRef.current ? -1 : 1;
      if (dir === 'left') {
        inputState.current.pendingLaneDelta -= 1 * invertMult;
        inputState.current.moveX = -1 * invertMult;
      } else if (dir === 'right') {
        inputState.current.pendingLaneDelta += 1 * invertMult;
        inputState.current.moveX = 1 * invertMult;
      } else if (dir === 'up') {
        inputState.current.jumpPressed = true;
        inputState.current.jump = true;
      } else {
        inputState.current.slidePressed = true;
      }
    },
    [inputState]
  );

  const evaluateDeltaMove = useCallback(
    (clientX: number, clientY: number) => {
      const gesture = gestureRef.current;
      if (!gesture) return;

      const now = performance.now();
      if (now - gesture.startTime > SWIPE_MAX_DURATION_MS && gesture.committedCount === 0) {
        return;
      }

      const dx = clientX - gesture.anchorX;
      const dy = clientY - gesture.anchorY;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);

      const thresholdX = getCalibratedThresholdPx('x');
      const thresholdY = getCalibratedThresholdPx('y');
      const dominantIsHorizontal = absX >= absY;
      const activeThreshold = dominantIsHorizontal ? thresholdX : thresholdY;

      if (Math.max(absX, absY) < activeThreshold) {
        return;
      }

      const resolvedDirection: SwipeDirection = dominantIsHorizontal
        ? dx < 0
          ? 'left'
          : 'right'
        : dy < 0
        ? 'up'
        : 'down';

      if (gesture.committedCount > 0) {
        // Prevent finger drift from double-firing the same direction during a single swipe,
        // while allowing immediate perpendicular/opposite combo flicks (e.g. lane switch -> jump)
        const sameAxisDrift = gesture.lockedDirection === resolvedDirection;
        if (sameAxisDrift || now - gesture.lastCommitTime < CHAIN_SWIPE_COOLDOWN_MS) {
          return;
        }
      }

      gesture.committedCount += 1;
      gesture.lockedDirection = resolvedDirection;
      gesture.lastCommitTime = now;
      // Re-anchor smoothly at current finger position for combo gestures
      gesture.anchorX = clientX;
      gesture.anchorY = clientY;

      dispatchDirection(resolvedDirection);
    },
    [dispatchDirection, getCalibratedThresholdPx]
  );

  const finishGesture = useCallback(
    (clientX: number, clientY: number) => {
      const gesture = gestureRef.current;
      if (!gesture) return;

      // Final delta check in case touch ended immediately after a fast flick
      if (gesture.committedCount === 0) {
        evaluateDeltaMove(clientX, clientY);
      }

      // Double-Tap anywhere on open playfield triggers Rift Dash when energy >= 30
      if (gesture.committedCount === 0) {
        const now = performance.now();
        const totalMove = Math.hypot(clientX - gesture.startX, clientY - gesture.startY);
        const tapRadius = Math.min(getCalibratedThresholdPx('x'), getCalibratedThresholdPx('y'));
        if (totalMove < tapRadius && now - gesture.startTime < 260) {
          if (now - lastTapTimeRef.current <= DOUBLE_TAP_WINDOW_MS) {
            lastTapTimeRef.current = 0;
            if (energyRef.current >= 30) {
              inputState.current.dashPressed = true;
            }
          } else {
            lastTapTimeRef.current = now;
          }
        }
      }

      gestureRef.current = null;
      inputState.current.moveX = 0;
      inputState.current.jump = false;
    },
    [evaluateDeltaMove, getCalibratedThresholdPx, inputState]
  );

  // High-frequency native Pointer Events (with coalesced sample processing for 90Hz/120Hz screens)
  // and automatic touchstart/touchmove/touchend fallback when PointerEvent is unavailable.
  useEffect(() => {
    const el = surfaceRef.current;
    if (!el) return;

    const beginGesture = (id: number, x: number, y: number) => {
      gestureRef.current = {
        id,
        startX: x,
        startY: y,
        anchorX: x,
        anchorY: y,
        startTime: performance.now(),
        lastCommitTime: 0,
        committedCount: 0,
        lockedDirection: null,
      };
    };

    const supportsPointer = typeof window !== 'undefined' && 'PointerEvent' in window;

    if (supportsPointer) {
      const onPointerDown = (e: PointerEvent) => {
        if (e.target !== el) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (e.cancelable) e.preventDefault();

        try {
          el.setPointerCapture(e.pointerId);
        } catch {
          // Ignore if capture is unsupported
        }
        beginGesture(e.pointerId, e.clientX, e.clientY);
      };

      const onPointerMove = (e: PointerEvent) => {
        const gesture = gestureRef.current;
        if (!gesture || gesture.id !== e.pointerId) return;
        if (e.cancelable) e.preventDefault();

        // Process coalesced high-frequency samples if supported (Android 90Hz/120Hz WebView)
        const coalesced =
          typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : null;
        if (coalesced && coalesced.length > 0) {
          for (let i = 0; i < coalesced.length; i++) {
            const pt = coalesced[i];
            evaluateDeltaMove(pt.clientX, pt.clientY);
          }
        } else {
          evaluateDeltaMove(e.clientX, e.clientY);
        }
      };

      const onPointerUpOrCancel = (e: PointerEvent) => {
        const gesture = gestureRef.current;
        if (!gesture || gesture.id !== e.pointerId) return;
        try {
          if (el.hasPointerCapture(e.pointerId)) {
            el.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignore release errors
        }
        finishGesture(e.clientX, e.clientY);
      };

      el.addEventListener('pointerdown', onPointerDown, { passive: false });
      el.addEventListener('pointermove', onPointerMove, { passive: false });
      el.addEventListener('pointerup', onPointerUpOrCancel, { passive: false });
      el.addEventListener('pointercancel', onPointerUpOrCancel, { passive: false });

      return () => {
        el.removeEventListener('pointerdown', onPointerDown);
        el.removeEventListener('pointermove', onPointerMove);
        el.removeEventListener('pointerup', onPointerUpOrCancel);
        el.removeEventListener('pointercancel', onPointerUpOrCancel);
      };
    } else {
      const findTouchById = (list: TouchList, id: number): Touch | null => {
        for (let i = 0; i < list.length; i++) {
          if (list[i].identifier === id) return list[i];
        }
        return null;
      };

      const onTouchStart = (e: TouchEvent) => {
        if (e.target !== el) return;
        const t = e.changedTouches[0];
        if (!t) return;
        if (e.cancelable) e.preventDefault();
        beginGesture(t.identifier, t.clientX, t.clientY);
      };

      const onTouchMove = (e: TouchEvent) => {
        const gesture = gestureRef.current;
        if (!gesture) return;
        const t = findTouchById(e.touches, gesture.id);
        if (!t) return;
        if (e.cancelable) e.preventDefault();
        evaluateDeltaMove(t.clientX, t.clientY);
      };

      const onTouchEndOrCancel = (e: TouchEvent) => {
        const gesture = gestureRef.current;
        if (!gesture) return;
        const t = findTouchById(e.changedTouches, gesture.id);
        if (!t) return;
        finishGesture(t.clientX, t.clientY);
      };

      el.addEventListener('touchstart', onTouchStart, { passive: false });
      el.addEventListener('touchmove', onTouchMove, { passive: false });
      el.addEventListener('touchend', onTouchEndOrCancel, { passive: false });
      el.addEventListener('touchcancel', onTouchEndOrCancel, { passive: false });

      return () => {
        el.removeEventListener('touchstart', onTouchStart);
        el.removeEventListener('touchmove', onTouchMove);
        el.removeEventListener('touchend', onTouchEndOrCancel);
        el.removeEventListener('touchcancel', onTouchEndOrCancel);
      };
    }
  }, [evaluateDeltaMove, finishGesture]);

  useEffect(() => {
    return () => {
      gestureRef.current = null;
      inputState.current.moveX = 0;
    };
  }, [inputState]);

  const triggerJump = (e: React.PointerEvent<HTMLButtonElement>, active: boolean) => {
    e.stopPropagation();
    setShowControlTip(false);
    try {
      if (active) {
        e.currentTarget.setPointerCapture(e.pointerId);
      } else if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore if pointer capture is unavailable
    }
    inputState.current.jump = active;
    if (active) {
      inputState.current.jumpPressed = true;
      fireTouchFeedback('jump');
    }
  };

  const triggerDash = (e: React.PointerEvent<HTMLButtonElement>, active: boolean) => {
    e.stopPropagation();
    inputState.current.dash = active;
    if (active) {
      inputState.current.dashPressed = true;
      fireTouchFeedback('dash');
    }
  };

  const triggerAttack = (e: React.PointerEvent<HTMLButtonElement>, active: boolean) => {
    e.stopPropagation();
    inputState.current.attack = active;
    if (active) {
      inputState.current.attackPressed = true;
      fireTouchFeedback('slash');
    }
  };

  const hasEnergyForDash = playerStats.currentEnergy >= 30;
  const bottomOffsetClass =
    hudButtonsElevation === 'raised'
      ? 'bottom-[max(3.25rem,calc(env(safe-area-inset-bottom)+2.25rem))]'
      : 'bottom-[max(1rem,env(safe-area-inset-bottom))]';

  const renderSlashButton = () => (
    <button
      type="button"
      onPointerDown={(e) => triggerAttack(e, true)}
      onPointerUp={(e) => triggerAttack(e, false)}
      onPointerCancel={(e) => triggerAttack(e, false)}
      className={`relative overflow-visible w-15 h-15 sm:w-16 sm:h-16 [@media(max-height:460px)]:w-13 [@media(max-height:460px)]:h-13 rounded-2xl border-2 border-rose-400/75 bg-rose-950/85 active:scale-90 active:bg-rose-600 text-rose-100 flex flex-col items-center justify-center shadow-xl shadow-rose-950/60 transition-transform ${
        rippleIds.slash ? 'animate-touch-press' : ''
      } ${playerStats.isAttacking ? 'bg-rose-500 text-white ring-2 ring-rose-300' : ''}`}
      title="Sword Slash (Tap / J)"
    >
      {rippleIds.slash > 0 && (
        <span
          key={rippleIds.slash}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-2xl border-2 border-rose-300 shadow-[0_0_16px_rgba(251,113,133,0.8)] animate-touch-ripple"
        />
      )}
      <Sword className="w-5 h-5 sm:w-6 sm:h-6 [@media(max-height:460px)]:w-4 [@media(max-height:460px)]:h-4" />
      <span className="text-[10px] [@media(max-height:460px)]:text-[9px] font-game uppercase tracking-wider font-extrabold mt-0.5">
        Slash
      </span>
    </button>
  );

  const renderJumpButton = () => (
    <button
      type="button"
      onPointerDown={(e) => triggerJump(e, true)}
      onPointerUp={(e) => triggerJump(e, false)}
      onPointerCancel={(e) => triggerJump(e, false)}
      aria-label="Jump and Hold to Hover-Glide"
      className={`relative overflow-visible w-15 h-15 sm:w-[70px] sm:h-16 [@media(max-height:460px)]:w-13 [@media(max-height:460px)]:h-13 rounded-2xl border-2 border-emerald-300/85 bg-gradient-to-b from-emerald-500/85 to-teal-900/95 active:scale-90 active:bg-emerald-400 text-white flex flex-col items-center justify-center shadow-xl shadow-emerald-500/35 transition-transform ${
        rippleIds.jump ? 'animate-touch-press' : ''
      } ${playerStats.isGliding ? 'ring-2 ring-cyan-300 bg-teal-500' : ''}`}
      title="Jump / Hold Mid-Air to Hover-Glide (Space / W)"
    >
      {rippleIds.jump > 0 && (
        <span
          key={rippleIds.jump}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-2xl border-2 border-emerald-200 shadow-[0_0_18px_rgba(52,211,153,0.85)] animate-touch-ripple"
        />
      )}
      <ArrowUp className="w-6 h-6 [@media(max-height:460px)]:w-5 [@media(max-height:460px)]:h-5 stroke-[2.75]" />
      <span className="text-[10px] [@media(max-height:460px)]:text-[9px] font-game uppercase font-extrabold tracking-wider mt-0.5">
        {playerStats.isGliding ? 'Glide' : 'Jump'}
      </span>
    </button>
  );

  const renderDashButton = () => (
    <button
      type="button"
      onPointerDown={(e) => triggerDash(e, true)}
      onPointerUp={(e) => triggerDash(e, false)}
      onPointerCancel={(e) => triggerDash(e, false)}
      disabled={!hasEnergyForDash}
      className={`relative overflow-visible w-16 h-16 sm:w-18 sm:h-18 [@media(max-height:460px)]:w-14 [@media(max-height:460px)]:h-14 rounded-2xl border-2 flex flex-col items-center justify-center shadow-xl transition-all ${
        hasEnergyForDash
          ? 'border-cyan-300 bg-gradient-to-b from-cyan-500/85 to-blue-900/95 text-white active:scale-90 active:bg-cyan-400 shadow-cyan-500/40'
          : 'border-slate-700 bg-slate-900/80 text-slate-500 opacity-65'
      } ${rippleIds.dash ? 'animate-touch-press' : ''} ${
        playerStats.isDashing ? 'ring-4 ring-cyan-300 bg-cyan-400 text-slate-950' : ''
      }`}
      title="Rift Dash (Double-Tap / Shift)"
    >
      {rippleIds.dash > 0 && hasEnergyForDash && (
        <span
          key={rippleIds.dash}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-2xl border-2 border-cyan-200 shadow-[0_0_20px_rgba(34,211,238,0.9)] animate-touch-ripple"
        />
      )}
      <Zap className="w-6 h-6 [@media(max-height:460px)]:w-5 [@media(max-height:460px)]:h-5" />
      <span className="text-[10px] [@media(max-height:460px)]:text-[9px] font-game uppercase font-extrabold tracking-wider mt-0.5">
        Dash
      </span>
      <span className="absolute -top-2 -right-1.5 text-[9px] bg-slate-950 border border-cyan-400 px-1.5 py-0.5 rounded-md font-mono font-bold text-cyan-300">
        30E
      </span>
    </button>
  );

  const slashButton = renderSlashButton();

  const jumpAndDashStack = (
    <div className="flex flex-col items-center gap-2.5 [@media(max-height:460px)]:gap-1.5">
      {renderJumpButton()}
      {renderDashButton()}
    </div>
  );

  return (
    <div
      ref={surfaceRef}
      style={{ touchAction: 'none' }}
      className="fixed inset-0 z-20 pointer-events-auto select-none touch-none"
    >
      {/* Brief auto-fading bottom-edge keyboard legend on desktop only */}
      {showControlTip && (
        <div className="pointer-events-none fixed bottom-[max(0.65rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 hidden sm:flex items-center gap-2 px-3 py-1 rounded-xl bg-slate-950/75 border border-slate-700/75 text-[10px] font-cyber text-slate-300 shadow-lg whitespace-nowrap">
          <span>{invertTouchControls ? 'Swipe (Inverted) / A·D: Lane' : 'Swipe / A·D: Lane'}</span>
          <span className="text-slate-600">·</span>
          <span>Up / Space: Jump</span>
          <span className="text-slate-600">·</span>
          <span>Down / C: Slide</span>
          <span className="text-slate-600">·</span>
          <span>Double-Tap / Shift: Dash</span>
        </div>
      )}

      {/* Customizable Tactical Ability Pads (outer wrapper owns transform/position; inner button handles press scale) */}
      {customHudLayout?.enabled ? (
        <>
          <div
            style={{
              left: `${customHudLayout.slash.xPct}%`,
              top: `${customHudLayout.slash.yPct}%`,
              opacity: customHudLayout.slash.opacity ?? customHudLayout.opacity,
              transform: `translate(-50%, -50%) scale(${customHudLayout.slash.scale})`,
            }}
            className="fixed z-30 pointer-events-auto"
          >
            {renderSlashButton()}
          </div>

          <div
            style={{
              left: `${customHudLayout.jump.xPct}%`,
              top: `${customHudLayout.jump.yPct}%`,
              opacity: customHudLayout.jump.opacity ?? customHudLayout.opacity,
              transform: `translate(-50%, -50%) scale(${customHudLayout.jump.scale})`,
            }}
            className="fixed z-30 pointer-events-auto"
          >
            {renderJumpButton()}
          </div>

          <div
            style={{
              left: `${customHudLayout.dash.xPct}%`,
              top: `${customHudLayout.dash.yPct}%`,
              opacity: hasEnergyForDash
                ? customHudLayout.dash.opacity ?? customHudLayout.opacity
                : Math.min(0.65, customHudLayout.dash.opacity ?? customHudLayout.opacity),
              transform: `translate(-50%, -50%) scale(${customHudLayout.dash.scale})`,
            }}
            className="fixed z-30 pointer-events-auto"
          >
            {renderDashButton()}
          </div>
        </>
      ) : hudButtonsPosition === 'split' ? (
        <>
          <div
            className={`fixed ${bottomOffsetClass} left-[max(1rem,env(safe-area-inset-left))] flex items-end z-30 pointer-events-auto`}
          >
            {slashButton}
          </div>
          <div
            className={`fixed ${bottomOffsetClass} right-[max(1rem,env(safe-area-inset-right))] flex items-end z-30 pointer-events-auto`}
          >
            {jumpAndDashStack}
          </div>
        </>
      ) : hudButtonsPosition === 'left' ? (
        <div
          className={`fixed ${bottomOffsetClass} left-[max(1rem,env(safe-area-inset-left))] flex items-end gap-2.5 sm:gap-3 z-30 pointer-events-auto`}
        >
          {jumpAndDashStack}
          {slashButton}
        </div>
      ) : (
        <div
          className={`fixed ${bottomOffsetClass} right-[max(1rem,env(safe-area-inset-right))] flex items-end gap-2.5 sm:gap-3 z-30 pointer-events-auto`}
        >
          {slashButton}
          {jumpAndDashStack}
        </div>
      )}
    </div>
  );
});

TouchControls.displayName = 'TouchControls';
