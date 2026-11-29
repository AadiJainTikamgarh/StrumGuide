'use client';

import React, { useState, useMemo } from 'react';
import { Volume2, BookOpen, Music, Check, ArrowRight } from 'lucide-react';
import { ALL_CHORDS, CHORD_LIBRARY } from '@/constants/chords';
import { ExtendedChordDefinition } from '@/data/chords';

interface ChordExplorerViewProps {
  onPlayChordSound: (chordName: string) => void;
  onSendToProgression?: (chordName: string) => void;
}

const CATEGORIES = ['All', 'Major', 'Minor', '7th', 'Sus/Add'];

const STRINGS_INFO = [
  { index: 0, num: 6, note: 'E', label: '6: Low E' },
  { index: 1, num: 5, note: 'A', label: '5: A' },
  { index: 2, num: 4, note: 'D', label: '4: D' },
  { index: 3, num: 3, note: 'G', label: '3: G' },
  { index: 4, num: 2, note: 'B', label: '2: B' },
  { index: 5, num: 1, note: 'e', label: '1: High E' },
];

export const ChordExplorerView: React.FC<ChordExplorerViewProps> = ({
  onPlayChordSound,
  onSendToProgression,
}) => {
  const [selectedChord, setSelectedChord] = useState<string>('G');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [applied, setApplied] = useState<boolean>(false);

  const chordDef = useMemo<ExtendedChordDefinition>(() => {
    return (CHORD_LIBRARY[selectedChord] as ExtendedChordDefinition) || (CHORD_LIBRARY.G as ExtendedChordDefinition);
  }, [selectedChord]);

  // Filter chords based on category
  const filteredChords = useMemo(() => {
    return ALL_CHORDS.filter((chordName) => {
      const def = CHORD_LIBRARY[chordName];
      if (!def) return false;
      if (selectedCategory === 'All') return true;
      if (selectedCategory === 'Major') return def.category === 'Major';
      if (selectedCategory === 'Minor') return def.category === 'Minor';
      if (selectedCategory === '7th') return def.category === '7th' || def.category === 'Dominant 7th';
      if (selectedCategory === 'Sus/Add') return def.category === 'Suspended' || chordName.includes('add') || chordName.includes('sus');
      return true;
    });
  }, [selectedCategory]);

  const handleApplyToStudio = () => {
    if (onSendToProgression) {
      onSendToProgression(selectedChord);
      setApplied(true);
      setTimeout(() => setApplied(false), 1500);
    }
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
              <BookOpen className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-black text-analog-primary tracking-tight">
                Guitar Chords & Fretboards
              </h2>
              <p className="font-sans text-xs text-analog-secondary mt-0.5">
                Authentic open & barre voicings, exact finger positions, string ranges, and Karplus-Strong physical modeling sounds.
              </p>
            </div>
          </div>

          {/* Quick Apply Action Button */}
          {onSendToProgression && (
            <button
              onClick={handleApplyToStudio}
              className="px-4 py-2 rounded-xl bg-analog-accent text-white font-display text-xs font-bold flex items-center space-x-1.5 shadow-xs hover:bg-analog-accent/90 transition cursor-pointer self-start md:self-auto shrink-0"
            >
              {applied ? <Check className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
              <span>{applied ? 'Applied to Studio!' : `Practice ${selectedChord} in Studio`}</span>
            </button>
          )}
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          MAIN DUAL-PANEL CHORD EXPLORER
      ────────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Chord Matrix with Categories (5 cols) */}
        <div className="lg:col-span-5 rounded-2xl border border-analog-border bg-analog-surface p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-analog-border/60 pb-3">
            <span className="font-display text-xs font-bold uppercase tracking-wider text-analog-primary">
              Select Chord
            </span>
            <span className="font-mono text-[10px] text-analog-secondary">
              {filteredChords.length} of {ALL_CHORDS.length} Chords
            </span>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-analog-bg border border-analog-border">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded-lg text-xs font-display font-bold transition cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-analog-accent text-white shadow-2xs'
                    : 'text-analog-secondary hover:text-analog-primary'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Responsive Chord Grid */}
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-3 xl:grid-cols-4 gap-2 max-h-[460px] overflow-y-auto no-scrollbar pr-0.5">
            {filteredChords.map((chordKey) => {
              const chord = CHORD_LIBRARY[chordKey];
              const isSelected = selectedChord === chordKey;

              return (
                <button
                  key={chordKey}
                  onClick={() => {
                    setSelectedChord(chordKey);
                    onPlayChordSound(chordKey);
                  }}
                  className={`p-2.5 rounded-xl border text-center transition flex flex-col items-center justify-center cursor-pointer ${
                    isSelected
                      ? 'bg-analog-accent text-white border-analog-accent shadow-xs scale-[1.02]'
                      : 'bg-analog-bg border-analog-border text-analog-primary hover:border-analog-secondary/80'
                  }`}
                >
                  <span className="font-display text-base font-black leading-tight">{chordKey}</span>
                  <span className="font-mono text-[8.5px] opacity-80 uppercase tracking-wider mt-0.5 truncate w-full">
                    {chord?.category || 'Chord'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: High-Fidelity Fretboard Visualizer (7 cols) */}
        <div className="lg:col-span-7 rounded-2xl border border-analog-border bg-analog-surface p-5 sm:p-6 shadow-xs space-y-5">
          {/* Active Voicing Header & Strum Button */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-analog-border/60 pb-4">
            <div>
              <div className="flex items-center space-x-2">
                <span className="px-2 py-0.5 rounded-md bg-analog-accent/10 border border-analog-accent/30 font-display text-[10px] font-bold text-analog-accent uppercase">
                  {chordDef.category || 'Major'}
                </span>
                <span className="font-mono text-xs text-analog-secondary">
                  Root: {selectedChord.replace(/[^A-G#b]/g, '')}
                </span>
              </div>
              <h3 className="font-display text-2xl font-black text-analog-primary mt-1">
                {chordDef.displayName}
              </h3>
            </div>

            <button
              onClick={() => onPlayChordSound(selectedChord)}
              className="px-4 py-2 rounded-xl bg-analog-bg border border-analog-border hover:border-analog-accent font-display text-xs font-bold text-analog-primary flex items-center space-x-2 shadow-2xs hover:bg-analog-elevated transition cursor-pointer"
            >
              <Volume2 className="w-4 h-4 text-analog-accent" />
              <span>Strum Acoustic</span>
            </button>
          </div>

          {/* Realistic High-Contrast Fretboard Canvas */}
          <div className="p-4 sm:p-6 rounded-2xl bg-analog-bg border border-analog-border flex flex-col items-center select-none overflow-x-auto no-scrollbar">
            {/* Top X / O indicators */}
            <div className="w-full max-w-[280px] sm:max-w-[320px] flex justify-between px-3 text-xs font-mono font-bold mb-1.5">
              {chordDef.frets.map((f, i) => (
                <span
                  key={i}
                  className={`w-6 text-center leading-none ${
                    f === -1
                      ? 'text-rose-500 font-black'
                      : f === 0
                      ? 'text-emerald-500 font-black'
                      : 'text-analog-border'
                  }`}
                >
                  {f === -1 ? '✕' : f === 0 ? '○' : ''}
                </span>
              ))}
            </div>

            {/* Guitar Nut Bone Line */}
            <div className="w-full max-w-[280px] sm:max-w-[320px] h-2.5 bg-gradient-to-r from-analog-secondary/80 via-analog-secondary to-analog-secondary/80 rounded-xs shadow-xs mb-0.5" />

            {/* Frets 1 to 5 Grid */}
            <div className="w-full max-w-[280px] sm:max-w-[320px] border-l-2 border-r-2 border-analog-border bg-analog-surface/40 shadow-inner">
              {[1, 2, 3, 4, 5].map((fret) => (
                <div
                  key={fret}
                  className="relative w-full h-11 border-b border-analog-border/80 flex justify-between px-3 items-center"
                >
                  {/* Fret wire number label */}
                  <span className="absolute -left-6 font-mono text-[9px] font-bold text-analog-secondary/80">
                    F{fret}
                  </span>

                  {/* 6 String lines running down with real gauge thickness */}
                  <div className="absolute inset-x-3 inset-y-0 flex justify-between pointer-events-none">
                    {[0, 1, 2, 3, 4, 5].map((str) => (
                      <div
                        key={str}
                        className="h-full bg-analog-border"
                        style={{ width: `${Math.max(1, 2.4 - str * 0.28)}px` }}
                      />
                    ))}
                  </div>

                  {/* Fretted finger dots */}
                  {chordDef.frets.map((f, s) => {
                    if (f !== fret) return <div key={s} className="w-6 h-6" />;
                    const finger = chordDef.fingering ? chordDef.fingering[s] : '●';
                    return (
                      <div
                        key={s}
                        className="relative z-10 w-6 h-6 rounded-full bg-analog-accent border-2 border-white text-white font-mono text-xs font-bold flex items-center justify-center shadow-md animate-in fade-in zoom-in duration-150"
                        title={`Finger: ${finger} on String ${STRINGS_INFO[s].label}`}
                      >
                        {finger !== 'X' && finger !== '0' ? finger : '●'}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>

            {/* String tuning notes and frequencies */}
            <div className="w-full max-w-[280px] sm:max-w-[320px] flex justify-between px-3 text-[10px] font-mono text-analog-secondary mt-3">
              {STRINGS_INFO.map((str) => (
                <div key={str.num} className="w-6 text-center">
                  <span className="font-bold text-analog-primary block">{str.note}</span>
                  <span className="text-[8px] opacity-70">{str.num}th</span>
                </div>
              ))}
            </div>
          </div>

          {/* Strumming Stroke Range Advice */}
          <div className="p-3.5 rounded-xl bg-analog-bg border border-analog-border flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2 text-xs font-mono">
            <div className="flex items-center space-x-2">
              <span className="font-display font-bold text-analog-primary uppercase">Strumming Range:</span>
              <span className="text-analog-secondary font-semibold">
                {chordDef.baseString === 0
                  ? 'All 6 Strings (Low E to High E)'
                  : chordDef.baseString === 1
                  ? 'Strings 5 → 1 (Skip Low E)'
                  : 'Strings 4 → 1 (Skip Strings 6 & 5)'}
              </span>
            </div>

            <span className="text-[10px] text-analog-secondary">
              Frets: [{chordDef.frets.map((f) => (f === -1 ? 'X' : f)).join(' ')}]
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
