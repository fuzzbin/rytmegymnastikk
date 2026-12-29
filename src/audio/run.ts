import { METERS } from '../model/meters';
import type { Exercise, Meter, Tick } from '../model/types';
import type { Settings } from '../storage/store';
import { heardTime } from './clock';
import { getAudio } from './context';
import { clickAt, noteAt, tapBlip } from './sounds';
import { tapTime } from './taps';

interface RunBase {
  gain: GainNode;
  t0: number;
  tEnd: number;
  /** Seconds per beat. */
  spb: number;
  rawTaps: number[];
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
}
export type Run = CalibRun | PlayRun;

export interface EngineEvents {
  /** Called on every animation frame while a run is active. `heard` is the audio time now audible. */
  frame(run: Run, heard: number): void;
  finish(run: Run): void;
}

/** `accentEvery` and ticks are relative to `fromTick`. */
function scheduleClicks(dest: AudioNode, t0: number, spt: number, ticks: Tick, m: Meter, mode: Settings['click'], accentEvery: Tick): void {
  for (let rel = 0; rel < ticks; rel += m.sub) {
    const isBeat = rel % m.beat === 0;
    if (!isBeat && mode !== 'sub') continue;
    clickAt(dest, t0 + rel * spt, rel % accentEvery === 0 ? 'accent' : isBeat ? 'beat' : 'sub');
  }
}

/** Schedules everything for one run up front on its own gain node; stopping disconnects it. */
export function createEngine(settings: Settings, events: EngineEvents) {
  let run: Run | null = null;
  let endTimer: ReturnType<typeof setTimeout> | undefined;
  let raf = 0;

  function stop(): Run | null {
    if (!run) return null;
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
      arm({ kind: 'calib', gain, t0, spb, clicks, rawTaps: [], tEnd: t0 + n * spb }, 0.3);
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
      if (clickMode !== 'off') scheduleClicks(gain, tStart, spt, exercise.totalTicks, m, clickMode, m.bar);
      if (kind !== 'tap') exercise.events.forEach((e) => { if (e.onset) noteAt(gain, tStart + e.tick * spt); });

      arm({ kind, exercise, gain, t0, tStart, tEnd, spt, spb, rawTaps: [], beats: m.bar / m.beat }, 0.4);
    },

    /** Records a tap if the current run takes taps. */
    tap(eventStamp?: number): boolean {
      if (!run || (run.kind !== 'tap' && run.kind !== 'calib')) return false;
      const { ctx, master } = getAudio();
      run.rawTaps.push(tapTime(ctx.currentTime, performance.now(), eventStamp));
      if (settings.tapSound) tapBlip(master);
      return true;
    },
  };
}

export type Engine = ReturnType<typeof createEngine>;
