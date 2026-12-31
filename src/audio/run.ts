import { METERS } from '../model/meters';
import type { Exercise, Meter, RhythmEvent, Tick } from '../model/types';
import type { Settings } from '../storage/store';
import { clickSchedule } from './clicks';
import { heardTime } from './clock';
import { getAudio } from './context';
import { clickAt, noteAt, startTone, sustainAt, tapBlip } from './sounds';
import { createPresses, tapTime } from './taps';
import { noteSpans } from '../model/spans';

interface RunBase {
  gain: GainNode;
  t0: number;
  tEnd: number;
  /** Seconds per beat. */
  spb: number;
  rawTaps: number[];
  presses: ReturnType<typeof createPresses>;
}
export interface CalibRun extends RunBase { kind: 'calib'; clicks: number[] }
export interface PlayRun extends RunBase {
  kind: 'tap' | 'listen' | 'pick';
  exercise: Exercise;
  /** Time of the first bar, after the count-in. */
  tStart: number;
  /** Seconds per tick. */
  spt: number;
  beats: number;
  /** Note lengths count. */
  hold: boolean;
}
export type Run = CalibRun | PlayRun;

export interface EngineEvents {
  /** Called on every animation frame while a run is active. `heard` is the audio time now audible. */
  frame(run: Run, heard: number): void;
  finish(run: Run): void;
}

/** `accentEvery` and ticks are relative to `fromTick`. */
function scheduleClicks(dest: AudioNode, t0: number, spt: number, ticks: Tick, m: Meter, mode: Settings['click'], accentEvery: Tick, events?: readonly RhythmEvent[]): void {
  for (const c of clickSchedule(m, ticks, mode, accentEvery, events)) clickAt(dest, t0 + c.tick * spt, c.kind);
}

/** Schedules everything for one run up front on its own gain node; stopping disconnects it. */
export function createEngine(settings: Settings, events: EngineEvents) {
  let run: Run | null = null;
  let endTimer: ReturnType<typeof setTimeout> | undefined;
  let raf = 0;
  let endTone: (() => void) | null = null;

  function silence(): void {
    endTone?.();
    endTone = null;
  }

  function stop(): Run | null {
    if (!run) return null;
    silence();
    clearTimeout(endTimer);
    cancelAnimationFrame(raf);
    try { run.gain.disconnect(); } catch { /* already disconnected */ }
    const was = run;
    run = null;
    return was;
  }

  function loop(): void {
    if (!run) return;
    events.frame(run, heardTime(getAudio().ctx, performance.now()));
    raf = requestAnimationFrame(loop);
  }

  function arm(next: Run, tail: number): void {
    run = next;
    endTimer = setTimeout(() => {
      const done = stop();
      if (done) events.finish(done);
    }, (next.tEnd - getAudio().ctx.currentTime + tail) * 1000);
    raf = requestAnimationFrame(loop);
  }

  function open() {
    stop();
    const { ctx, master } = getAudio();
    const gain = ctx.createGain();
    gain.connect(master);
    return { gain, t0: ctx.currentTime + 0.15 };
  }

  return {
    current: () => run,
    stop,

    startCalibration(): void {
      const { gain, t0 } = open();
      const spb = 60 / 90, n = 16;
      const clicks: number[] = [];
      for (let i = 0; i < n; i++) { const t = t0 + i * spb; clicks.push(t); clickAt(gain, t, i % 4 === 0 ? 'accent' : 'beat'); }
      const presses = createPresses();
      arm({ kind: 'calib', gain, t0, spb, clicks, presses, rawTaps: presses.downs, tEnd: t0 + n * spb }, 0.3);
    },

    start(kind: PlayRun['kind'], exercise: Exercise): void {
      const { gain, t0 } = open();
      const m = METERS[exercise.meter];
      const spb = 60 / settings.tempo, spt = spb / m.beat;
      const countTicks = (kind === 'tap' ? settings.countIn : 1) * m.bar;
      const tStart = t0 + countTicks * spt;
      const tEnd = tStart + exercise.totalTicks * spt;

      scheduleClicks(gain, t0, spt, countTicks, m, settings.click === 'off' ? 'beats' : settings.click, m.bar);
      const clickMode = kind === 'tap' ? settings.click : settings.click === 'sub' ? 'sub' : 'beats';
      if (clickMode !== 'off') scheduleClicks(gain, tStart, spt, exercise.totalTicks, m, clickMode, m.bar, exercise.events);
      const hold = !!settings.hold;
      if (kind !== 'tap') {
        if (hold) for (const s of noteSpans(exercise)) sustainAt(gain, tStart + s.tick * spt, (s.end - s.tick) * spt);
        else exercise.events.forEach((e) => { if (e.onset) noteAt(gain, tStart + e.tick * spt); });
      }

      const presses = createPresses();
      arm({ kind, exercise, gain, t0, tStart, tEnd, spt, spb, hold, presses, rawTaps: presses.downs, beats: m.bar / m.beat }, 0.4);
    },

    /** Records a tap if the current run takes taps. */
    tap(eventStamp: number | undefined, source: string | number): boolean {
      if (!run || (run.kind !== 'tap' && run.kind !== 'calib')) return false;
      const { ctx, master } = getAudio();
      run.presses.press(tapTime(ctx.currentTime, performance.now(), eventStamp), source);
      silence();
      if (settings.tapSound) {
        if (run.kind === 'tap' && run.hold) endTone = startTone(master);
        else tapBlip(master);
      }
      return true;
    },

    release(eventStamp: number | undefined, source: string | number): void {
      if (!run) return;
      if (run.presses.release(tapTime(getAudio().ctx.currentTime, performance.now(), eventStamp), source)) silence();
    },
  };
}

export type Engine = ReturnType<typeof createEngine>;
