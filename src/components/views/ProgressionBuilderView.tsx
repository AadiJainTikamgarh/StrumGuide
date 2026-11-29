'use client';

import React, { useState } from 'react';
import { Layers, ArrowRight, Play, Plus, Minus, Volume2, Check } from 'lucide-react';
import { COMMON_PROGRESSIONS, CHORD_LIBRARY } from '@/constants/chords';
import { AnalogChordCard } from '@/components/analog/AnalogChordCard';

interface ProgressionBuilderViewProps {
  progression: string[];
  activeBarIndex: number;
  isPlaying: boolean;
  onProgressionChange: (newProg: string[]) => void;
  onPlayChordSound: (chord: string) => void;
  onApplyAndPractice: () => void;
}

export const ProgressionBuilderView: React.FC<ProgressionBuilderViewProps> = ({
  progression,
  activeBarIndex,
  isPlaying,
  onProgressionChange,
  onPlayChordSound,
  onApplyAndPractice,
}) => {
  const [applied, setApplied] = useState<boolean>(false);

  const handleChordChange = (index: number, chordName: string) => {
    const next = [...progression];
    next[index] = chordName;
    onProgressionChange(next);
  };

  const handleAddBar = () => {
    if (progression.length < 8) {
      onProgressionChange([...progression, 'G']);
    }
  };

  const handleRemoveBar = () => {
    if (progression.length > 2) {
      onProgressionChange(progression.slice(0, -1));
    }
  };

  const handleLoadPreset = (chords: string[]) => {
    onProgressionChange(chords);
    // Preview first chord of the preset
    if (chords.length > 0) {
      onPlayChordSound(chords[0]);
    }
  };

  const handleApply = () => {
    onApplyAndPractice();
    setApplied(true);
    setTimeout(() => setApplied(false), 1500);
  };

  return (
    <div className="space-y-5 select-none min-w-0">
      {/* ─────────────────────────────────────────────────────────────
          HEADER CARD
      ────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-analog-border bg-analog-surface p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-analog-accent/10 border border-analog-accent/30 flex items-center justify-center text-analog-accent shrink-0">
              <Layers className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-black text-analog-primary tracking-tight">
                Chord Progression Builder
              </h2>
              <p className="font-sans text-xs text-analog-secondary mt-0.5">
                Construct multi-bar song arrangements with smooth harmonic transitions for full-pattern rhythm practice.
              </p>
            </div>
          </div>

          <button
            onClick={handleApply}
            className="px-4 py-2 rounded-xl bg-analog-accent text-white font-display text-xs font-bold flex items-center space-x-1.5 shadow-xs hover:bg-analog-accent/90 transition cursor-pointer self-start md:self-auto shrink-0"
          >
            {applied ? <Check className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
            <span>{applied ? 'Applied to Studio!' : 'Apply to Practice Studio'}</span>
          </button>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          PRESET PROGRESSIONS
      ────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-analog-border bg-analog-surface p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between border-b border-analog-border/60 pb-2.5">
          <span className="font-display text-xs font-bold uppercase tracking-wider text-analog-primary">
            Classic Song Progression Presets
          </span>
          <span className="font-mono text-[10px] text-analog-secondary">
            {COMMON_PROGRESSIONS.length} Templates
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {COMMON_PROGRESSIONS.map((prog) => {
            const isMatch =
              prog.chords.length === progression.length &&
              prog.chords.every((c, i) => c === progression[i]);

            return (
              <div
                key={prog.name}
                onClick={() => handleLoadPreset(prog.chords)}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between group ${
                  isMatch
                    ? 'bg-analog-elevated border-analog-accent ring-2 ring-analog-accent/30 shadow-xs'
                    : 'bg-analog-bg border-analog-border hover:border-analog-secondary hover:bg-analog-elevated/40'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-display text-xs font-bold text-analog-primary group-hover:text-analog-accent transition">
                      {prog.name}
                    </span>
                    {isMatch && (
                      <span className="px-1.5 py-0.5 rounded bg-analog-accent text-white font-mono text-[8px] font-bold uppercase">
                        Active
                      </span>
                    )}
                  </div>

                  {/* Chord sequence badges */}
                  <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs font-black text-analog-primary">
                    {prog.chords.map((c, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded-lg bg-analog-surface border border-analog-border shadow-2xs"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>

                <span className="font-mono text-[9px] text-analog-secondary mt-3 group-hover:text-analog-accent transition-colors">
                  Load Template →
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          ACTIVE MULTI-BAR PROGRESSION SEQUENCER
      ────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-analog-border bg-analog-surface p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-analog-border/60 pb-3">
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-display text-xs font-bold uppercase tracking-wider text-analog-primary">
                Active Progression Sequence
              </span>
              <span className="px-2 py-0.5 rounded-full bg-analog-bg border border-analog-border font-mono text-[10px] font-bold text-analog-accent">
                {progression.length} BARS
              </span>
            </div>
            <p className="font-sans text-xs text-analog-secondary mt-0.5">
              Each bar plays for one full pattern cycle and loops seamlessly in sequence.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleRemoveBar}
              disabled={progression.length <= 2}
              className="px-3 py-1.5 rounded-xl border border-analog-border bg-analog-bg hover:bg-analog-elevated text-analog-secondary hover:text-analog-primary font-display text-xs font-bold disabled:opacity-30 cursor-pointer transition shadow-2xs flex items-center space-x-1"
              title="Remove Bar"
            >
              <Minus className="w-3.5 h-3.5" />
              <span>Bar</span>
            </button>
            <button
              onClick={handleAddBar}
              disabled={progression.length >= 8}
              className="px-3 py-1.5 rounded-xl border border-analog-border bg-analog-bg hover:bg-analog-elevated text-analog-primary font-display text-xs font-bold disabled:opacity-30 cursor-pointer transition shadow-2xs flex items-center space-x-1"
              title="Add Bar"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Bar</span>
            </button>
          </div>
        </div>

        {/* Horizontal Progression Bar Cards Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-4 gap-3 sm:gap-4">
          {progression.map((chord, index) => (
            <div key={`prog-builder-${index}`} className="flex flex-col space-y-2">
              <AnalogChordCard
                chordName={chord}
                barNumber={index + 1}
                isActive={isPlaying && activeBarIndex % progression.length === index}
                onSelectChord={(newChord) => handleChordChange(index, newChord)}
                onPreviewSound={onPlayChordSound}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
