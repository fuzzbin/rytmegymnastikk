import { METERS } from '../model/meters';
import type { Exercise } from '../model/types';
import type { HoldResult } from './hold';

export type Grade = 'perfect' | 'good' | 'ok' | 'miss';
export interface NoteResult { grade: Grade; /** Seconds, negative is early. */ dt: number }

/** All times in seconds on the audio clock. */
export interface ScoreInput {
  exercise: Exercise;
  tStart: number;
  tEnd: number;
  /** Seconds per tick. */
  spt: number;
  rawTaps: number[];
  latencyMs: number;
}

export interface ScoreResult {
  score: number;
  total: number;
  onTime: number;
  miss: number;
  extras: number;
  /** Keyed by event index. */
  notes: Record<number, NoteResult>;
  tapTicks: number[];
  mean: number;
  meanBeat: number;
  meanOff: number;
  nOff: number;
  missAfterRest: number;
  /** Set in hold mode. */
  hold?: HoldResult;
}

const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);

export function scoreRun(r: ScoreInput): ScoreResult {
  const ex = r.exercise, lat = r.latencyMs / 1000;
  const onsets = ex.events.filter((e) => e.onset);
  const times = onsets.map((e) => r.tStart + e.tick * r.spt);
  let minGap = Infinity;
  for (let i = 0; i + 1 < times.length; i++) minGap = Math.min(minGap, times[i + 1] - times[i]);
  if (!isFinite(minGap)) minGap = 1;
  const w = Math.max(0.06, Math.min(0.2, minGap * 0.5));
  const taps = r.rawTaps.map((t) => t - lat).filter((t) => t > r.tStart - w && t < r.tEnd + w);

  // Greedy nearest matching of taps to onsets
  const pairs: [number, number, number, number][] = [];
  times.forEach((et, i) => taps.forEach((tt, j) => { const dt = tt - et; if (Math.abs(dt) <= w) pairs.push([Math.abs(dt), i, j, dt]); }));
  pairs.sort((a, b) => a[0] - b[0]);
  const usedN = new Set<number>(), usedT = new Set<number>(), notes: Record<number, NoteResult> = {};
  pairs.forEach(([ad, i, j, dt]) => {
    if (usedN.has(i) || usedT.has(j)) return;
    usedN.add(i); usedT.add(j);
    notes[onsets[i].idx] = { dt, grade: ad <= 0.035 ? 'perfect' : ad <= 0.07 ? 'good' : 'ok' };
  });

  let pts = 0, onTime = 0, miss = 0, missAfterRest = 0;
  const offsBeat: number[] = [], offsOff: number[] = [], all: number[] = [];
  onsets.forEach((e) => {
    const n = notes[e.idx];
    if (!n) {
      notes[e.idx] = { grade: 'miss', dt: 0 }; miss++;
      const prev = ex.events[e.idx - 1];
      if (prev && prev.rest) missAfterRest++;
      return;
    }
    pts += n.grade === 'perfect' ? 1 : n.grade === 'good' ? 0.85 : 0.5;
    if (n.grade !== 'ok') onTime++;
    all.push(n.dt);
    (e.pos % METERS[ex.meter].beat === 0 ? offsBeat : offsOff).push(n.dt);
  });

  const extras = taps.length - usedT.size;
  const total = onsets.length;
  const score = Math.round(Math.max(0, (pts - 0.5 * extras) / total) * 100);
  const tapTicks = taps.map((t) => (t - r.tStart) / r.spt);
  return { score, total, onTime, miss, extras, notes, tapTicks, mean: mean(all), meanBeat: mean(offsBeat), meanOff: mean(offsOff), nOff: offsOff.length, missAfterRest };
}
