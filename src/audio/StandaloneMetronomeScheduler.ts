/**
 * StrumGuide — StandaloneMetronomeScheduler
 * Sample-accurate Web Audio metronome scheduler for independent rhythm practice.
 * Supports variable time signatures, beat-level accent/mute patterns, subdivisions,
 * multiple click timbres, and clean lifecycle management.
 */

import { AudioContextManager } from './AudioContextManager';

export type MetronomeTimeSignature = '2/4' | '3/4' | '4/4' | '5/4' | '6/8' | '7/8';
export type MetronomeSubdivision = 'quarter' | 'eighth' | 'triplet' | 'sixteenth';
export type BeatAccentLevel = 'accent' | 'normal' | 'mute';
export type MetronomeVoice = 'woodblock' | 'digital' | 'rimshot';

export interface MetronomeTickEvent {
  beatIndex: number; // 0-based within bar
  subdivisionIndex: number; // 0-based within beat
  barCount: number; // 1-based bar counter
  accentLevel: BeatAccentLevel;
  bpm: number;
  audioTime: number;
}

export interface StandaloneMetronomeConfig {
  bpm: number;
  timeSignature: MetronomeTimeSignature;
  subdivision: MetronomeSubdivision;
  beatAccents: BeatAccentLevel[];
  voice: MetronomeVoice;
  volume: number;
  subdivisionVolume: number;
  isMuted: boolean;
}

export const TIME_SIGNATURE_BEATS: Record<MetronomeTimeSignature, number> = {
  '2/4': 2,
  '3/4': 3,
  '4/4': 4,
  '5/4': 5,
  '6/8': 6,
  '7/8': 7,
};

export const SUBDIVISION_FACTORS: Record<MetronomeSubdivision, number> = {
  quarter: 1,
  eighth: 2,
  triplet: 3,
  sixteenth: 4,
};

export function createDefaultBeatAccents(ts: MetronomeTimeSignature): BeatAccentLevel[] {
  const count = TIME_SIGNATURE_BEATS[ts];
  return Array.from({ length: count }, (_, idx) => (idx === 0 ? 'accent' : 'normal'));
}

export class StandaloneMetronomeScheduler {
  private isRunning = false;
  private sessionId = 0;
  private timerId: number | null = null;
  private pendingUiTimeouts: Set<number> = new Set();

  private nextStepTime = 0;
  private currentBeatIndex = 0;
  private currentSubdivisionIndex = 0;
  private barCount = 1;

  private config: StandaloneMetronomeConfig;
  private gainNode: GainNode | null = null;
  private onTickCallback: ((event: MetronomeTickEvent) => void) | null = null;

  constructor(initialConfig: StandaloneMetronomeConfig) {
    this.config = { ...initialConfig };
  }

  public updateConfig(partial: Partial<StandaloneMetronomeConfig>): void {
    const prevTs = this.config.timeSignature;
    const prevSub = this.config.subdivision;

    this.config = { ...this.config, ...partial };
    this.config.bpm = Math.min(240, Math.max(40, this.config.bpm));

    const beatCount = TIME_SIGNATURE_BEATS[this.config.timeSignature];
    if (this.currentBeatIndex >= beatCount || prevTs !== this.config.timeSignature) {
      this.currentBeatIndex = 0;
      this.currentSubdivisionIndex = 0;
    }

    const subFactor = SUBDIVISION_FACTORS[this.config.subdivision];
    if (this.currentSubdivisionIndex >= subFactor || prevSub !== this.config.subdivision) {
      this.currentSubdivisionIndex = 0;
    }

    this.applyGain();
  }

  public onTick(cb: (event: MetronomeTickEvent) => void): void {
    this.onTickCallback = cb;
  }

  private ensureOutputNode(): void {
    const ctx = AudioContextManager.getInstance().getContext();
    if (!this.gainNode) {
      this.gainNode = ctx.createGain();
      this.gainNode.connect(ctx.destination);
    }
    this.applyGain();
  }

  private applyGain(): void {
    if (!this.gainNode) return;
    const ctx = AudioContextManager.getInstance().getContext();
    const now = ctx.currentTime;
    const target = this.config.isMuted ? 0 : this.config.volume;
    this.gainNode.gain.cancelScheduledValues(now);
    this.gainNode.gain.linearRampToValueAtTime(target, now + 0.015);
  }

  public async start(): Promise<void> {
    if (this.isRunning) return;

    await AudioContextManager.getInstance().ensureRunning();
    this.ensureOutputNode();

    this.sessionId += 1;
    this.isRunning = true;
    this.currentBeatIndex = 0;
    this.currentSubdivisionIndex = 0;
    this.barCount = 1;

    const ctx = AudioContextManager.getInstance().getContext();
    this.nextStepTime = ctx.currentTime + 0.04;

    const lookAheadMs = 25;
    const scheduleAheadSec = 0.12;
    const activeSession = this.sessionId;

    this.timerId = window.setInterval(() => {
      if (!this.isRunning || activeSession !== this.sessionId) return;
      const audioCtx = AudioContextManager.getInstance().getContext();
      while (this.nextStepTime < audioCtx.currentTime + scheduleAheadSec) {
        this.scheduleStep(audioCtx, this.nextStepTime, activeSession);
      }
    }, lookAheadMs);
  }

  public stop(): void {
    this.isRunning = false;
    this.sessionId += 1;

    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }

    this.pendingUiTimeouts.forEach((id) => window.clearTimeout(id));
    this.pendingUiTimeouts.clear();
  }

  private scheduleStep(ctx: AudioContext, time: number, activeSession: number): void {
    const beatCount = TIME_SIGNATURE_BEATS[this.config.timeSignature];
    const subFactor = SUBDIVISION_FACTORS[this.config.subdivision];
    const beatSec = 60 / this.config.bpm;
    const stepSec = beatSec / subFactor;

    const beatIndex = this.currentBeatIndex;
    const subIndex = this.currentSubdivisionIndex;
    const capturedBar = this.barCount;
    const capturedBpm = this.config.bpm;

    const accentLevel: BeatAccentLevel = this.config.beatAccents[beatIndex] ?? 'normal';
    const isMainBeat = subIndex === 0;

    // Schedule audio click if beat is not muted and volume > 0
    if (!this.config.isMuted && this.gainNode && accentLevel !== 'mute') {
      if (isMainBeat) {
        this.triggerClickSound(ctx, time, accentLevel === 'accent' ? 'accent' : 'normal', 1.0);
      } else if (this.config.subdivisionVolume > 0.01) {
        this.triggerClickSound(ctx, time, 'subdivision', this.config.subdivisionVolume);
      }
    }

    // Schedule synchronized UI callback
    const delayMs = Math.max(0, (time - ctx.currentTime) * 1000);
    const timeoutId = window.setTimeout(() => {
      this.pendingUiTimeouts.delete(timeoutId);
      if (!this.isRunning || activeSession !== this.sessionId) return;
      this.onTickCallback?.({
        beatIndex,
        subdivisionIndex: subIndex,
        barCount: capturedBar,
        accentLevel,
        bpm: capturedBpm,
        audioTime: time,
      });
    }, delayMs);
    this.pendingUiTimeouts.add(timeoutId);

    // Advance indices
    this.nextStepTime += stepSec;
    this.currentSubdivisionIndex += 1;
    if (this.currentSubdivisionIndex >= subFactor) {
      this.currentSubdivisionIndex = 0;
      this.currentBeatIndex += 1;
      if (this.currentBeatIndex >= beatCount) {
        this.currentBeatIndex = 0;
        this.barCount += 1;
      }
    }
  }

  private triggerClickSound(
    ctx: AudioContext,
    time: number,
    tier: 'accent' | 'normal' | 'subdivision',
    relativeGain: number
  ): void {
    if (!this.gainNode) return;

    const voice = this.config.voice;
    const levelScale = tier === 'accent' ? 0.95 : tier === 'normal' ? 0.68 : 0.45 * relativeGain;
    if (levelScale <= 0.005) return;

    if (voice === 'woodblock') {
      const freq = tier === 'accent' ? 1480 : tier === 'normal' ? 960 : 680;
      const dur = tier === 'accent' ? 0.045 : 0.032;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, time);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.35, time + dur);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(levelScale, time + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      osc.connect(gain);
      gain.connect(this.gainNode);
      osc.start(time);
      osc.stop(time + dur + 0.005);
      return;
    }

    if (voice === 'digital') {
      const freq = tier === 'accent' ? 1760 : tier === 'normal' ? 1174.66 : 880;
      const dur = tier === 'accent' ? 0.035 : 0.025;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, time);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(levelScale * 0.85, time + 0.0015);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      osc.connect(gain);
      gain.connect(this.gainNode);
      osc.start(time);
      osc.stop(time + dur + 0.005);
      return;
    }

    // Rimshot / percussive click: tight tonal snap + short bandpassed transient
    const bodyFreq = tier === 'accent' ? 1240 : tier === 'normal' ? 840 : 620;
    const dur = 0.028;

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(bodyFreq, time);
    osc.frequency.exponentialRampToValueAtTime(bodyFreq * 0.42, time + dur);

    oscGain.gain.setValueAtTime(0.0001, time);
    oscGain.gain.linearRampToValueAtTime(levelScale * 0.9, time + 0.001);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(oscGain);
    oscGain.connect(this.gainNode);
    osc.start(time);
    osc.stop(time + dur + 0.005);
  }
}
