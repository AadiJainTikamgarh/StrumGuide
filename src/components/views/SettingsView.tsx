'use client';

import React from 'react';
import { Sliders, Keyboard, Cpu, Sparkles, Check } from 'lucide-react';
import { ThemeToggleCapsule } from '@/components/analog/ThemeToggleCapsule';

interface SettingsViewProps {
  isDarkMode: boolean;
  countInBeats: 3 | 4;
  onToggleTheme: () => void;
  onCountInBeatsChange: (beats: 3 | 4) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  isDarkMode,
  countInBeats,
  onToggleTheme,
  onCountInBeatsChange,
}) => {
  return (
    <div className="space-y-5 select-none min-w-0">
      {/* ─────────────────────────────────────────────────────────────
          HEADER CARD
      ────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-analog-border bg-analog-surface p-5 sm:p-6 shadow-xs">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-analog-accent/10 border border-analog-accent/30 flex items-center justify-center text-analog-accent shrink-0">
            <Sliders className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-black text-analog-primary tracking-tight">
              Hardware & Audio Preferences
            </h2>
            <p className="font-sans text-xs text-analog-secondary mt-0.5">
              Configure instrument visual equipment finish, pre-roll count-in metrics, Web Audio clock synthesis, and tactile keyboard shortcuts.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
        {/* ─────────────────────────────────────────────────────────────
            VISUAL IDENTITY & THEME
        ────────────────────────────────────────────────────────────── */}
        <div className="rounded-2xl border border-analog-border bg-analog-surface p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-analog-border/60 pb-3">
            <span className="font-display text-xs font-bold uppercase tracking-wider text-analog-primary">
              Visual Equipment Finish
            </span>
            <span className="font-mono text-[9px] text-analog-secondary">COLOR SYSTEM</span>
          </div>

          <div className="flex items-center justify-between p-3.5 rounded-xl bg-analog-bg border border-analog-border">
            <div>
              <span className="font-display text-sm font-bold text-analog-primary block">
                {isDarkMode ? 'Dark Charcoal Bronze (#1A1B18)' : 'Warm Analog Cream (#F4F0E7)'}
              </span>
              <span className="font-sans text-xs text-analog-secondary mt-0.5 block">
                {isDarkMode
                  ? 'High-contrast studio dark palette with amber glow'
                  : 'Vintage German hardware finish inspired by Dieter Rams'}
              </span>
            </div>

            <ThemeToggleCapsule
              isDarkMode={isDarkMode}
              onToggleTheme={onToggleTheme}
            />
          </div>

          {/* Pre-roll count-in preference */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-analog-bg border border-analog-border">
            <div>
              <span className="font-display text-sm font-bold text-analog-primary block">
                Default Pre-Roll Lead-In
              </span>
              <span className="font-sans text-xs text-analog-secondary mt-0.5 block">
                Number of metronome clicks before strumming begins
              </span>
            </div>

            <div
              role="radiogroup"
              aria-label="Default count-in beats"
              className="flex items-center p-1 rounded-xl bg-analog-surface border border-analog-border shadow-inner font-mono text-xs shrink-0"
            >
              <button
                type="button"
                role="radio"
                aria-checked={countInBeats === 3}
                onClick={() => onCountInBeatsChange(3)}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  countInBeats === 3
                    ? 'bg-analog-accent text-white shadow-2xs font-black'
                    : 'text-analog-secondary hover:text-analog-primary'
                }`}
              >
                3 BEATS
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={countInBeats === 4}
                onClick={() => onCountInBeatsChange(4)}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  countInBeats === 4
                    ? 'bg-analog-accent text-white shadow-2xs font-black'
                    : 'text-analog-secondary hover:text-analog-primary'
                }`}
              >
                4 BEATS
              </button>
            </div>
          </div>
        </div>

        {/* ─────────────────────────────────────────────────────────────
            AUDIO SYNTHESIS TELEMETRY
        ────────────────────────────────────────────────────────────── */}
        <div className="rounded-2xl border border-analog-border bg-analog-surface p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-analog-border/60 pb-3">
            <span className="font-display text-xs font-bold uppercase tracking-wider text-analog-primary">
              Audio Engine Calibration
            </span>
            <div className="flex items-center space-x-1.5 font-mono text-[10px] text-emerald-500 font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>ACTIVE SYNTHESIS</span>
            </div>
          </div>

          <div className="space-y-2 font-mono text-xs">
            <div className="flex justify-between py-1.5 border-b border-analog-border/40">
              <span className="text-analog-secondary">Audio Driver</span>
              <span className="font-bold text-analog-primary">Web Audio API Low-Latency Context</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-analog-border/40">
              <span className="text-analog-secondary">Timing Precision</span>
              <span className="font-bold text-analog-primary">Sample-Accurate (&lt; 0.1ms jitter)</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-analog-border/40">
              <span className="text-analog-secondary">Lookahead Buffer</span>
              <span className="font-bold text-analog-primary">120ms (scheduler rate: 25ms)</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-analog-secondary">Physical Model</span>
              <span className="font-bold text-analog-primary">Extended Karplus-Strong 6-String Pluck</span>
            </div>
          </div>
        </div>

        {/* ─────────────────────────────────────────────────────────────
            TACTILE KEYBOARD SHORTCUTS REFERENCE
        ────────────────────────────────────────────────────────────── */}
        <div className="md:col-span-2 rounded-2xl border border-analog-border bg-analog-surface p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-analog-border/60 pb-3">
            <div className="flex items-center space-x-2">
              <Keyboard className="w-4 h-4 text-analog-accent" />
              <span className="font-display text-xs font-bold uppercase tracking-wider text-analog-primary">
                Tactile Hardware Keyboard Shortcuts
              </span>
            </div>
            <span className="font-mono text-[9px] text-analog-secondary">HOTKEYS REFERENCE</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 font-mono text-xs">
            <div className="p-3 rounded-xl bg-analog-bg border border-analog-border flex items-center justify-between shadow-2xs">
              <span className="text-analog-secondary">Play / Pause</span>
              <kbd className="px-2.5 py-1 rounded-md bg-analog-surface border border-analog-border font-bold text-analog-primary shadow-xs">
                Space
              </kbd>
            </div>
            <div className="p-3 rounded-xl bg-analog-bg border border-analog-border flex items-center justify-between shadow-2xs">
              <span className="text-analog-secondary">Tap Tempo</span>
              <kbd className="px-2.5 py-1 rounded-md bg-analog-surface border border-analog-border font-bold text-analog-primary shadow-xs">
                T
              </kbd>
            </div>
            <div className="p-3 rounded-xl bg-analog-bg border border-analog-border flex items-center justify-between shadow-2xs">
              <span className="text-analog-secondary">BPM Fine Step (±1)</span>
              <kbd className="px-2.5 py-1 rounded-md bg-analog-surface border border-analog-border font-bold text-analog-primary shadow-xs">
                ← / →
              </kbd>
            </div>
            <div className="p-3 rounded-xl bg-analog-bg border border-analog-border flex items-center justify-between shadow-2xs">
              <span className="text-analog-secondary">BPM Coarse (±5)</span>
              <kbd className="px-2.5 py-1 rounded-md bg-analog-surface border border-analog-border font-bold text-analog-primary shadow-xs">
                Shift + ← / →
              </kbd>
            </div>
            <div className="p-3 rounded-xl bg-analog-bg border border-analog-border flex items-center justify-between shadow-2xs">
              <span className="text-analog-secondary">Undo Edit</span>
              <kbd className="px-2.5 py-1 rounded-md bg-analog-surface border border-analog-border font-bold text-analog-primary shadow-xs">
                Ctrl + Z
              </kbd>
            </div>
            <div className="p-3 rounded-xl bg-analog-bg border border-analog-border flex items-center justify-between shadow-2xs">
              <span className="text-analog-secondary">Simulation Mode</span>
              <kbd className="px-2.5 py-1 rounded-md bg-analog-surface border border-analog-border font-bold text-analog-primary shadow-xs">
                Esc to Exit
              </kbd>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
