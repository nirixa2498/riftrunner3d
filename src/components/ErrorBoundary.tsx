/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AlertTriangle, RotateCcw, Trash2 } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Rift Runner runtime boundary caught error:', error, info.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetAndReload = () => {
    try {
      localStorage.removeItem('rift_runner_3d_settings_v1');
    } catch {
      // Ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="w-full h-full bg-slate-950 text-slate-100 flex items-center justify-center p-6 select-none">
        <div className="max-w-md w-full rounded-3xl border border-amber-500/40 bg-slate-900 p-6 text-center shadow-2xl space-y-4">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-500/15 border border-amber-400/50 flex items-center justify-center text-amber-300">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-game font-extrabold text-xl text-white uppercase tracking-wide">
              Display Recovery Mode
            </h2>
            <p className="text-xs font-cyber text-slate-300 mt-1.5 leading-relaxed">
              The 3D graphics engine encountered a device interruption. Tap Reload Game to resume safely.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              onClick={this.handleReload}
              className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 text-slate-950 font-game font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 hover:brightness-110 transition"
            >
              <RotateCcw className="w-4 h-4" />
              Reload Game
            </button>
            <button
              type="button"
              onClick={this.handleResetAndReload}
              className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-cyber font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition"
            >
              <Trash2 className="w-3.5 h-3.5 text-amber-300" />
              Reset Graphics
            </button>
          </div>
        </div>
      </div>
    );
  }
}
