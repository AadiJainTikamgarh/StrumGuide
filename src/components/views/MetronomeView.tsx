'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import {
  Play,
  Square,
  Radio,
  Volume2,
  VolumeX,
  Sliders,
  BellRing,
  RotateCcw,
  Sparkles,
  Clock,
} from 'lucide-react';
import {
  BeatAccentLevel,
  MetronomeSubdivision,
  MetronomeTimeSignature,
  MetronomeVoice,
  StandaloneMetronomeConfig,
} from '@/audio/StandaloneMetronomeScheduler';
import { ToggleSwitch } from '@/components/analog/ToggleSwitch';

interface MetronomeViewProps {
  config: StandaloneMetronomeConfig;
  isPlaying: boolean;
  currentBeatIndex: number;
  currentSubdivisionIndex: number;
  barCount: number;
  elapsedSeconds: number;
  sameBeatSeconds: number;
  onUpdateConfig: (partial: Partial<StandaloneMetronomeConfig>) => void;
  onTimeSignatureChange: (ts: MetronomeTimeSignature) => void;
  onCycleBeatAccent: (beatIndex: number) => void;
  onTogglePlay: () => void;
  onStop: () => void;
  onTapTempo: () => void;
}

const TIME_SIGNATURES: MetronomeTimeSignature[] = ['2/4', '3/4', '4/4', '5/4', '6/8', '7/8'];

const SUBDIVISIONS: { id: MetronomeSubdivision; label: string; symbol: string }[] = [
  { id: 'quarter', label: 'Quarter', symbol: '♩' },
  { id: 'eighth', label: '8th', symbol: '♫' },
  { id: 'triplet', label: 'Triplet', symbol: '³' },
  { id: 'sixteenth', label: '16th', symbol: '♬' },
];

const VOICES: { id: MetronomeVoice; label: string; desc: string }[] = [
  { id: 'woodblock', label: 'Woodblock', desc: 'Warm analog tick' },
  { id: 'digital', label: 'Digital', desc: 'Crisp studio pulse' },
  { id: 'rimshot', label: 'Percussive', desc: 'Tight rim snap' },
];

const QUICK_BPMS = [60, 80, 100, 120, 140];

const RADIAL_TICKS = [
  -135, -120, -105, -90, -75, -60, -45, -30, -15, 0, 15, 30, 45, 60, 75, 90, 105, 120, 135,
];

function getTempoMarking(bpm: number): string {
  if (bpm < 60) return 'Largo';
  if (bpm < 76) return 'Adagio';
  if (bpm < 108) return 'Andante';
  if (bpm < 120) return 'Moderato';
  if (bpm < 168) return 'Allegro';
  return 'Presto';
}

function formatDuration(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${mm}:${ss}` : `${mm}:${ss}`;
}

export const MetronomeView: React.FC<MetronomeViewProps> = ({
  config,
  isPlaying,
  currentBeatIndex,
  currentSubdivisionIndex,
  barCount,
  elapsedSeconds,
  sameBeatSeconds,
  onUpdateConfig,
  onTimeSignatureChange,
  onCycleBeatAccent,
  onTogglePlay,
  onStop,
  onTapTempo,
}) => {
  const { bpm, timeSignature, subdivision, beatAccents, voice, volume, subdivisionVolume, isMuted } =
    config;

  // Rotary knob drag state
  const knobRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [tapFlash, setTapFlash] = useState(false);
  const dragStartRef = useRef({
    startX: 0,
    startY: 0,
    startBpm: bpm,
    centerX: 0,
    centerY: 0,
  });

  const angle = Math.min(135, Math.max(-135, ((bpm - 40) / (240 - 40)) * 270 - 135));

  const setBpm = useCallback(
    (next: number) => {
      const clamped = Math.min(240, Math.max(40, Math.round(next)));
      if (clamped !== bpm) {
        onUpdateConfig({ bpm: clamped });
      }
    },
    [bpm, onUpdateConfig]
  );

  const handlePointerMove = useCallback(
    (e: PointerEvent) => {
      if (!isDragging) return;
      const { startX, startY, startBpm, centerX, centerY } = dragStartRef.current;
      const distFromCenter = Math.hypot(e.clientX - centerX, e.clientY - centerY);

      let nextBpm = startBpm;
      if (distFromCenter > 25 && distFromCenter < 180) {
        let deg = Math.atan2(e.clientX - centerX, -(e.clientY - centerY)) * (180 / Math.PI);
        if (deg > 180) deg -= 360;
        if (deg < -135 && deg > -175) deg = -135;
        else if (deg > 135 && deg < 175) deg = 135;

        if (deg >= -135 && deg <= 135) {
          const ratio = (deg + 135) / 270;
          nextBpm = Math.round(40 + ratio * (240 - 40));
        } else {
          const combinedDelta = (startY - e.clientY) * 1.0 + (e.clientX - startX) * 0.7;
          const pxPerBpm = e.shiftKey ? 8 : 2.5;
          nextBpm = startBpm + Math.round(combinedDelta / pxPerBpm);
        }
      } else {
        const combinedDelta = (startY - e.clientY) * 1.0 + (e.clientX - startX) * 0.7;
        const pxPerBpm = e.shiftKey ? 8 : 2.5;
        nextBpm = startBpm + Math.round(combinedDelta / pxPerBpm);
      }

      setBpm(nextBpm);
    },
    [isDragging, setBpm]
  );

  const handlePointerUp = useCallback(() => {
    setIsDragging(false);
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  }, []);

  useEffect(() => {
    if (!isDragging) return;
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    document.body.style.cursor = 'ns-resize';
    document.body.style.userSelect = 'none';

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isDragging, handlePointerMove, handlePointerUp]);

  const handleKnobPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    if (e.button !== 0) return;
    const rect = knobRef.current?.getBoundingClientRect();
    dragStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startBpm: bpm,
      centerX: rect ? rect.left + rect.width / 2 : e.clientX,
      centerY: rect ? rect.top + rect.height / 2 : e.clientY,
    };
    setIsDragging(true);
  };

  const handleTap = () => {
    setTapFlash(true);
    setTimeout(() => setTapFlash(false), 120);
    onTapTempo();
  };

  // Pendulum swing: alternates left (-28deg) and right (+28deg) on each beat
  const pendulumAngle = !isPlaying ? 0 : currentBeatIndex % 2 === 0 ? -28 : 28;
  const activeAccent: BeatAccentLevel =
    currentBeatIndex >= 0 ? beatAccents[currentBeatIndex] ?? 'normal' : 'normal';
  const isMainBeatPulse = isPlaying && currentSubdivisionIndex === 0 && activeAccent !== 'mute';

  return (
    <div className="space-y-4 sm:space-y-5 select-none min-w-0">
      {/* ─────────────────────────────────────────────────────────────
          ROW 1: TEMPO DIAL + PENDULUM & TRANSPORT CONSOLE
      ────────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        {/* Left Card: Tempo Instrument (6 cols) */}
        <div className="lg:col-span-6 rounded-2xl border border-analog-border bg-analog-surface p-4 sm:p-6 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2 text-analog-primary">
              <Sliders className="w-4 h-4 text-analog-secondary" />
              <h3 className="font-display text-sm font-bold tracking-tight">Tempo Control</h3>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-analog-elevated border border-analog-border font-mono text-[10px] font-bold uppercase tracking-wider text-analog-secondary">
              {getTempoMarking(bpm)}
            </span>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center justify-around sm:justify-between gap-3 sm:gap-4 my-auto py-2">
            {/* BPM Readout + Quick Presets */}
            <div className="flex flex-col items-start">
              <div className="flex items-baseline space-x-2">
                <span className="font-display text-4xl sm:text-6xl font-black text-analog-primary leading-none tracking-tighter">
                  {bpm}
                </span>
                <span className="font-mono text-xs font-bold text-analog-secondary uppercase">
                  BPM
                </span>
              </div>

              {/* Quick BPM Presets */}
              <div className="flex items-center flex-wrap gap-1.5 mt-2.5 sm:mt-3">
                {QUICK_BPMS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setBpm(preset)}
                    className={`px-2 py-0.5 rounded-md font-mono text-[10px] font-bold border transition cursor-pointer ${
                      bpm === preset
                        ? 'bg-analog-accent text-white border-analog-accent'
                        : 'bg-analog-bg border-analog-border text-analog-secondary hover:text-analog-primary hover:border-analog-secondary'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Brushed Metallic Rotary Dial + Tap Button */}
            <div className="flex flex-col items-center">
              <div
                ref={knobRef}
                tabIndex={0}
                role="slider"
                aria-label="Metronome BPM Dial"
                aria-valuemin={40}
                aria-valuemax={240}
                aria-valuenow={bpm}
                onPointerDown={handleKnobPointerDown}
                onWheel={(e) => {
                  e.preventDefault();
                  const step = e.shiftKey ? 5 : 1;
                  setBpm(bpm + (e.deltaY < 0 ? step : -step));
                }}
                onDoubleClick={() => setBpm(100)}
                className={`w-24 h-24 rounded-full cursor-ns-resize touch-none select-none relative flex items-center justify-center transition-shadow outline-none ${
                  isDragging
                    ? 'ring-2 ring-analog-accent shadow-md scale-[1.02]'
                    : 'shadow-md hover:border-analog-accent/50 focus-visible:ring-2 focus-visible:ring-analog-accent'
                }`}
                style={{
                  background: 'radial-gradient(circle at 35% 35%, #FFFFFF, var(--analog-border))',
                  border: '2px solid var(--analog-border)',
                }}
                title="Drag up/down, rotate, or scroll to adjust BPM. Double click to reset to 100."
              >
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  {RADIAL_TICKS.map((tickAngle) => {
                    const isActive = tickAngle <= angle;
                    const isMajor = tickAngle % 45 === 0 || tickAngle === 0;
                    return (
                      <div
                        key={tickAngle}
                        className="absolute"
                        style={{
                          transform: `rotate(${tickAngle}deg) translateY(-44px)`,
                        }}
                      >
                        <div
                          className={`rounded-full transition-colors ${
                            isActive ? 'bg-analog-accent' : 'bg-analog-border/80'
                          }`}
                          style={{
                            width: isMajor ? '2px' : '1.5px',
                            height: isMajor ? '6px' : '3.5px',
                          }}
                        />
                      </div>
                    );
                  })}
                </div>

                <div className="absolute inset-3 rounded-full border border-analog-secondary/25 pointer-events-none" />

                <div
                  className="absolute inset-0 flex items-start justify-center pt-2.5 pointer-events-none"
                  style={{
                    transform: `rotate(${angle}deg)`,
                    transformOrigin: 'center center',
                    transition: isDragging ? 'none' : 'transform 0.08s cubic-bezier(0.2, 0, 0, 1)',
                  }}
                >
                  <div className="w-1.5 h-4 rounded-full bg-analog-accent shadow-xs" />
                </div>

                <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-analog-surface to-analog-elevated border border-analog-border pointer-events-none shadow-2xs flex items-center justify-center">
                  <div className="w-3 h-3 rounded-full bg-analog-secondary/20 border border-analog-border/50" />
                </div>
              </div>

              <button
                type="button"
                onClick={handleTap}
                className={`mt-3 px-3.5 py-1 rounded-full border font-display text-[11px] font-bold tracking-wider flex items-center space-x-1.5 shadow-2xs transition cursor-pointer ${
                  tapFlash
                    ? 'bg-analog-accent text-white border-analog-accent scale-95'
                    : 'border-analog-border bg-analog-bg hover:bg-analog-elevated text-analog-primary'
                }`}
                title="Tap tempo (T)"
              >
                <Radio className={`w-3 h-3 ${tapFlash ? 'text-white' : 'text-analog-accent'}`} />
                <span>Tap Tempo</span>
              </button>
            </div>

            {/* Vertical Fine Steppers */}
            <div className="grid grid-cols-4 sm:flex sm:flex-col gap-1.5 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-analog-border/50">
              {[5, 1, -1, -5].map((delta) => (
                <button
                  key={delta}
                  type="button"
                  onClick={() => setBpm(bpm + delta)}
                  className="px-2.5 py-1.5 rounded-lg border border-analog-border bg-analog-bg hover:bg-analog-elevated font-mono text-[11px] font-bold text-analog-secondary hover:text-analog-primary transition cursor-pointer text-center"
                  title={`${delta > 0 ? '+' : ''}${delta} BPM`}
                >
                  {delta > 0 ? `+${delta}` : delta}
                </button>
              ))}
            </div>
          </div>

          {/* Tempo Slider */}
          <div className="pt-3 border-t border-analog-border/60 space-y-1.5">
            <input
              type="range"
              min={40}
              max={240}
              value={bpm}
              onChange={(e) => setBpm(Number(e.target.value))}
              aria-label="Tempo BPM Slider"
              className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-analog-border accent-analog-accent"
            />
            <div className="flex justify-between font-mono text-[10px] text-analog-secondary">
              <span>40</span>
              <span>100</span>
              <span>160</span>
              <span>240 BPM</span>
            </div>
          </div>
        </div>

        {/* Right Card: Pendulum & Main Transport Console (6 cols) */}
        <div className="lg:col-span-6 rounded-2xl border border-analog-border bg-analog-surface p-4 sm:p-6 shadow-xs flex flex-col justify-between relative overflow-hidden">
          {/* Header Status */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center space-x-2">
              <span
                className={`w-2.5 h-2.5 rounded-full transition-all ${
                  isMainBeatPulse
                    ? activeAccent === 'accent'
                      ? 'bg-analog-accent scale-125 shadow-[0_0_10px_var(--analog-accent)]'
                      : 'bg-strum-down scale-110'
                    : isPlaying
                    ? 'bg-analog-olive/70'
                    : 'bg-analog-border'
                }`}
              />
              <h3 className="font-display text-sm font-bold tracking-tight text-analog-primary">
                Pulse Pendulum
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] font-bold text-analog-secondary">
              <span
                className={`px-2 py-0.5 rounded-md border flex items-center space-x-1 ${
                  isPlaying
                    ? 'bg-analog-accent/10 border-analog-accent/40 text-analog-primary'
                    : 'bg-analog-bg border-analog-border text-analog-secondary'
                }`}
                title={`Time playing at ${bpm} BPM (${timeSignature})`}
              >
                <Clock className={`w-3 h-3 ${isPlaying ? 'text-analog-accent' : 'text-analog-secondary'}`} />
                <span>{isPlaying ? formatDuration(sameBeatSeconds) : '00:00'}</span>
              </span>
              {isPlaying && sameBeatSeconds !== elapsedSeconds && (
                <span
                  className="px-2 py-0.5 rounded-md bg-analog-bg border border-analog-border text-analog-secondary"
                  title="Total session play time"
                >
                  TOT {formatDuration(elapsedSeconds)}
                </span>
              )}
              <span className="px-2 py-0.5 rounded-md bg-analog-bg border border-analog-border">
                BAR {isPlaying ? String(barCount).padStart(2, '0') : '--'}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-analog-bg border border-analog-border text-analog-primary">
                BEAT {isPlaying && currentBeatIndex >= 0 ? currentBeatIndex + 1 : '-'}/{beatAccents.length}
              </span>
            </div>
          </div>

          {/* Analog Pendulum Arc */}
          <div className="relative w-full flex-1 flex flex-col items-center justify-center min-h-[165px] py-2">
            <svg
              className="w-full max-w-[260px] h-36 pointer-events-none"
              viewBox="0 0 240 120"
              preserveAspectRatio="xMidYMid meet"
            >
              <path
                d="M 30 100 A 90 90 0 0 1 210 100"
                fill="none"
                stroke="var(--analog-border)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <line
                x1="120"
                y1="23"
                x2="120"
                y2="10"
                stroke="var(--analog-secondary)"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.7"
              />
              <line
                x1="76.5"
                y1="35.5"
                x2="70.2"
                y2="25.3"
                stroke="var(--analog-accent)"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.7"
              />
              <line
                x1="163.5"
                y1="35.5"
                x2="169.8"
                y2="25.3"
                stroke="#65A889"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.7"
              />
            </svg>

            {/* Oscillating Arm */}
            <div className="absolute bottom-3 w-12 h-32 flex justify-center items-end pointer-events-none">
              <motion.div
                animate={{ rotate: pendulumAngle }}
                transition={{
                  type: 'spring',
                  stiffness: 420,
                  damping: 26,
                }}
                className="absolute bottom-2 flex flex-col items-center origin-bottom"
                style={{ width: '40px', height: '112px' }}
              >
                <div
                  className={`w-7 h-7 rounded-full border-2 flex items-center justify-center shadow-md transition-colors ${
                    isMainBeatPulse && activeAccent === 'accent'
                      ? 'bg-analog-accent border-white text-white'
                      : isPlaying
                      ? 'bg-strum-down border-white text-white'
                      : 'bg-analog-elevated border-analog-border text-analog-secondary'
                  }`}
                >
                  <span className="font-mono text-[11px] font-black">
                    {isPlaying && currentBeatIndex >= 0 ? currentBeatIndex + 1 : '•'}
                  </span>
                </div>
                <div className="w-1 flex-1 bg-gradient-to-b from-analog-border via-analog-secondary to-analog-border" />
              </motion.div>

              <div className="relative z-10 w-5 h-5 rounded-full bg-analog-surface border-2 border-analog-border flex items-center justify-center shadow-xs">
                <div className="w-2 h-2 rounded-full bg-analog-primary" />
              </div>
            </div>
          </div>

          {/* Primary Play / Stop Console */}
          <div className="flex items-center justify-center gap-3 pt-2 border-t border-analog-border/60">
            <button
              type="button"
              onClick={onTogglePlay}
              className={`flex-1 max-w-xs py-3 px-6 rounded-xl font-display text-sm font-black tracking-wide flex items-center justify-center space-x-2.5 shadow-sm transition active:scale-[0.98] cursor-pointer ${
                isPlaying
                  ? 'bg-analog-primary text-analog-surface hover:opacity-90'
                  : 'bg-analog-accent text-white hover:brightness-105'
              }`}
              title="Start / Stop Metronome (Spacebar)"
            >
              {isPlaying ? (
                <>
                  <Square className="w-4 h-4 fill-current" />
                  <span>STOP CLICK</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>START METRONOME</span>
                </>
              )}
            </button>

            {isPlaying && (
              <button
                type="button"
                onClick={onStop}
                className="p-3 rounded-xl border border-analog-border bg-analog-bg hover:bg-analog-elevated text-analog-secondary hover:text-analog-primary transition cursor-pointer"
                title="Reset bar counter"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          ROW 2: BEAT ACCENT MATRIX + TIME SIGNATURE & SUBDIVISION
      ────────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-analog-border bg-analog-surface p-4 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-analog-border/60 pb-4">
          {/* Time Signature Picker */}
          <div className="space-y-1.5">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-analog-secondary block">
              Time Signature
            </span>
            <div className="flex items-center flex-wrap gap-1.5">
              {TIME_SIGNATURES.map((ts) => (
                <button
                  key={ts}
                  type="button"
                  onClick={() => onTimeSignatureChange(ts)}
                  className={`px-3 py-1.5 rounded-xl font-mono text-xs font-bold border transition cursor-pointer ${
                    timeSignature === ts
                      ? 'bg-analog-accent text-white border-analog-accent shadow-xs'
                      : 'bg-analog-bg border-analog-border text-analog-secondary hover:text-analog-primary hover:border-analog-secondary'
                  }`}
                >
                  {ts}
                </button>
              ))}
            </div>
          </div>

          {/* Subdivision Picker */}
          <div className="space-y-1.5">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-analog-secondary block">
              Subdivision
            </span>
            <div className="flex items-center flex-wrap gap-1.5">
              {SUBDIVISIONS.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => onUpdateConfig({ subdivision: sub.id })}
                  className={`px-3 py-1.5 rounded-xl font-display text-xs font-bold border flex items-center space-x-1.5 transition cursor-pointer ${
                    subdivision === sub.id
                      ? 'bg-analog-primary text-analog-surface border-analog-primary shadow-xs'
                      : 'bg-analog-bg border-analog-border text-analog-secondary hover:text-analog-primary hover:border-analog-secondary'
                  }`}
                >
                  <span className="font-sans text-sm leading-none">{sub.symbol}</span>
                  <span>{sub.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Interactive Beat Accent Pads */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="font-display text-xs font-bold uppercase tracking-wider text-analog-primary">
              Beat Accent Pattern
            </span>
            <span className="font-sans text-[11px] text-analog-secondary">
              Click any beat pad to cycle: Accent → Normal → Mute
            </span>
          </div>

          <div
            className={`grid gap-2 sm:gap-3 ${
              beatAccents.length === 2
                ? 'grid-cols-2'
                : beatAccents.length === 3
                ? 'grid-cols-3'
                : beatAccents.length === 4
                ? 'grid-cols-4'
                : beatAccents.length === 5
                ? 'grid-cols-3 sm:grid-cols-5'
                : beatAccents.length === 6
                ? 'grid-cols-3 sm:grid-cols-6'
                : 'grid-cols-4 sm:grid-cols-7'
            }`}
          >
            {beatAccents.map((level, idx) => {
              const isCurrentBeat = isPlaying && currentBeatIndex === idx;
              const isBeatHead = isCurrentBeat && currentSubdivisionIndex === 0;

              return (
                <button
                  key={`beat-pad-${idx}`}
                  type="button"
                  onClick={() => onCycleBeatAccent(idx)}
                  className={`relative rounded-xl border p-2 sm:p-3.5 flex flex-col items-center justify-between min-h-[84px] sm:min-h-[110px] transition-all cursor-pointer ${
                    isBeatHead && level !== 'mute'
                      ? level === 'accent'
                        ? 'bg-analog-accent text-white border-analog-accent scale-[1.03] shadow-md'
                        : 'bg-strum-down text-white border-strum-down scale-[1.03] shadow-md'
                      : isCurrentBeat && level !== 'mute'
                      ? 'bg-analog-elevated border-analog-accent/70 ring-1 ring-analog-accent/40'
                      : level === 'mute'
                      ? 'bg-analog-bg/50 border-dashed border-analog-border text-analog-secondary/60 hover:border-analog-secondary'
                      : 'bg-analog-bg border-analog-border hover:border-analog-secondary text-analog-primary'
                  }`}
                  title={`Beat ${idx + 1}: ${level.toUpperCase()} (click to change)`}
                >
                  <span className="font-mono text-xs font-black">
                    {idx + 1}
                  </span>

                  {/* Visual level meter bars */}
                  <div className="flex items-end space-x-1 h-8 my-1">
                    <span
                      className={`w-2 rounded-sm transition-all ${
                        level === 'mute'
                          ? 'h-1.5 bg-analog-border/60'
                          : isBeatHead
                          ? 'h-5 bg-white'
                          : level === 'accent'
                          ? 'h-5 bg-analog-accent'
                          : 'h-4 bg-strum-down'
                      }`}
                    />
                    <span
                      className={`w-2 rounded-sm transition-all ${
                        level === 'mute'
                          ? 'h-1.5 bg-analog-border/60'
                          : level === 'accent'
                          ? isBeatHead
                            ? 'h-8 bg-white'
                            : 'h-8 bg-analog-accent'
                          : isBeatHead
                          ? 'h-5 bg-white'
                          : 'h-4 bg-strum-down'
                      }`}
                    />
                  </div>

                  <span
                    className={`font-mono text-[9px] font-bold uppercase tracking-wider ${
                      isBeatHead && level !== 'mute' ? 'text-white/90' : 'text-analog-secondary'
                    }`}
                  >
                    {level === 'accent' ? 'Accent' : level === 'normal' ? 'Normal' : 'Muted'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          ROW 3: SOUND VOICE & GAIN MIXER
      ────────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {/* Click Sound Voice */}
        <div className="rounded-2xl border border-analog-border bg-analog-surface p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex items-center space-x-2 text-analog-primary">
            <Sparkles className="w-4 h-4 text-analog-secondary" />
            <h3 className="font-display text-sm font-bold tracking-tight">Click Sound Voice</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {VOICES.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => onUpdateConfig({ voice: v.id })}
                className={`p-2.5 rounded-xl border text-left transition cursor-pointer flex sm:block items-center justify-between gap-2 ${
                  voice === v.id
                    ? 'bg-analog-accent/10 border-analog-accent text-analog-primary'
                    : 'bg-analog-bg border-analog-border text-analog-secondary hover:text-analog-primary'
                }`}
              >
                <span className="font-display text-xs font-bold block">{v.label}</span>
                <span className="font-sans text-[10px] text-analog-secondary block sm:mt-0.5">
                  {v.desc}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Metronome Audio Output */}
        <div className="rounded-2xl border border-analog-border bg-analog-surface p-4 sm:p-5 shadow-xs space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 text-analog-primary">
              <BellRing className="w-4 h-4 text-analog-secondary" />
              <h3 className="font-display text-sm font-bold tracking-tight">Click Mix & Output</h3>
            </div>

            <div className="flex items-center space-x-2">
              <span className="font-mono text-[10px] font-bold text-analog-secondary uppercase">
                {isMuted ? 'Muted' : 'Active'}
              </span>
              <ToggleSwitch
                size="sm"
                checked={!isMuted}
                onChange={(enabled) => onUpdateConfig({ isMuted: !enabled })}
                label={isMuted ? 'Unmute Metronome' : 'Mute Metronome'}
              />
            </div>
          </div>

          <div className="space-y-3.5 sm:space-y-3">
            {/* Main Volume */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3">
              <div className="flex items-center justify-between sm:justify-start sm:w-28 shrink-0">
                <div className="flex items-center space-x-2">
                  {isMuted ? (
                    <VolumeX className="w-4 h-4 text-analog-secondary shrink-0" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-analog-accent shrink-0" />
                  )}
                  <span className="font-sans text-xs font-bold text-analog-primary">
                    Click Level
                  </span>
                </div>
                <span className="sm:hidden font-mono text-xs font-bold text-analog-secondary">
                  {isMuted ? '0%' : `${Math.round(volume * 100)}%`}
                </span>
              </div>
              <div className="flex items-center space-x-2.5 flex-1 min-w-0">
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  disabled={isMuted}
                  value={volume}
                  onChange={(e) => onUpdateConfig({ volume: parseFloat(e.target.value) })}
                  className={`flex-1 h-2 sm:h-1.5 rounded-lg appearance-none cursor-pointer bg-analog-border accent-analog-accent min-w-[60px] ${
                    isMuted ? 'opacity-40' : ''
                  }`}
                />
                <span className="hidden sm:inline-block font-mono text-xs font-bold text-analog-secondary w-9 text-right shrink-0">
                  {isMuted ? '0%' : `${Math.round(volume * 100)}%`}
                </span>
              </div>
            </div>

            {/* Subdivision Level */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3">
              <div className="flex items-center justify-between sm:justify-start sm:w-28 shrink-0">
                <div className="flex items-center space-x-2">
                  <span className="w-4 text-center font-sans text-xs text-analog-secondary shrink-0">
                    ♫
                  </span>
                  <span className="font-sans text-xs font-bold text-analog-primary">
                    Subdivision
                  </span>
                </div>
                <span className="sm:hidden font-mono text-xs font-bold text-analog-secondary">
                  {subdivision === 'quarter'
                    ? 'OFF'
                    : `${Math.round(subdivisionVolume * 100)}%`}
                </span>
              </div>
              <div className="flex items-center space-x-2.5 flex-1 min-w-0">
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  disabled={isMuted || subdivision === 'quarter'}
                  value={subdivisionVolume}
                  onChange={(e) =>
                    onUpdateConfig({ subdivisionVolume: parseFloat(e.target.value) })
                  }
                  className={`flex-1 h-2 sm:h-1.5 rounded-lg appearance-none cursor-pointer bg-analog-border accent-analog-accent min-w-[60px] ${
                    isMuted || subdivision === 'quarter' ? 'opacity-40' : ''
                  }`}
                />
                <span className="hidden sm:inline-block font-mono text-xs font-bold text-analog-secondary w-9 text-right shrink-0">
                  {subdivision === 'quarter'
                    ? 'OFF'
                    : `${Math.round(subdivisionVolume * 100)}%`}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
