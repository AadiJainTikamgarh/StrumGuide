'use client';

import React, { useState, useEffect } from 'react';
import { Plus, Trash2, ArrowRight, Save, Library, X } from 'lucide-react';
import { StrumPattern, StrumSlot, StrumAction, TimeSignature, Subdivision } from '@/types/strum';
import { createEmptySlots } from '@/constants/presets';
import { TactileRhythmKey } from '@/components/analog/TactileRhythmKey';

interface CustomLibraryViewProps {
  onLoadPatternToStudio: (pattern: StrumPattern) => void;
}

export const CustomLibraryView: React.FC<CustomLibraryViewProps> = ({
  onLoadPatternToStudio,
}) => {
  const [savedPatterns, setSavedPatterns] = useState<StrumPattern[]>([]);
  const [isCreating, setIsCreating] = useState(false);

  // New pattern form state
  const [name, setName] = useState('');
  const [timeSignature, setTimeSignature] = useState<TimeSignature>('4/4');
  const [subdivision, setSubdivision] = useState<Subdivision>('8th');
  const [slots, setSlots] = useState<StrumSlot[]>(createEmptySlots('4/4', '8th'));

  // Load from LocalStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem('strumguide_saved_patterns');
      if (stored) {
        setSavedPatterns(JSON.parse(stored));
      }
    } catch {}
  }, []);

  const handleTimeSignatureChange = (ts: TimeSignature) => {
    setTimeSignature(ts);
    setSlots(createEmptySlots(ts, subdivision));
  };

  const handleSubdivisionChange = (sub: Subdivision) => {
    setSubdivision(sub);
    setSlots(createEmptySlots(timeSignature, sub));
  };

  const handleCycleSlot = (index: number) => {
    const updated = [...slots];
    const s = updated[index];
    const primary: StrumAction = s.direction === 'down' ? 'DOWN' : 'UP';

    let next: StrumAction = 'REST';
    if (s.action === 'REST') next = primary;
    else if (s.action === primary) next = 'GHOST';
    else if (s.action === 'GHOST') next = 'MUTE';
    else if (s.action === 'MUTE') next = 'REST';
    else next = primary;

    updated[index] = { ...s, action: next };
    setSlots(updated);
  };

  const handleSavePattern = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const newPattern: StrumPattern = {
      id: `custom-${Date.now()}`,
      name: name.trim(),
      description: 'User constructed custom strum pattern',
      category: 'Custom',
      timeSignature,
      subdivision,
      slots,
      suggestedBpm: 90,
    };

    const nextList = [newPattern, ...savedPatterns];
    setSavedPatterns(nextList);
    try {
      localStorage.setItem('strumguide_saved_patterns', JSON.stringify(nextList));
    } catch {}

    setName('');
    setIsCreating(false);
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const nextList = savedPatterns.filter((p) => p.id !== id);
    setSavedPatterns(nextList);
    try {
      localStorage.setItem('strumguide_saved_patterns', JSON.stringify(nextList));
    } catch {}
  };

  const getNotationDisplay = (p: StrumPattern) => {
    return p.slots
      .slice(0, 8)
      .map((s) => {
        if (s.action === 'DOWN') return '↓';
        if (s.action === 'UP') return '↑';
        if (s.action === 'MUTE') return '✕';
        return '—';
      })
      .join(' ');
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
              <Library className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-black text-analog-primary tracking-tight">
                Custom Patterns & Sequencer
              </h2>
              <p className="font-sans text-xs text-analog-secondary mt-0.5">
                Design custom strumming patterns from scratch, define subdivisions and stroke actions, and save them for offline practice.
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsCreating(!isCreating)}
            className="px-4 py-2 rounded-xl bg-analog-accent text-white font-display text-xs font-bold flex items-center space-x-1.5 shadow-xs hover:bg-analog-accent/90 transition cursor-pointer self-start md:self-auto shrink-0"
          >
            {isCreating ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{isCreating ? 'Close Designer' : 'New Custom Pattern'}</span>
          </button>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          PATTERN CONSTRUCTOR CANVAS
      ────────────────────────────────────────────────────────────── */}
      {isCreating && (
        <form
          onSubmit={handleSavePattern}
          className="rounded-2xl border-2 border-analog-accent/40 bg-analog-surface p-5 sm:p-6 shadow-md space-y-5 animate-in fade-in duration-200"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-analog-border/60 pb-3">
            <span className="font-display text-sm font-bold uppercase tracking-wider text-analog-primary">
              Pattern Rhythm Constructor
            </span>

            <div className="flex items-center space-x-3">
              {/* Meters Capsule */}
              <div className="flex items-center rounded-xl border border-analog-border bg-analog-bg p-1 font-mono text-xs">
                <button
                  type="button"
                  onClick={() => handleTimeSignatureChange('4/4')}
                  className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    timeSignature === '4/4' ? 'bg-analog-primary text-analog-bg font-black shadow-2xs' : 'text-analog-secondary'
                  }`}
                >
                  4/4
                </button>
                <button
                  type="button"
                  onClick={() => handleTimeSignatureChange('3/4')}
                  className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    timeSignature === '3/4' ? 'bg-analog-primary text-analog-bg font-black shadow-2xs' : 'text-analog-secondary'
                  }`}
                >
                  3/4
                </button>
              </div>

              {/* Subdivisions Capsule */}
              <div className="flex items-center rounded-xl border border-analog-border bg-analog-bg p-1 font-mono text-xs">
                <button
                  type="button"
                  onClick={() => handleSubdivisionChange('8th')}
                  className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    subdivision === '8th' ? 'bg-analog-accent text-white font-black shadow-2xs' : 'text-analog-secondary'
                  }`}
                >
                  8th Notes
                </button>
                <button
                  type="button"
                  onClick={() => handleSubdivisionChange('16th')}
                  className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    subdivision === '16th' ? 'bg-analog-accent text-white font-black shadow-2xs' : 'text-analog-secondary'
                  }`}
                >
                  16th Notes
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <input
              type="text"
              placeholder="Pattern Name (e.g. Syncopated Bossa Groove)..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="flex-1 px-3.5 py-2 rounded-xl bg-analog-bg border border-analog-border text-xs font-sans text-analog-primary placeholder:text-analog-secondary/60 focus:outline-none focus:ring-1 focus:ring-analog-accent"
              required
            />

            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-analog-accent text-white font-display text-xs font-bold uppercase tracking-wider flex items-center justify-center space-x-1.5 cursor-pointer shadow-xs hover:bg-analog-accent/90 transition shrink-0"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Pattern</span>
            </button>
          </div>

          {/* Interactive slots strip */}
          <div className="pt-2">
            <span className="font-mono text-[10px] text-analog-secondary uppercase tracking-wider block mb-2">
              Click Slot Keys to toggle actions (Down ↓ → Up ↑ → Ghost ⇣ → Mute ✕ → Rest —):
            </span>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 overflow-x-auto no-scrollbar py-1">
              {slots.map((s, idx) => (
                <TactileRhythmKey
                  key={s.id}
                  slot={s}
                  index={idx}
                  isActive={false}
                  onCycleAction={handleCycleSlot}
                  onSetAction={() => {}}
                />
              ))}
            </div>
          </div>
        </form>
      )}

      {/* ─────────────────────────────────────────────────────────────
          SAVED PATTERNS GRID
      ────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-analog-border bg-analog-surface p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-analog-border/60 pb-3">
          <span className="font-display text-xs font-bold uppercase tracking-wider text-analog-primary">
            Saved Custom Archive ({savedPatterns.length})
          </span>
          <span className="font-mono text-[10px] text-analog-secondary">
            Browser Local Storage
          </span>
        </div>

        {savedPatterns.length === 0 ? (
          <div className="py-12 text-center text-analog-secondary font-mono text-xs">
            No custom patterns created yet. Click &quot;New Custom Pattern&quot; above to assemble your first rhythm.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {savedPatterns.map((pat) => (
              <div
                key={pat.id}
                className="p-4 rounded-xl border border-analog-border bg-analog-bg/60 hover:bg-analog-elevated/40 hover:border-analog-secondary/80 transition flex flex-col justify-between space-y-3 shadow-2xs group"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-display text-sm font-bold text-analog-primary group-hover:text-analog-accent transition">
                      {pat.name}
                    </h4>
                    <span className="font-mono text-[10px] text-analog-secondary">
                      {pat.timeSignature} · {pat.subdivision}s
                    </span>
                    <div className="font-mono text-xs font-bold text-analog-primary tracking-widest mt-1">
                      {getNotationDisplay(pat)}
                    </div>
                  </div>

                  <button
                    onClick={(e) => handleDelete(pat.id, e)}
                    className="p-1.5 rounded-lg hover:bg-analog-border text-analog-secondary hover:text-rose-500 transition cursor-pointer"
                    title="Delete pattern"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  onClick={() => onLoadPatternToStudio(pat)}
                  className="w-full py-2 rounded-xl bg-analog-surface border border-analog-border hover:border-analog-accent text-analog-primary font-display text-xs font-bold flex items-center justify-center space-x-1.5 cursor-pointer transition shadow-2xs group-hover:bg-analog-accent group-hover:text-white"
                >
                  <span>Load Into Studio</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
