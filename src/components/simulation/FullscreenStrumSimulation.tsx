'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Play,
  Pause,
  RotateCcw,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  ChevronDown,
  ArrowDown,
  ArrowUp,
  Smartphone,
  Info,
  Radio,
  Sliders,
} from 'lucide-react';
import { StrumPattern, StrumAction, AudioSettings, ChordMode } from '@/types/strum';
import { ALL_CHORDS, CHORD_LIBRARY } from '@/constants/chords';
import { ExtendedChordDefinition } from '@/data/chords';

// 6 Guitar strings from Low E (String 6) down to High E (String 1)
const GUITAR_STRINGS = [
  { index: 0, stringNum: 6, note: 'E', octave: 2, label: 'Low E', gaugePx: 3.8, wound: true },
  { index: 1, stringNum: 5, note: 'A', octave: 2, label: 'A', gaugePx: 3.2, wound: true },
  { index: 2, stringNum: 4, note: 'D', octave: 3, label: 'D', gaugePx: 2.5, wound: true },
  { index: 3, stringNum: 3, note: 'G', octave: 3, label: 'G', gaugePx: 1.9, wound: false },
  { index: 4, stringNum: 2, note: 'B', octave: 3, label: 'B', gaugePx: 1.4, wound: false },
  { index: 5, stringNum: 1, note: 'e', octave: 4, label: 'High E', gaugePx: 1.0, wound: false },
];

interface FullscreenStrumSimulationProps {
  isOpen: boolean;
  onClose: () => void;
  // State from audio scheduler
  isPlaying: boolean;
  bpm: number;
  pattern: StrumPattern;
  currentSlotIndex: number;
  currentBeat: number;
  currentSubdivision: string;
  currentDirection: 'down' | 'up';
  currentAction: StrumAction;
  activeChord: string;
  chordMode: ChordMode;
  audioSettings: AudioSettings;
  // Callbacks
  onTogglePlay: () => void;
  onRestart: () => void;
  onBpmChange: (bpm: number) => void;
  onTapTempo: () => void;
  onSelectSingleChord: (chord: string) => void;
  onAudioSettingsChange: (settings: AudioSettings) => void;
}

export const FullscreenStrumSimulation: React.FC<FullscreenStrumSimulationProps> = ({
  isOpen,
  onClose,
  isPlaying,
  bpm,
  pattern,
  currentSlotIndex,
  currentBeat,
  currentSubdivision,
  currentDirection,
  currentAction,
  activeChord,
  chordMode,
  audioSettings,
  onTogglePlay,
  onRestart,
  onBpmChange,
  onTapTempo,
  onSelectSingleChord,
  onAudioSettingsChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isPortraitMobile, setIsPortraitMobile] = useState<boolean>(false);
  const [dismissPortraitWarning, setDismissPortraitWarning] = useState<boolean>(false);

  // Active vibrating strings tracker
  const [vibratingStrings, setVibratingStrings] = useState<boolean[]>([false, false, false, false, false, false]);

  // Active chord definition
  const chordDef = useMemo<ExtendedChordDefinition>(() => {
    return (CHORD_LIBRARY[activeChord] as ExtendedChordDefinition) || (CHORD_LIBRARY.G as ExtendedChordDefinition);
  }, [activeChord]);

  // Which strings are active vs muted for the current chord
  // stringIndex: 0 = Low E, 5 = High E
  const stringStatuses = useMemo(() => {
    return GUITAR_STRINGS.map((str) => {
      const fret = chordDef.frets[str.index];
      const fingering = chordDef.fingering ? chordDef.fingering[str.index] : undefined;
      return {
        ...str,
        fret,
        fingering,
        isMuted: fret === -1,
        isOpen: fret === 0,
        isFretted: fret > 0,
      };
    });
  }, [chordDef]);

  // Identify first playable string (baseString) and last string
  const baseStringNum = useMemo(() => {
    const firstPlayableIdx = stringStatuses.findIndex((s) => !s.isMuted);
    return firstPlayableIdx >= 0 ? GUITAR_STRINGS[firstPlayableIdx].stringNum : 6;
  }, [stringStatuses]);

  // Strumming stroke guidance text
  const strumGuidance = useMemo(() => {
    if (currentAction === 'REST') {
      return {
        title: 'Rest & Sustain',
        detail: 'Hold steady rhythm — strings continue ringing',
        badgeColor: 'bg-zinc-700/80 text-zinc-300',
      };
    }
    if (currentAction === 'MUTE') {
      return {
        title: 'Percussive Slap / Mute',
        detail: 'Chop down across all strings with the heel of your strumming hand',
        badgeColor: 'bg-amber-600 text-white',
      };
    }
    if (currentAction === 'GHOST') {
      return {
        title: 'Ghost / Air Strum',
        detail: 'Swing your hand in rhythm without contacting the strings',
        badgeColor: 'bg-zinc-600 text-zinc-200 border border-dashed border-zinc-400',
      };
    }
    if (currentDirection === 'down') {
      if (baseStringNum === 6) {
        return {
          title: 'Full Down Strum (Strings 6 → 1)',
          detail: `Sweep all 6 strings downwards from Low E to High E`,
          badgeColor: 'bg-analog-accent text-white',
        };
      }
      return {
        title: `Down Strum (Strings ${baseStringNum} → 1)`,
        detail: `Start on String ${baseStringNum} (${stringStatuses[6 - baseStringNum]?.note}) — Skip ${6 - baseStringNum === 1 ? 'Low E' : 'Strings 6 & 5'}!`,
        badgeColor: 'bg-analog-accent text-white',
      };
    } else {
      return {
        title: `Up Strum (Strings 1 → ${Math.max(3, baseStringNum)})`,
        detail: `Sweep upwards from High E towards String ${Math.max(3, baseStringNum)}`,
        badgeColor: 'bg-sky-500 text-white',
      };
    }
  }, [currentAction, currentDirection, baseStringNum, stringStatuses]);

  // Detect mobile portrait orientation
  useEffect(() => {
    const checkOrientation = () => {
      const isMobile = window.innerWidth < 768;
      const isPortrait = window.innerHeight > window.innerWidth;
      setIsPortraitMobile(isMobile && isPortrait);
    };

    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);
    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
    };
  }, []);

  // Keyboard navigation & transport hotkeys
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.code === 'Space') {
        e.preventDefault();
        onTogglePlay();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        onBpmChange(Math.min(240, bpm + 5));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        onBpmChange(Math.max(40, bpm - 5));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, bpm, onClose, onTogglePlay, onBpmChange]);

  // Animate string vibrations on new slot tick
  useEffect(() => {
    if (!isPlaying || currentSlotIndex < 0) {
      setVibratingStrings([false, false, false, false, false, false]);
      return;
    }

    if (currentAction === 'DOWN' || currentAction === 'UP') {
      // Trigger wave vibration on playable strings
      const nextVibrating = stringStatuses.map((s) => !s.isMuted);
      setVibratingStrings(nextVibrating);

      const timeout = setTimeout(() => {
        setVibratingStrings([false, false, false, false, false, false]);
      }, 180);

      return () => clearTimeout(timeout);
    } else if (currentAction === 'MUTE') {
      // All strings pulse briefly on slap
      setVibratingStrings([true, true, true, true, true, true]);
      const timeout = setTimeout(() => {
        setVibratingStrings([false, false, false, false, false, false]);
      }, 90);
      return () => clearTimeout(timeout);
    } else {
      setVibratingStrings([false, false, false, false, false, false]);
    }
  }, [currentSlotIndex, isPlaying, currentAction, stringStatuses]);

  // Native browser fullscreen toggle
  const toggleBrowserFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div
        ref={containerRef}
        className="fixed inset-0 z-50 bg-[#121311] text-[#F4F0E7] select-none flex flex-col justify-between overflow-hidden font-sans"
      >
        {/* Subtle Acoustic Soundboard Woodgrain Texture Overlay */}
        <div
          className="absolute inset-0 pointer-events-none opacity-20 bg-cover bg-center"
          style={{
            backgroundImage:
              'radial-gradient(ellipse at 50% 50%, rgba(55, 38, 26, 0.45) 0%, rgba(18, 19, 17, 0.95) 100%)',
          }}
        />

        {/* ─────────────────────────────────────────────────────────────
            MOBILE PORTRAIT ORIENTATION BANNER
        ────────────────────────────────────────────────────────────── */}
        {isPortraitMobile && !dismissPortraitWarning && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-2 inset-x-3 z-50 rounded-xl border border-analog-accent/40 bg-zinc-900/95 backdrop-blur-md p-3.5 shadow-2xl flex items-center justify-between gap-3"
          >
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-lg bg-analog-accent/20 text-analog-accent flex items-center justify-center shrink-0">
                <Smartphone className="w-4 h-4 rotate-90 animate-pulse" />
              </div>
              <div>
                <p className="font-display text-xs font-bold text-white leading-tight">
                  Rotate Phone to Landscape
                </p>
                <p className="text-[10px] text-zinc-400 mt-0.5">
                  Landscape provides the ideal widescreen view of all 6 strings while holding your guitar!
                </p>
              </div>
            </div>

            <button
              onClick={() => setDismissPortraitWarning(true)}
              className="px-2.5 py-1 rounded-md bg-zinc-800 text-[10px] font-mono text-zinc-300 hover:text-white shrink-0"
            >
              Continue
            </button>
          </motion.div>
        )}

        {/* ─────────────────────────────────────────────────────────────
            TOP HUD: NAVIGATION + STRUM DIRECTION BANNER + ACTIVE CHORD
        ────────────────────────────────────────────────────────────── */}
        <header className="relative z-30 px-3 sm:px-6 pt-3 sm:pt-4 pb-2 flex items-center justify-between gap-2 sm:gap-4 border-b border-zinc-800/80 bg-zinc-950/60 backdrop-blur-md">
          {/* Top Left: Exit Simulation & Fullscreen toggle */}
          <div className="flex items-center space-x-2">
            <button
              onClick={onClose}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-700/80 text-zinc-300 hover:text-white hover:bg-zinc-800 hover:border-analog-accent transition cursor-pointer text-xs font-bold"
              title="Exit Fullscreen Simulation (Esc)"
            >
              <X className="w-4 h-4 text-analog-accent" />
              <span className="hidden sm:inline">Exit Sim</span>
              <kbd className="hidden md:inline-block px-1.5 py-0.5 rounded bg-zinc-800 text-[9px] font-mono text-zinc-400 border border-zinc-700">
                Esc
              </kbd>
            </button>

            <button
              onClick={toggleBrowserFullscreen}
              className="p-1.5 rounded-xl bg-zinc-900 border border-zinc-700/80 text-zinc-400 hover:text-white hover:bg-zinc-800 transition cursor-pointer"
              title={isFullscreen ? 'Exit native fullscreen' : 'Enter native fullscreen'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>

          {/* Top Center: Live Direction & Beat Banner */}
          <div className="flex flex-col items-center">
            <motion.div
              key={`${currentDirection}-${currentAction}-${currentSlotIndex}`}
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              className={`px-3 sm:px-4 py-1 rounded-full text-xs sm:text-sm font-display font-black tracking-wide flex items-center space-x-2 shadow-md ${strumGuidance.badgeColor}`}
            >
              {currentDirection === 'down' ? (
                <ArrowDown className="w-4 h-4 stroke-[3]" />
              ) : (
                <ArrowUp className="w-4 h-4 stroke-[3]" />
              )}
              <span>{strumGuidance.title}</span>
            </motion.div>

            {/* Subtitle with string range advice */}
            <span className="text-[10px] sm:text-[11px] font-mono text-zinc-400 mt-1 hidden xs:inline-block">
              {strumGuidance.detail}
            </span>
          </div>

          {/* Top Right: Active Chord & Quick Switcher */}
          <div className="flex items-center space-x-2">
            <div className="relative">
              <select
                value={activeChord}
                onChange={(e) => onSelectSingleChord(e.target.value)}
                className="appearance-none pl-3 pr-7 py-1.5 rounded-xl bg-zinc-900 border border-zinc-700/80 text-xs font-display font-bold text-white hover:border-analog-accent cursor-pointer truncate"
              >
                {ALL_CHORDS.map((c) => (
                  <option key={c} value={c} className="bg-zinc-900 text-white">
                    {c} ({CHORD_LIBRARY[c]?.category || 'Chord'})
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-2 top-2.5 pointer-events-none" />
            </div>

            <div className="w-10 h-8 rounded-lg bg-analog-accent text-white flex flex-col items-center justify-center font-display font-black text-sm shadow-xs shrink-0">
              {activeChord}
            </div>
          </div>
        </header>

        {/* ─────────────────────────────────────────────────────────────
            CENTER STAGE: 6 GUITAR STRINGS & SOUNDHOLE STRUMMING ZONE
        ────────────────────────────────────────────────────────────── */}
        <main className="relative flex-1 flex flex-col justify-center px-2 sm:px-6 md:px-12 py-2 max-w-7xl mx-auto w-full min-h-0 overflow-hidden">
          {/* Fretboard Nut / Soundboard Bridge Frame */}
          <div className="relative w-full rounded-2xl border border-zinc-800 bg-gradient-to-r from-[#1c1813] via-[#241e17] to-[#1c1813] shadow-2xl p-3 sm:p-6 overflow-hidden">
            {/* Center Soundhole Graphic with concentric rosette inlay */}
            <div className="absolute right-[25%] sm:right-[35%] top-1/2 -translate-y-1/2 w-48 sm:w-72 h-48 sm:h-72 rounded-full bg-[#0a0a08] border-[8px] sm:border-[12px] border-[#382b1d] shadow-inner pointer-events-none opacity-85 flex items-center justify-center">
              {/* Inner rosette decorative rings */}
              <div className="w-40 sm:w-60 h-40 sm:h-60 rounded-full border-2 border-dashed border-[#57432e] opacity-60" />
              <div className="w-32 sm:w-48 h-32 sm:h-48 rounded-full border border-[#7d5d3e] opacity-40" />
            </div>

            {/* 6 Horizontal Strings Grid */}
            <div className="relative z-10 flex flex-col justify-between py-2 sm:py-4 gap-4 sm:gap-6 md:gap-7">
              {stringStatuses.map((str) => {
                const isVibrating = vibratingStrings[str.index];
                const isCurrentBase = str.stringNum === baseStringNum;

                return (
                  <div key={str.stringNum} className="relative flex items-center group">
                    {/* Left String Head Badge: Tuning + Fret status */}
                    <div className="w-20 sm:w-28 md:w-36 flex items-center space-x-2 shrink-0">
                      {/* String Number & Note badge */}
                      <div
                        className={`w-8 sm:w-9 h-7 sm:h-8 rounded-lg flex flex-col items-center justify-center font-mono font-bold transition-all shadow-xs ${
                          str.isMuted
                            ? 'bg-rose-950/80 border border-rose-800/80 text-rose-400 opacity-60'
                            : 'bg-zinc-800/90 border border-zinc-600/70 text-zinc-100 group-hover:border-analog-accent'
                        }`}
                      >
                        <span className="text-[11px] sm:text-xs font-black leading-none">{str.note}</span>
                        <span className="text-[8px] text-zinc-400 font-mono">{str.stringNum}th</span>
                      </div>

                      {/* Chord Fret Marker (Muted vs Open vs Fretted) */}
                      <div className="flex-1 min-w-0">
                        {str.isMuted ? (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-rose-950/90 border border-rose-700/60 text-rose-400 font-mono text-[9px] font-bold uppercase tracking-wider">
                            MUTE (✕)
                          </span>
                        ) : str.isOpen ? (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-emerald-950/90 border border-emerald-700/60 text-emerald-400 font-mono text-[9px] font-bold uppercase tracking-wider">
                            OPEN (○)
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-analog-accent/20 border border-analog-accent/60 text-analog-accent font-mono text-[9px] font-bold uppercase tracking-wider">
                            FRET {str.fret}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Horizontal Guitar String Line with real gauge thickness and vibration animation */}
                    <div className="relative flex-1 mx-2 sm:mx-4 h-6 flex items-center">
                      {/* Base shadow of string */}
                      <div
                        className="absolute inset-x-0 bg-black/80 blur-2xs"
                        style={{ height: `${str.gaugePx + 1}px` }}
                      />

                      {/* Main Steel/Bronze Core String Wire */}
                      <div
                        className={`w-full transition-all duration-75 relative rounded-full ${
                          str.isMuted
                            ? 'bg-zinc-700/50 opacity-40'
                            : isVibrating
                            ? 'bg-gradient-to-r from-amber-400 via-white to-amber-300 shadow-[0_0_12px_rgba(255,200,80,0.85)] scale-y-125'
                            : str.wound
                            ? 'bg-gradient-to-b from-[#d9aa6a] via-[#c49250] to-[#8c6230]'
                            : 'bg-gradient-to-b from-[#e8e8e8] via-[#c0c0c0] to-[#7f7f7f]'
                        }`}
                        style={{
                          height: `${Math.max(1.2, str.gaugePx)}px`,
                          transform: isVibrating
                            ? `translateY(${Math.sin(Date.now() / 20) * 2}px)`
                            : 'none',
                        }}
                      />

                      {/* Dynamic Vibration Wave Crest */}
                      {isVibrating && !str.isMuted && (
                        <motion.div
                          initial={{ opacity: 1, scaleX: 0.6 }}
                          animate={{ opacity: 0, scaleX: 1.4 }}
                          transition={{ duration: 0.25 }}
                          className="absolute inset-0 bg-analog-accent/40 blur-xs rounded-full pointer-events-none"
                        />
                      )}
                    </div>

                    {/* Right Strum Contact Target Indicator */}
                    <div className="w-16 sm:w-20 text-right pr-1 shrink-0">
                      {str.isMuted ? (
                        <span className="font-mono text-[10px] text-rose-500 font-bold">Skip</span>
                      ) : isCurrentBase && currentDirection === 'down' ? (
                        <span className="px-1.5 py-0.5 rounded bg-analog-accent text-white font-mono text-[9px] font-black uppercase tracking-wider shadow-xs animate-pulse">
                          Start ↓
                        </span>
                      ) : (
                        <span
                          className={`font-mono text-[10px] ${
                            isVibrating ? 'text-amber-400 font-bold' : 'text-zinc-600'
                          }`}
                        >
                          {str.isMuted ? '' : `${Math.round(chordDef.frequencies[str.index])}Hz`}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Animated Strum Pick Sweeper Indicator */}
            {isPlaying && (
              <motion.div
                animate={{
                  top:
                    currentDirection === 'down'
                      ? ['15%', '85%']
                      : ['85%', '15%'],
                }}
                transition={{
                  duration: Math.max(0.08, 0.22 - (bpm / 240) * 0.1),
                  ease: 'easeInOut',
                }}
                className="absolute right-[28%] sm:right-[38%] pointer-events-none z-20"
                style={{
                  transform: 'translate(-50%, -50%)',
                }}
              >
                {/* Visual Pick Icon with directional tilt */}
                <div
                  className={`w-7 sm:w-9 h-8 sm:h-10 rounded-md flex items-center justify-center text-white shadow-xl transition-transform ${
                    currentDirection === 'down'
                      ? 'bg-analog-accent rotate-12 scale-105'
                      : 'bg-sky-500 -rotate-12 scale-105'
                  }`}
                  style={{
                    clipPath: 'polygon(50% 0%, 100% 35%, 82% 100%, 18% 100%, 0% 35%)',
                  }}
                >
                  <div className="flex items-center space-x-0.5">
                    <span className="w-0.5 h-2 bg-white rounded-full" />
                    <span className="w-0.5 h-3 bg-white rounded-full" />
                    <span className="w-0.5 h-2 bg-white rounded-full" />
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </main>

        {/* ─────────────────────────────────────────────────────────────
            BOTTOM HUD: RHYTHM TIMELINE + FLOATING TRANSPORT CONTROLS
        ────────────────────────────────────────────────────────────── */}
        <footer className="relative z-30 px-3 sm:px-6 pt-2 pb-3 sm:pb-4 border-t border-zinc-800/80 bg-zinc-950/70 backdrop-blur-md flex flex-col items-center gap-2.5">
          {/* Rhythm Timeline Step Slots */}
          <div className="flex items-center justify-center space-x-1 sm:space-x-2 w-full max-w-2xl overflow-x-auto no-scrollbar py-0.5">
            {pattern.slots.slice(0, 8).map((slot, idx) => {
              const isCurrent = isPlaying && currentSlotIndex % 8 === idx;

              return (
                <div
                  key={slot.id}
                  className={`flex flex-col items-center justify-center py-1 px-2 sm:px-3 rounded-lg border transition-all text-xs font-mono font-bold ${
                    isCurrent
                      ? 'bg-analog-accent text-white border-analog-accent scale-105 shadow-md ring-2 ring-analog-accent/40'
                      : 'bg-zinc-900/80 border-zinc-800 text-zinc-400'
                  }`}
                >
                  <span className="text-[10px] leading-tight font-black">{slot.subdivisionLabel}</span>
                  <span className="text-[9px] mt-0.5 opacity-80">
                    {slot.action === 'DOWN' ? '↓' : slot.action === 'UP' ? '↑' : slot.action === 'MUTE' ? '✕' : '—'}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Transport Console & Tempo Adjuster */}
          <div className="flex flex-wrap items-center justify-between w-full max-w-4xl gap-3">
            {/* Playback Play / Pause */}
            <div className="flex items-center space-x-2">
              <button
                onClick={onTogglePlay}
                className="px-4 py-2 rounded-xl bg-analog-accent hover:bg-analog-accent/90 text-white font-display text-xs font-bold flex items-center space-x-2 shadow-lg transition cursor-pointer"
              >
                {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                <span>{isPlaying ? 'Pause' : 'Start Simulation'}</span>
              </button>

              <button
                onClick={onRestart}
                className="p-2 rounded-xl bg-zinc-900 border border-zinc-700/80 text-zinc-400 hover:text-white hover:bg-zinc-800 transition cursor-pointer"
                title="Restart playback"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            {/* Tempo BPM Adjuster */}
            <div className="flex items-center space-x-2 bg-zinc-900/90 border border-zinc-800 px-3 py-1.5 rounded-xl">
              <div className="flex items-center space-x-1.5">
                <span className="font-display text-lg font-black text-white">{bpm}</span>
                <span className="font-mono text-[10px] text-zinc-400">BPM</span>
              </div>

              <div className="flex items-center space-x-1 ml-2">
                <button
                  onClick={() => onBpmChange(Math.max(40, bpm - 5))}
                  className="w-6 h-6 rounded bg-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center font-mono text-xs font-bold"
                >
                  -5
                </button>
                <button
                  onClick={() => onBpmChange(Math.max(40, bpm - 1))}
                  className="w-6 h-6 rounded bg-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center font-mono text-xs font-bold"
                >
                  -1
                </button>
                <button
                  onClick={() => onBpmChange(Math.min(240, bpm + 1))}
                  className="w-6 h-6 rounded bg-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center font-mono text-xs font-bold"
                >
                  +1
                </button>
                <button
                  onClick={() => onBpmChange(Math.min(240, bpm + 5))}
                  className="w-6 h-6 rounded bg-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center font-mono text-xs font-bold"
                >
                  +5
                </button>
              </div>

              <button
                onClick={onTapTempo}
                className="px-2.5 py-1 rounded-md bg-zinc-800 text-zinc-300 hover:text-analog-accent font-display text-[10px] font-bold uppercase transition ml-1"
              >
                Tap
              </button>
            </div>

            {/* Sound Mute Toggles */}
            <div className="flex items-center space-x-2">
              <button
                onClick={() =>
                  onAudioSettingsChange({
                    ...audioSettings,
                    isGuitarMuted: !audioSettings.isGuitarMuted,
                  })
                }
                className={`flex items-center space-x-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-sans font-bold transition ${
                  audioSettings.isGuitarMuted
                    ? 'bg-zinc-900 border-zinc-800 text-zinc-500'
                    : 'bg-zinc-800/90 border-zinc-700 text-zinc-200'
                }`}
                title="Toggle Guitar Sound"
              >
                {audioSettings.isGuitarMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span>Guitar</span>
              </button>

              <button
                onClick={() =>
                  onAudioSettingsChange({
                    ...audioSettings,
                    isMetronomeMuted: !audioSettings.isMetronomeMuted,
                  })
                }
                className={`flex items-center space-x-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-sans font-bold transition ${
                  audioSettings.isMetronomeMuted
                    ? 'bg-zinc-900 border-zinc-800 text-zinc-500'
                    : 'bg-zinc-800/90 border-zinc-700 text-zinc-200'
                }`}
                title="Toggle Metronome Click"
              >
                {audioSettings.isMetronomeMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span>Click</span>
              </button>
            </div>
          </div>
        </footer>
      </div>
    </AnimatePresence>
  );
};
