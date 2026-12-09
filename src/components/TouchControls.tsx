/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Zap, Sword } from 'lucide-react';
import { InputState } from '../game/physics';
import { PlayerStats } from '../types/game';

interface TouchControlsProps {
  inputState: React.MutableRefObject<InputState>;
  playerStats: PlayerStats;
  sensitivity: number;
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

export const TouchControls: React.FC<TouchControlsProps> = ({
  inputState,
  playerStats,
  sensitivity,
}) => {
  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const gestureRef = useRef<ActiveGestureState | null>(null);
  const lastTapTimeRef = useRef<number>(0);
  const feedbackTimerRef = useRef<number | null>(null);

  const sensitivityRef = useRef(sensitivity);
  sensitivityRef.current = sensitivity;
  const energyRef = useRef(playerStats.currentEnergy);
  energyRef.current = playerStats.currentEnergy;

  const [swipeFeedback, setSwipeFeedback] = useState<{
    dir: SwipeDirection | 'dash';
    key: number;
  } | null>(null);

  const showFeedback = useCallback((dir: SwipeDirection | 'dash') => {
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    setSwipeFeedback({ dir, key: performance.now() });
    feedbackTimerRef.current = window.setTimeout(() => {
      setSwipeFeedback(null);
      feedbackTimerRef.current = null;
    }, 170);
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
      if (dir === 'left') {
        inputState.current.pendingLaneDelta -= 1;
        inputState.current.moveX = -1;
      } else if (dir === 'right') {
        inputState.current.pendingLaneDelta += 1;
        inputState.current.moveX = 1;
      } else if (dir === 'up') {
        inputState.current.jumpPressed = true;
      } else {
        inputState.current.slidePressed = true;
      }
      showFeedback(dir);
    },
    [inputState, showFeedback]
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
              showFeedback('dash');
            }
          } else {
            lastTapTimeRef.current = now;
          }
        }
      }

      gestureRef.current = null;
      inputState.current.moveX = 0;
    },
    [evaluateDeltaMove, getCalibratedThresholdPx, inputState, showFeedback]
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
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
      gestureRef.current = null;
      inputState.current.moveX = 0;
    };
  }, [inputState]);

  const triggerDash = (e: React.PointerEvent<HTMLButtonElement>, active: boolean) => {
    e.stopPropagation();
    inputState.current.dash = active;
    if (active) inputState.current.dashPressed = true;
  };

  const triggerAttack = (e: React.PointerEvent<HTMLButtonElement>, active: boolean) => {
    e.stopPropagation();
    inputState.current.attack = active;
    if (active) inputState.current.attackPressed = true;
  };

  const hasEnergyForDash = playerStats.currentEnergy >= 30;

  return (
    <div
      ref={surfaceRef}
      style={{ touchAction: 'none' }}
      className="fixed inset-0 z-20 pointer-events-auto select-none touch-none"
    >
      {/* Brief subtle directional swipe feedback pulse (non-blocking) */}
      {swipeFeedback && (
        <div className="pointer-events-none fixed inset-0 flex items-center justify-center">
          <div
            key={swipeFeedback.key}
            className={`px-3 py-1 rounded-full text-[10px] font-cyber font-bold uppercase tracking-widest border opacity-80 ${
              swipeFeedback.dir === 'dash'
                ? 'bg-cyan-500/20 border-cyan-300/70 text-cyan-200'
                : 'bg-slate-900/65 border-cyan-400/50 text-cyan-200'
            }`}
          >
            {swipeFeedback.dir === 'left'
              ? 'Left Lane'
              : swipeFeedback.dir === 'right'
              ? 'Right Lane'
              : swipeFeedback.dir === 'up'
              ? 'Jump'
              : swipeFeedback.dir === 'down'
              ? 'Slide'
              : 'Rift Dash'}
          </div>
        </div>
      )}

      {/* Minimal Bottom-Right Tactical Ability Pads (Slash & Rift Dash only — no directional arrows) */}
      <div className="fixed bottom-[max(1.1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] flex items-end gap-3 z-30 pointer-events-auto">
        <button
          type="button"
          onPointerDown={(e) => triggerAttack(e, true)}
          onPointerUp={(e) => triggerAttack(e, false)}
          onPointerCancel={(e) => triggerAttack(e, false)}
          className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border border-rose-500/65 bg-rose-950/75 active:scale-90 active:bg-rose-600 text-rose-200 flex flex-col items-center justify-center shadow-lg shadow-rose-950/50 transition-transform ${
            playerStats.isAttacking ? 'bg-rose-500 text-white ring-2 ring-rose-300' : ''
          }`}
          title="Sword Slash (Tap / J / Click)"
        >
          <Sword className="w-5 h-5 sm:w-6 sm:h-6" />
          <span className="text-[8px] font-cyber uppercase tracking-wider font-bold mt-0.5">
            Slash
          </span>
        </button>

        <button
          type="button"
          onPointerDown={(e) => triggerDash(e, true)}
          onPointerUp={(e) => triggerDash(e, false)}
          onPointerCancel={(e) => triggerDash(e, false)}
          disabled={!hasEnergyForDash}
          className={`w-16 h-16 sm:w-18 sm:h-18 rounded-2xl border-2 flex flex-col items-center justify-center relative shadow-xl transition-all ${
            hasEnergyForDash
              ? 'border-cyan-400 bg-gradient-to-b from-cyan-600/75 to-blue-900/90 text-cyan-100 active:scale-90 active:bg-cyan-500 shadow-cyan-500/40'
              : 'border-slate-700 bg-slate-900/70 text-slate-500 opacity-60'
          } ${playerStats.isDashing ? 'ring-4 ring-cyan-300 bg-cyan-400 text-slate-950' : ''}`}
          title="Rift Dash (Double-Tap / Shift)"
        >
          <Zap className="w-6 h-6" />
          <span className="text-[9px] font-cyber uppercase font-bold tracking-wider mt-0.5">
            Dash
          </span>
          <span className="absolute -top-1.5 -right-1.5 text-[8px] bg-cyan-950 border border-cyan-400 px-1 rounded font-mono text-cyan-300">
            30 E
          </span>
        </button>
      </div>
    </div>
  );
};
