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
  Radio,
  Sparkles,
  Music,
} from 'lucide-react';
import { StrumPattern, StrumAction, AudioSettings, ChordMode } from '@/types/strum';
import { ALL_CHORDS, CHORD_LIBRARY } from '@/constants/chords';
import { ExtendedChordDefinition } from '@/data/chords';

// 6 Guitar string labels from Low E (String 6) down to High E (String 1)
const STRING_CONFIG = [
  { index: 0, num: 6, note: 'E', label: '6th (Low E)' },
  { index: 1, num: 5, note: 'A', label: '5th (A)' },
  { index: 2, num: 4, note: 'D', label: '4th (D)' },
  { index: 3, num: 3, note: 'G', label: '3rd (G)' },
  { index: 4, num: 2, note: 'B', label: '2nd (B)' },
  { index: 5, num: 1, note: 'e', label: '1st (High E)' },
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

  // Active chord definition
  const chordDef = useMemo<ExtendedChordDefinition>(() => {
    return (CHORD_LIBRARY[activeChord] as ExtendedChordDefinition) || (CHORD_LIBRARY.G as ExtendedChordDefinition);
  }, [activeChord]);

  // Which strings are active vs muted for the current chord
  const stringStatuses = useMemo(() => {
    return STRING_CONFIG.map((str) => {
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

  // Musical string range guidance based on chord base string
  const stringGuidance = useMemo(() => {
    const base = chordDef.baseString ?? 0;
    if (base === 0) {
      return {
        target: 'All 6 Strings',
        detail: 'Sweep all 6 strings from Low E (6th) to High E (1st)',
        skipNotice: null,
      };
    } else if (base === 1) {
      return {
        target: 'Strings 5 → 1',
        detail: 'Sweep from A string downwards · Skip Low E (6th)',
        skipNotice: 'Skip Low E (String 6)',
      };
    } else {
      return {
        target: 'Strings 4 → 1',
        detail: 'Sweep from D string downwards · Skip Strings 6 & 5',
        skipNotice: 'Skip Low E & A (Strings 6 & 5)',
      };
    }
  }, [chordDef]);

  // Visual styling parameters based on current action & direction
  const actionVisuals = useMemo(() => {
    if (currentAction === 'REST') {
      return {
        type: 'REST',
        title: 'REST & SUSTAIN',
        subtitle: 'Maintain rhythmic arm motion · Let previous chord ring out',
        badgeBg: 'bg-zinc-800 text-zinc-300 border-zinc-700',
        glowColor: 'rgba(113, 113, 122, 0.25)',
        arrowColor: 'text-zinc-400',
        cardBorder: 'border-zinc-700/80',
        bgGradient: 'from-zinc-900/90 via-zinc-900/60 to-zinc-950/90',
        iconType: 'rest',
      };
    }

    if (currentAction === 'GHOST') {
      return {
        type: 'GHOST',
        title: 'GHOST / AIR STRUM',
        subtitle: 'Swing strumming hand in rhythm without striking strings',
        badgeBg: 'bg-zinc-800/90 text-zinc-300 border-dashed border-zinc-500',
        glowColor: 'rgba(161, 161, 170, 0.25)',
        arrowColor: 'text-zinc-400',
        cardBorder: 'border-dashed border-zinc-600',
        bgGradient: 'from-zinc-900/80 via-zinc-900/50 to-zinc-950/80',
        iconType: currentDirection === 'down' ? 'ghost-down' : 'ghost-up',
      };
    }

    if (currentAction === 'MUTE') {
      return {
        type: 'MUTE',
        title: 'PERCUSSIVE SLAP',
        subtitle: 'Chop down across strings with the heel of your hand on the beat',
        badgeBg: 'bg-amber-600 text-white border-amber-500 shadow-md shadow-amber-600/30',
        glowColor: 'rgba(217, 119, 6, 0.4)',
        arrowColor: 'text-amber-400',
        cardBorder: 'border-amber-600/60',
        bgGradient: 'from-amber-950/50 via-zinc-900/80 to-zinc-950/90',
        iconType: 'mute',
      };
    }

    if (currentDirection === 'down') {
      return {
        type: 'DOWN',
        title: 'DOWN STRUM',
        subtitle: `Sweep downwards from bass towards treble · ${stringGuidance.target}`,
        badgeBg: 'bg-analog-accent text-white border-orange-500 shadow-lg shadow-analog-accent/30',
        glowColor: 'rgba(228, 91, 56, 0.45)',
        arrowColor: 'text-analog-accent',
        cardBorder: 'border-analog-accent/60',
        bgGradient: 'from-orange-950/50 via-zinc-900/85 to-zinc-950/90',
        iconType: 'down',
      };
    } else {
      return {
        type: 'UP',
        title: 'UP STRUM',
        subtitle: `Sweep upwards catching treble strings (1st → 3rd/4th)`,
        badgeBg: 'bg-sky-500 text-white border-sky-400 shadow-lg shadow-sky-500/30',
        glowColor: 'rgba(14, 165, 233, 0.45)',
        arrowColor: 'text-sky-400',
        cardBorder: 'border-sky-500/60',
        bgGradient: 'from-sky-950/50 via-zinc-900/85 to-zinc-950/90',
        iconType: 'up',
      };
    }
  }, [currentAction, currentDirection, stringGuidance]);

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
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        onRestart();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, bpm, onClose, onTogglePlay, onBpmChange, onRestart]);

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

  // Active pattern slots count
  const totalSlots = pattern.slots.length;
  const isMultiBar = totalSlots > 8;

  return (
    <AnimatePresence>
      <div
        ref={containerRef}
        className="fixed inset-0 z-50 bg-[#121311] text-[#F4F0E7] select-none flex flex-col justify-between overflow-hidden font-sans"
      >
        {/* Ambient Radial Spotlight Backlight synced to current stroke */}
        <div
          className="absolute inset-0 pointer-events-none transition-colors duration-200"
          style={{
            background: `radial-gradient(ellipse at 50% 50%, ${actionVisuals.glowColor} 0%, rgba(18, 19, 17, 0.95) 75%)`,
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
                  Landscape gives a spacious widescreen view of the rhythm arrow while holding your guitar!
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
            TOP HUD: NAVIGATION + LIVE STATUS + ACTIVE CHORD PICKER
        ────────────────────────────────────────────────────────────── */}
        <header className="relative z-30 px-3 sm:px-6 pt-3 pb-2 flex items-center justify-between gap-2 sm:gap-4 border-b border-zinc-800/80 bg-zinc-950/70 backdrop-blur-md">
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

          {/* Top Center: Simulation Title & Live Status */}
          <div className="flex items-center space-x-2.5">
            <div className="flex items-center space-x-2 px-3 py-1 rounded-full bg-zinc-900/90 border border-zinc-800">
              <span
                className={`w-2 h-2 rounded-full ${
                  isPlaying ? 'bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)]' : 'bg-zinc-500'
                }`}
              />
              <span className="font-display text-xs font-bold text-zinc-200 tracking-wide">
                {isPlaying ? 'LIVE SIMULATION' : 'SIMULATION PAUSED'}
              </span>
              <span className="text-zinc-600 font-mono text-xs">|</span>
              <span className="font-mono text-xs font-bold text-analog-accent">{bpm} BPM</span>
            </div>
          </div>

          {/* Top Right: Active Chord Switcher */}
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
            MAIN ARENA: FULL PATTERN STRIP (TOP) + HERO ARROW SPOTLIGHT (CENTER)
        ────────────────────────────────────────────────────────────── */}
        <main className="relative z-20 flex-1 flex flex-col justify-between items-center px-3 sm:px-6 md:px-12 py-3 sm:py-5 max-w-6xl mx-auto w-full min-h-0 overflow-y-auto no-scrollbar">
          
          {/* ───────────────────────────────────────────────────────────
              1. FULL STRUMMING PATTERN STRIP ("WHOLE STRUM DISPLAYED")
          ──────────────────────────────────────────────────────────── */}
          <section className="w-full bg-zinc-900/70 border border-zinc-800/90 backdrop-blur-md rounded-2xl p-2.5 sm:p-4 shadow-xl">
            <div className="flex items-center justify-between mb-2 px-1">
              <div className="flex items-center space-x-2">
                <Music className="w-3.5 h-3.5 text-analog-accent" />
                <span className="font-display text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Full Strumming Pattern Flow
                </span>
                <span className="text-[10px] font-mono text-zinc-500">
                  ({pattern.timeSignature} · {pattern.subdivision}s · {pattern.name})
                </span>
              </div>

              <div className="text-[11px] font-mono text-zinc-400">
                Step <span className="text-white font-bold">{isPlaying ? currentSlotIndex + 1 : 1}</span> of {totalSlots}
              </div>
            </div>

            {/* Horizontal Timeline Strip */}
            <div
              className={`grid gap-1.5 sm:gap-2.5 ${
                totalSlots === 8
                  ? 'grid-cols-8'
                  : totalSlots === 16
                  ? 'grid-cols-8 sm:grid-cols-16'
                  : 'grid-flow-col auto-cols-fr'
              }`}
            >
              {pattern.slots.map((slot, idx) => {
                const isCurrent = isPlaying && currentSlotIndex === idx;
                const isPast = isPlaying && currentSlotIndex > idx;
                const isDown = slot.action === 'DOWN';
                const isUp = slot.action === 'UP';
                const isMute = slot.action === 'MUTE';
                const isRest = slot.action === 'REST';
                const isGhost = slot.action === 'GHOST';

                return (
                  <motion.div
                    key={slot.id}
                    animate={{
                      scale: isCurrent ? 1.08 : 1,
                    }}
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    className={`relative flex flex-col items-center justify-center py-2 sm:py-3 px-1 rounded-xl border transition-all duration-150 ${
                      isCurrent
                        ? isDown
                          ? 'bg-analog-accent text-white border-white ring-4 ring-analog-accent/50 shadow-lg shadow-analog-accent/40 z-10'
                          : isUp
                          ? 'bg-sky-500 text-white border-white ring-4 ring-sky-500/50 shadow-lg shadow-sky-500/40 z-10'
                          : isMute
                          ? 'bg-amber-600 text-white border-white ring-4 ring-amber-500/50 shadow-lg shadow-amber-500/40 z-10'
                          : 'bg-zinc-700 text-white border-white ring-4 ring-zinc-500/50 shadow-lg shadow-zinc-500/40 z-10'
                        : isPast
                        ? 'bg-zinc-950/60 border-zinc-800/60 text-zinc-500 opacity-60'
                        : 'bg-zinc-900/80 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                    }`}
                  >
                    {/* Active slot indicator marker */}
                    {isCurrent && (
                      <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-white shadow-xs animate-ping" />
                    )}

                    {/* Beat / Subdivision Label */}
                    <span className="text-[10px] sm:text-xs font-mono font-bold leading-none mb-1 opacity-90">
                      {slot.subdivisionLabel}
                    </span>

                    {/* Arrow / Action Icon */}
                    <div className="my-0.5 sm:my-1 flex items-center justify-center">
                      {isDown && <ArrowDown className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.8]" />}
                      {isUp && <ArrowUp className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.8]" />}
                      {isMute && <span className="font-display font-black text-xs sm:text-sm">✕</span>}
                      {isGhost && <span className="font-display font-black text-xs sm:text-sm opacity-60">⇣</span>}
                      {isRest && <span className="font-display font-bold text-xs sm:text-sm">—</span>}
                    </div>

                    {/* Action text tag */}
                    <span className="text-[8px] sm:text-[9px] font-display font-black tracking-wider uppercase opacity-80 leading-none">
                      {isDown ? 'DOWN' : isUp ? 'UP' : isMute ? 'MUTE' : isGhost ? 'GHOST' : 'REST'}
                    </span>
                  </motion.div>
                );
              })}
            </div>
          </section>

          {/* ───────────────────────────────────────────────────────────
              2. CENTER STAGE: HERO FOCUS SPOTLIGHT (CURRENT STRUM ARROW)
          ──────────────────────────────────────────────────────────── */}
          <section className="relative my-auto py-2 sm:py-4 flex flex-col items-center justify-center w-full max-w-xl">
            {/* Dynamic Card Container with stroke-reactive styling */}
            <motion.div
              layout
              className={`relative w-full rounded-3xl border ${actionVisuals.cardBorder} bg-gradient-to-b ${actionVisuals.bgGradient} p-6 sm:p-8 md:p-10 shadow-2xl backdrop-blur-xl flex flex-col items-center text-center overflow-hidden transition-all duration-200`}
            >
              {/* Subtle stroke pulse ring */}
              <AnimatePresence mode="popLayout">
                <motion.div
                  key={`pulse-${currentSlotIndex}-${currentDirection}`}
                  initial={{ opacity: 0.8, scale: 0.95 }}
                  animate={{ opacity: 0, scale: 1.25 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35, ease: 'easeOut' }}
                  className="absolute inset-0 rounded-3xl pointer-events-none border-2 border-white/40"
                />
              </AnimatePresence>

              {/* Current Beat & Position Tag */}
              <div className="flex items-center space-x-2 mb-4">
                <span className="px-3 py-1 rounded-full bg-zinc-950/80 border border-zinc-700/80 font-mono text-xs sm:text-sm font-bold text-zinc-200 tracking-wider">
                  BEAT {currentBeat} · {currentSubdivision}
                </span>

                <span className="px-2.5 py-1 rounded-full bg-zinc-950/80 border border-zinc-700/80 font-display text-xs font-bold text-analog-accent">
                  {chordMode === 'single' ? 'SINGLE CHORD' : 'PROGRESSION'}
                </span>
              </div>

              {/* ─── MASSIVE DIRECTIONAL ARROW SPOTLIGHT ─── */}
              <div className="relative my-2 sm:my-4 flex items-center justify-center">
                <AnimatePresence mode="wait">
                  {actionVisuals.iconType === 'down' ? (
                    <motion.div
                      key={`down-${currentSlotIndex}`}
                      initial={{ y: -28, scale: 0.85, opacity: 0.5 }}
                      animate={{ y: 0, scale: 1, opacity: 1 }}
                      exit={{ y: 20, scale: 0.9, opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 450, damping: 18 }}
                      className="w-28 h-28 sm:w-36 sm:h-36 md:w-44 md:h-44 rounded-full bg-analog-accent/20 border-2 border-analog-accent/60 flex items-center justify-center text-analog-accent shadow-[0_0_50px_rgba(228,91,56,0.5)]"
                    >
                      <ArrowDown className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 stroke-[3.2]" />
                    </motion.div>
                  ) : actionVisuals.iconType === 'up' ? (
                    <motion.div
                      key={`up-${currentSlotIndex}`}
                      initial={{ y: 28, scale: 0.85, opacity: 0.5 }}
                      animate={{ y: 0, scale: 1, opacity: 1 }}
                      exit={{ y: -20, scale: 0.9, opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 450, damping: 18 }}
                      className="w-28 h-28 sm:w-36 sm:h-36 md:w-44 md:h-44 rounded-full bg-sky-500/20 border-2 border-sky-400/60 flex items-center justify-center text-sky-400 shadow-[0_0_50px_rgba(14,165,233,0.5)]"
                    >
                      <ArrowUp className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 stroke-[3.2]" />
                    </motion.div>
                  ) : actionVisuals.iconType === 'mute' ? (
                    <motion.div
                      key={`mute-${currentSlotIndex}`}
                      initial={{ scale: 0.75, opacity: 0.5 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.9, opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                      className="w-28 h-28 sm:w-36 sm:h-36 md:w-44 md:h-44 rounded-full bg-amber-500/20 border-2 border-amber-400/60 flex items-center justify-center text-amber-400 shadow-[0_0_50px_rgba(217,119,6,0.5)]"
                    >
                      <span className="font-display font-black text-5xl sm:text-6xl md:text-7xl">✕</span>
                    </motion.div>
                  ) : actionVisuals.iconType === 'ghost-down' ? (
                    <motion.div
                      key={`ghost-down-${currentSlotIndex}`}
                      initial={{ y: -16, opacity: 0.5 }}
                      animate={{ y: 0, opacity: 0.9 }}
                      exit={{ y: 16, opacity: 0 }}
                      transition={{ duration: 0.15 }}
                      className="w-28 h-28 sm:w-36 sm:h-36 md:w-44 md:h-44 rounded-full bg-zinc-800/40 border-2 border-dashed border-zinc-500 flex items-center justify-center text-zinc-400"
                    >
                      <ArrowDown className="w-14 h-14 sm:w-16 sm:h-16 stroke-[2] opacity-60" />
                    </motion.div>
                  ) : actionVisuals.iconType === 'ghost-up' ? (
                    <motion.div
                      key={`ghost-up-${currentSlotIndex}`}
                      initial={{ y: 16, opacity: 0.5 }}
                      animate={{ y: 0, opacity: 0.9 }}
                      exit={{ y: -16, opacity: 0 }}
                      transition={{ duration: 0.15 }}
                      className="w-28 h-28 sm:w-36 sm:h-36 md:w-44 md:h-44 rounded-full bg-zinc-800/40 border-2 border-dashed border-zinc-500 flex items-center justify-center text-zinc-400"
                    >
                      <ArrowUp className="w-14 h-14 sm:w-16 sm:h-16 stroke-[2] opacity-60" />
                    </motion.div>
                  ) : (
                    <motion.div
                      key={`rest-${currentSlotIndex}`}
                      initial={{ scale: 0.9, opacity: 0.5 }}
                      animate={{ scale: 1, opacity: 0.85 }}
                      exit={{ scale: 0.9, opacity: 0 }}
                      transition={{ duration: 0.15 }}
                      className="w-28 h-28 sm:w-36 sm:h-36 md:w-44 md:h-44 rounded-full bg-zinc-800/30 border-2 border-zinc-700 flex items-center justify-center text-zinc-400"
                    >
                      <span className="font-display font-black text-4xl sm:text-5xl tracking-widest text-zinc-500">—</span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Bold Action Title */}
              <h2 className="font-display font-black text-2xl sm:text-3xl md:text-4xl tracking-tight text-white mt-1">
                {actionVisuals.title}
              </h2>

              {/* Action Subtitle Advice */}
              <p className="text-xs sm:text-sm text-zinc-300 font-sans mt-1 max-w-md">
                {actionVisuals.subtitle}
              </p>

              {/* ─── CHORD STRING GUIDANCE & VOICING BADGE ─── */}
              <div className="mt-5 pt-4 border-t border-zinc-800/90 w-full flex flex-col items-center">
                {/* Active Chord String Target Badge */}
                <div className="flex items-center space-x-2 bg-zinc-950/70 border border-zinc-800 px-3.5 py-1.5 rounded-xl">
                  <span className="font-display text-xs font-bold text-analog-accent uppercase">
                    {chordDef.displayName || activeChord}:
                  </span>
                  <span className="font-mono text-xs font-semibold text-zinc-200">
                    {stringGuidance.target}
                  </span>
                  {stringGuidance.skipNotice && (
                    <span className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-rose-950/70 border border-rose-800/60 text-rose-400 font-mono text-[10px] font-bold">
                      {stringGuidance.skipNotice}
                    </span>
                  )}
                </div>

                {/* 6-String Target Dots (Low E to High E) */}
                <div className="flex items-center space-x-2 sm:space-x-3 mt-3">
                  {stringStatuses.map((str) => (
                    <div
                      key={str.num}
                      className="flex flex-col items-center"
                      title={`${str.label}: ${str.isMuted ? 'Muted / Skip' : str.isOpen ? 'Open String' : `Fret ${str.fret}`}`}
                    >
                      <div
                        className={`w-6 h-6 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center font-mono text-[10px] sm:text-xs font-black transition-all ${
                          str.isMuted
                            ? 'bg-rose-950/60 border border-rose-800/80 text-rose-400'
                            : str.isOpen
                            ? 'bg-emerald-950/70 border border-emerald-700/80 text-emerald-300'
                            : 'bg-zinc-800 border border-zinc-600 text-white'
                        }`}
                      >
                        {str.isMuted ? '✕' : str.isOpen ? '○' : str.fret}
                      </div>
                      <span className="text-[8px] font-mono text-zinc-400 mt-0.5">
                        {str.note}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </section>
        </main>

        {/* ─────────────────────────────────────────────────────────────
            BOTTOM HUD: FLOATING TRANSPORT CONTROLS & HOTKEY HINTS
        ────────────────────────────────────────────────────────────── */}
        <footer className="relative z-30 px-3 sm:px-6 pt-2 pb-3 sm:pb-4 border-t border-zinc-800/80 bg-zinc-950/70 backdrop-blur-md flex flex-col items-center gap-2">
          {/* Transport Console & Tempo Adjuster */}
          <div className="flex flex-wrap items-center justify-between w-full max-w-4xl gap-2.5 sm:gap-3">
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
                title="Restart playback (R)"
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
                  title="-5 BPM"
                >
                  -5
                </button>
                <button
                  onClick={() => onBpmChange(Math.max(40, bpm - 1))}
                  className="w-6 h-6 rounded bg-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center font-mono text-xs font-bold"
                  title="-1 BPM"
                >
                  -1
                </button>
                <button
                  onClick={() => onBpmChange(Math.min(240, bpm + 1))}
                  className="w-6 h-6 rounded bg-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center font-mono text-xs font-bold"
                  title="+1 BPM"
                >
                  +1
                </button>
                <button
                  onClick={() => onBpmChange(Math.min(240, bpm + 5))}
                  className="w-6 h-6 rounded bg-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center font-mono text-xs font-bold"
                  title="+5 BPM"
                >
                  +5
                </button>
              </div>

              <button
                onClick={onTapTempo}
                className="px-2.5 py-1 rounded-md bg-zinc-800 text-zinc-300 hover:text-analog-accent font-display text-[10px] font-bold uppercase transition ml-1"
                title="Tap Tempo"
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

          {/* Keyboard Shortcut Hints */}
          <div className="hidden sm:flex items-center space-x-4 text-[10px] font-mono text-zinc-400 mt-0.5">
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300">Space</kbd> Play / Pause
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300">↑ / ↓</kbd> BPM ±5
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300">R</kbd> Restart
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300">Esc</kbd> Exit Sim
            </span>
          </div>
        </footer>
      </div>
    </AnimatePresence>
  );
};
