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
  Music,
} from 'lucide-react';
import { StrumPattern, StrumAction, AudioSettings, ChordMode } from '@/types/strum';
import { ALL_CHORDS, CHORD_LIBRARY } from '@/constants/chords';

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

  // Visual styling parameters based on current action & direction
  const actionVisuals = useMemo(() => {
    if (currentAction === 'REST') {
      return {
        type: 'REST',
        title: 'REST & SUSTAIN',
        badgeBg: 'bg-zinc-800 text-zinc-300 border-zinc-700',
        glowColor: 'rgba(113, 113, 122, 0.2)',
        icon: '—',
      };
    }

    if (currentAction === 'GHOST') {
      return {
        type: 'GHOST',
        title: 'GHOST / AIR STRUM',
        badgeBg: 'bg-zinc-800/90 text-zinc-300 border-dashed border-zinc-500',
        glowColor: 'rgba(161, 161, 170, 0.2)',
        icon: currentDirection === 'down' ? '⇣' : '⇡',
      };
    }

    if (currentAction === 'MUTE') {
      return {
        type: 'MUTE',
        title: 'PERCUSSIVE SLAP',
        badgeBg: 'bg-amber-600 text-white border-amber-500 shadow-md shadow-amber-600/30',
        glowColor: 'rgba(217, 119, 6, 0.35)',
        icon: '✕',
      };
    }

    if (currentDirection === 'down') {
      return {
        type: 'DOWN',
        title: 'DOWN STRUM',
        badgeBg: 'bg-analog-accent text-white border-orange-500 shadow-lg shadow-analog-accent/30',
        glowColor: 'rgba(228, 91, 56, 0.4)',
        icon: '↓',
      };
    } else {
      return {
        type: 'UP',
        title: 'UP STRUM',
        badgeBg: 'bg-sky-500 text-white border-sky-400 shadow-lg shadow-sky-500/30',
        glowColor: 'rgba(14, 165, 233, 0.4)',
        icon: '↑',
      };
    }
  }, [currentAction, currentDirection]);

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

  const totalSlots = pattern.slots.length;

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
            TOP HUD: NAVIGATION + LIVE STATUS + ACTIVE CHORD PICKER
        ────────────────────────────────────────────────────────────── */}
        <header className="relative z-30 px-2.5 sm:px-6 pt-2 sm:pt-3 pb-1.5 sm:pb-2 flex items-center justify-between gap-2 sm:gap-4 border-b border-zinc-800/80 bg-zinc-950/70 backdrop-blur-md">
          {/* Top Left: Exit Simulation & Fullscreen toggle */}
          <div className="flex items-center space-x-2">
            <button
              onClick={onClose}
              className="flex items-center space-x-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-zinc-900 border border-zinc-700/80 text-zinc-300 hover:text-white hover:bg-zinc-800 hover:border-analog-accent transition cursor-pointer text-xs font-bold"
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
          <div className="flex items-center space-x-2 min-w-0">
            <div className="flex items-center space-x-1.5 sm:space-x-2 px-2 sm:px-3 py-1 rounded-full bg-zinc-900/90 border border-zinc-800">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  isPlaying ? 'bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)]' : 'bg-zinc-500'
                }`}
              />
              <span className="font-display text-[10.5px] sm:text-xs font-bold text-zinc-200 tracking-wide whitespace-nowrap">
                <span className="sm:hidden">{isPlaying ? 'LIVE' : 'READY'}</span>
                <span className="hidden sm:inline">{isPlaying ? 'LIVE SIMULATION' : 'SIMULATION READY'}</span>
              </span>
              <span className="text-zinc-600 font-mono text-xs">|</span>
              <span className="font-mono text-[11px] sm:text-xs font-bold text-analog-accent whitespace-nowrap">{bpm} BPM</span>
            </div>
          </div>

          {/* Top Right: Active Chord Switcher */}
          <div className="flex items-center space-x-1.5 sm:space-x-2 shrink-0">
            <div className="relative">
              <select
                value={activeChord}
                onChange={(e) => onSelectSingleChord(e.target.value)}
                className="appearance-none pl-2.5 sm:pl-3 pr-6 sm:pr-7 py-1 sm:py-1.5 rounded-xl bg-zinc-900 border border-zinc-700/80 text-xs font-display font-bold text-white hover:border-analog-accent cursor-pointer truncate max-w-[96px] sm:max-w-none"
              >
                {ALL_CHORDS.map((c) => (
                  <option key={c} value={c} className="bg-zinc-900 text-white">
                    {c} ({CHORD_LIBRARY[c]?.category || 'Chord'})
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-1.5 sm:right-2 top-2 sm:top-2.5 pointer-events-none" />
            </div>

            <div className="w-8 sm:w-10 h-7 sm:h-8 rounded-lg bg-analog-accent text-white flex flex-col items-center justify-center font-display font-black text-xs sm:text-sm shadow-xs shrink-0">
              {activeChord}
            </div>
          </div>
        </header>

        {/* ─────────────────────────────────────────────────────────────
            MOBILE PORTRAIT ORIENTATION BANNER (In-flow below header)
        ────────────────────────────────────────────────────────────── */}
        {isPortraitMobile && !dismissPortraitWarning && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="relative z-30 mx-2.5 sm:mx-4 mt-2 mb-1 rounded-xl border border-analog-accent/40 bg-zinc-900/95 backdrop-blur-md p-3 shadow-xl flex items-center justify-between gap-3 shrink-0"
          >
            <div className="flex items-center space-x-2.5 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-analog-accent/20 text-analog-accent flex items-center justify-center shrink-0">
                <Smartphone className="w-3.5 h-3.5 rotate-90 animate-pulse" />
              </div>
              <div className="min-w-0">
                <p className="font-display text-xs font-bold text-white leading-tight">
                  Rotate Phone to Landscape
                </p>
                <p className="text-[10px] text-zinc-400 mt-0.5 leading-snug">
                  Widescreen flow makes strumming easier while holding your guitar!
                </p>
              </div>
            </div>

            <button
              onClick={() => setDismissPortraitWarning(true)}
              className="px-2.5 py-1 rounded-md bg-zinc-800 text-[10px] font-mono font-bold text-zinc-300 hover:text-white shrink-0 cursor-pointer"
            >
              Continue
            </button>
          </motion.div>
        )}

        {/* ─────────────────────────────────────────────────────────────
            MAIN ARENA: HERO STRUMMING PATTERN FLOW (CENTER STAGE)
            The entire strum is displayed large & centered; focusing on the current stroke!
        ────────────────────────────────────────────────────────────── */}
        <main className="relative z-20 flex-1 flex flex-col justify-center items-center px-2.5 sm:px-8 md:px-12 py-2 sm:py-4 [@media(max-height:520px)]:py-1 max-w-5xl mx-auto w-full min-h-0 select-none">
          
          {/* Live Focal Stroke Indicator Banner */}
          <div className="flex flex-col sm:flex-row items-center justify-between w-full mb-2.5 sm:mb-4 [@media(max-height:520px)]:mb-1.5 px-1 gap-1.5 sm:gap-2">
            <div className="flex items-center space-x-2 sm:space-x-2.5">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${currentSlotIndex}-${currentAction}-${currentDirection}-${isPlaying}`}
                  initial={{ scale: 0.9, opacity: 0.8 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  className={`px-3 sm:px-4 py-1 sm:py-1.5 rounded-full text-xs sm:text-sm font-display font-black tracking-wide flex items-center space-x-1.5 sm:space-x-2 shadow-md border ${
                    isPlaying ? actionVisuals.badgeBg : 'bg-zinc-900 text-zinc-400 border-zinc-800'
                  }`}
                >
                  {isPlaying ? (
                    <>
                      {currentDirection === 'down' ? (
                        <ArrowDown className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[3]" />
                      ) : currentDirection === 'up' ? (
                        <ArrowUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[3]" />
                      ) : (
                        <span className="font-mono text-xs font-black">{actionVisuals.icon}</span>
                      )}
                      <span>{actionVisuals.title}</span>
                    </>
                  ) : (
                    <span>READY TO STRUM</span>
                  )}
                </motion.div>
              </AnimatePresence>

              <span className="font-mono text-[11px] sm:text-xs text-zinc-400">
                {isPlaying ? `Beat ${currentBeat} · ${currentSubdivision}` : `${pattern.name}`}
              </span>
            </div>

            <div className="text-[11px] sm:text-xs font-mono text-zinc-400">
              Step <span className="text-white font-bold">{isPlaying ? currentSlotIndex + 1 : 1}</span> of {totalSlots}
            </div>
          </div>

          {/* ─── MASSIVE HERO STRUM FLOW GRID ─── */}
          <div
            className={`grid gap-1.5 sm:gap-3 md:gap-4 w-full ${
              totalSlots === 6
                ? 'grid-cols-3 sm:grid-cols-6'
                : totalSlots === 8
                ? 'grid-cols-4 sm:grid-cols-8'
                : totalSlots === 12
                ? 'grid-cols-4 sm:grid-cols-6 lg:grid-cols-12'
                : totalSlots === 16
                ? 'grid-cols-4 sm:grid-cols-8 lg:grid-cols-[repeat(16,minmax(0,1fr))]'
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
                  transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                  className={`relative flex flex-col items-center justify-between py-2.5 sm:py-5 md:py-7 px-1.5 sm:px-2 rounded-xl sm:rounded-2xl border transition-all duration-150 h-24 sm:h-36 md:h-48 [@media(max-height:520px)]:h-20 [@media(max-height:520px)]:py-1.5 ${
                    isCurrent
                      ? isDown
                        ? 'bg-analog-accent text-white border-white ring-4 ring-analog-accent/60 shadow-[0_0_35px_rgba(228,91,56,0.6)] z-20'
                        : isUp
                        ? 'bg-sky-500 text-white border-white ring-4 ring-sky-500/60 shadow-[0_0_35px_rgba(14,165,233,0.6)] z-20'
                        : isMute
                        ? 'bg-amber-600 text-white border-white ring-4 ring-amber-500/60 shadow-[0_0_35px_rgba(217,119,6,0.6)] z-20'
                        : 'bg-zinc-700 text-white border-white ring-4 ring-zinc-500/60 shadow-[0_0_25px_rgba(255,255,255,0.2)] z-20'
                      : isPast
                      ? 'bg-zinc-950/60 border-zinc-800/60 text-zinc-600 opacity-50'
                      : 'bg-zinc-900/80 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  {/* Active slot indicator beacon */}
                  {isCurrent && (
                    <div className="absolute -top-2.5 sm:-top-3 left-1/2 -translate-x-1/2 w-2.5 sm:w-3 h-2.5 sm:h-3 rounded-full bg-white shadow-md animate-ping" />
                  )}

                  {/* Beat / Subdivision Label */}
                  <span className="text-[10px] sm:text-xs md:text-sm font-mono font-black tracking-wider opacity-90 leading-none">
                    {slot.subdivisionLabel}
                  </span>

                  {/* Large Hero Arrow / Action Icon */}
                  <div className="my-auto flex items-center justify-center">
                    {isDown && (
                      <ArrowDown className={`w-6 h-6 sm:w-10 sm:h-10 md:w-12 md:h-12 [@media(max-height:520px)]:w-6 [@media(max-height:520px)]:h-6 stroke-[3.2] ${isCurrent ? 'animate-bounce' : ''}`} />
                    )}
                    {isUp && (
                      <ArrowUp className={`w-6 h-6 sm:w-10 sm:h-10 md:w-12 md:h-12 [@media(max-height:520px)]:w-6 [@media(max-height:520px)]:h-6 stroke-[3.2] ${isCurrent ? 'animate-bounce' : ''}`} />
                    )}
                    {isMute && (
                      <span className="font-display font-black text-xl sm:text-3xl md:text-4xl [@media(max-height:520px)]:text-lg">✕</span>
                    )}
                    {isGhost && (
                      <span className="font-display font-black text-xl sm:text-3xl md:text-4xl [@media(max-height:520px)]:text-lg opacity-50">⇣</span>
                    )}
                    {isRest && (
                      <span className="font-display font-bold text-xl sm:text-3xl md:text-4xl [@media(max-height:520px)]:text-lg tracking-widest opacity-60">—</span>
                    )}
                  </div>

                  {/* Action text tag */}
                  <span className="text-[8px] sm:text-[9.5px] md:text-xs font-display font-black tracking-widest uppercase opacity-80 leading-none">
                    {isDown ? 'DOWN' : isUp ? 'UP' : isMute ? 'MUTE' : isGhost ? 'GHOST' : 'REST'}
                  </span>
                </motion.div>
              );
            })}
          </div>

          {/* Subtitle cadence info */}
          <div className="mt-2.5 sm:mt-4 [@media(max-height:520px)]:mt-1.5 text-center text-[10px] sm:text-xs font-mono text-zinc-500">
            {pattern.name} · {pattern.timeSignature} · {pattern.subdivision}s · Chord: <span className="text-analog-accent font-bold">{activeChord}</span>
          </div>
        </main>

        {/* ─────────────────────────────────────────────────────────────
            BOTTOM HUD: FLOATING TRANSPORT CONTROLS & HOTKEY HINTS
        ────────────────────────────────────────────────────────────── */}
        <footer className="relative z-30 px-2.5 sm:px-6 pt-1.5 sm:pt-2 pb-2.5 sm:pb-3 border-t border-zinc-800/80 bg-zinc-950/70 backdrop-blur-md flex flex-col items-center gap-1.5 sm:gap-2">
          {/* Transport Console & Tempo Adjuster */}
          <div className="flex flex-wrap items-center justify-center sm:justify-between w-full max-w-4xl gap-2 sm:gap-3">
            {/* Playback Play / Pause */}
            <div className="flex items-center space-x-2">
              <button
                onClick={onTogglePlay}
                className="px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-analog-accent hover:bg-analog-accent/90 text-white font-display text-xs font-bold flex items-center space-x-2 shadow-lg transition cursor-pointer"
              >
                {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                <span>{isPlaying ? 'Pause' : 'Start Sim'}</span>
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

          {/* Keyboard Shortcut Hints (desktop / tall screens only) */}
          <div className="hidden [@media(min-height:540px)]:sm:flex items-center space-x-4 text-[10px] font-mono text-zinc-400 mt-0.5">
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
